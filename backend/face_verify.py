"""
Unblur Backend Security Service (FastAPI + OpenCV)
All /api/* routes require a verified Firebase ID token (Authorization: Bearer <idToken>)
and enforce per-user rate limits.
"""

import os
import json
import re
import time
import urllib.request
import urllib.error
from collections import defaultdict
from pathlib import Path
import cv2
import numpy as np
from fastapi import Depends, FastAPI, File, Header, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel


def _load_backend_env():
    env_path = Path(__file__).resolve().parent / ".env"
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


_load_backend_env()

FIREBASE_WEB_API_KEY = os.environ.get(
    "FIREBASE_WEB_API_KEY", "AIzaSyCE0_rW2kt_zRXKAL4N3TM_QsZkTPpzdm4"
)
FIREBASE_DB_URL = os.environ.get(
    "FIREBASE_DATABASE_URL", "https://unblur-1852a-default-rtdb.firebaseio.com"
).rstrip("/")

app = FastAPI(title="Unblur Security & Face Verification API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
PRIVATE_DIR = BASE_DIR / "private_originals"
BLURRED_DIR = BASE_DIR / "public_blurred"
PRIVATE_DIR.mkdir(exist_ok=True)
BLURRED_DIR.mkdir(exist_ok=True)

FACE_CASCADE = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

_rate_buckets: dict[str, list[float]] = defaultdict(list)


def enforce_rate_limit(bucket_key: str, max_requests: int = 15, window_sec: int = 60):
    now = time.time()
    recent = [t for t in _rate_buckets[bucket_key] if now - t < window_sec]
    if len(recent) >= max_requests:
        raise HTTPException(status_code=429, detail="Too many requests. Please slow down.")
    recent.append(now)
    _rate_buckets[bucket_key] = recent


def verify_firebase_token(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer Firebase ID token.")
    id_token = authorization[7:].strip()
    if not id_token:
        raise HTTPException(status_code=401, detail="Empty Firebase ID token.")

    url = f"https://identitytoolkit.googleapis.com/v1/accounts:lookup?key={FIREBASE_WEB_API_KEY}"
    payload = json.dumps({"idToken": id_token}).encode("utf-8")
    req = urllib.request.Request(
        url, data=payload, headers={"Content-Type": "application/json"}, method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            users = data.get("users") or []
            if not users or not users[0].get("localId"):
                raise HTTPException(status_code=401, detail="Invalid Firebase ID token.")
            return {
                "uid": users[0]["localId"],
                "email": users[0].get("email", ""),
                "id_token": id_token,
            }
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Could not verify Firebase ID token.")


def decode_image(raw_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file.")
    return img


def extract_single_face(img: np.ndarray, label: str) -> np.ndarray:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    if laplacian_var < 25.0:
        raise HTTPException(
            status_code=422,
            detail=f"{label} is too blurry or low quality. Please retake in good lighting.",
        )

    faces = FACE_CASCADE.detectMultiScale(
        gray, scaleFactor=1.15, minNeighbors=5, minSize=(60, 60)
    )
    if len(faces) == 0:
        raise HTTPException(
            status_code=422,
            detail=f"No human face detected in {label}. Please ensure your face is clearly visible.",
        )
    if len(faces) > 1:
        raise HTTPException(
            status_code=422,
            detail=f"Multiple faces detected in {label}. Only one person should be in frame.",
        )

    x, y, w, h = faces[0]
    face_crop = cv2.resize(gray[y : y + h, x : x + w], (128, 128))
    return cv2.equalizeHist(face_crop)


def compare_faces(face_a: np.ndarray, face_b: np.ndarray) -> float:
    hist_a = cv2.calcHist([face_a], [0], None, [64], [0, 256])
    hist_b = cv2.calcHist([face_b], [0], None, [64], [0, 256])
    cv2.normalize(hist_a, hist_a)
    cv2.normalize(hist_b, hist_b)
    hist_score = float(cv2.compareHist(hist_a, hist_b, cv2.HISTCMP_CORREL))

    res = cv2.matchTemplate(face_a, face_b, cv2.TM_CCOEFF_NORMED)
    struct_score = float(res[0][0])

    combined = max(0.0, min(1.0, (0.55 * hist_score) + (0.45 * ((struct_score + 1) / 2))))
    return round(combined * 100, 1)


def make_irreversible_silhouette(img: np.ndarray) -> np.ndarray:
    tiny = cv2.resize(img, (16, 16), interpolation=cv2.INTER_AREA)
    upscaled = cv2.resize(tiny, (320, 320), interpolation=cv2.INTER_CUBIC)
    return cv2.GaussianBlur(upscaled, (51, 51), 0)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/verify-face")
async def verify_face(
    id_image: UploadFile = File(...),
    live_selfie: UploadFile = File(...),
    user: dict = Depends(verify_firebase_token),
):
    enforce_rate_limit(f"verify:{user['uid']}", max_requests=10, window_sec=60)
    id_bytes = await id_image.read()
    selfie_bytes = await live_selfie.read()

    img_id = decode_image(id_bytes)
    img_selfie = decode_image(selfie_bytes)

    face_id = extract_single_face(img_id, "ID / Profile Photo")
    face_selfie = extract_single_face(img_selfie, "Live Selfie")

    confidence = compare_faces(face_id, face_selfie)
    matched = confidence >= 55.0

    return {
        "verified": matched,
        "confidence": confidence,
        "message": (
            f"Face verified ({confidence}% match). Both photos show a single real face."
            if matched
            else f"Faces did not match closely enough ({confidence}%). Please retake in even lighting."
        ),
    }


@app.post("/api/upload-photo")
async def upload_photo(
    photo: UploadFile = File(...),
    user: dict = Depends(verify_firebase_token),
):
    enforce_rate_limit(f"upload:{user['uid']}", max_requests=12, window_sec=60)
    safe_uid = "".join(c for c in user["uid"] if c.isalnum() or c in "-_")
    if not safe_uid:
        raise HTTPException(status_code=400, detail="Invalid authenticated user ID.")

    raw_bytes = await photo.read()
    img = decode_image(raw_bytes)

    private_path = PRIVATE_DIR / f"{safe_uid}.jpg"
    cv2.imwrite(str(private_path), img)

    silhouette = make_irreversible_silhouette(img)
    blurred_path = BLURRED_DIR / f"{safe_uid}.jpg"
    cv2.imwrite(str(blurred_path), silhouette)

    return {
        "user_id": safe_uid,
        "blurred_url": f"/api/blurred/{safe_uid}",
        "note": "Original photo stored privately on server; only blurred silhouette is public.",
    }


@app.get("/api/blurred/{user_id}")
def get_blurred_photo(
    user_id: str,
    user: dict = Depends(verify_firebase_token),
):
    enforce_rate_limit(f"blurred:{user['uid']}", max_requests=60, window_sec=60)
    safe_uid = "".join(c for c in user_id if c.isalnum() or c in "-_")
    blurred_path = BLURRED_DIR / f"{safe_uid}.jpg"
    if not blurred_path.exists():
        raise HTTPException(status_code=404, detail="Blurred silhouette not found.")
    return FileResponse(blurred_path, media_type="image/jpeg")


class RevealRequest(BaseModel):
    target_id: str


def _check_mutual_consent_in_db(requester_uid: str, target_uid: str, id_token: str) -> bool:
    pair_key = "_".join(sorted([requester_uid, target_uid]))
    db_secret = os.environ.get("FIREBASE_DATABASE_SECRET")
    auth_param = db_secret if db_secret else id_token
    url = f"{FIREBASE_DB_URL}/reveals/{pair_key}.json?auth={auth_param}"
    try:
        with urllib.request.urlopen(url, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            if not isinstance(data, dict):
                return False
            return bool(data.get(requester_uid) is True and data.get(target_uid) is True)
    except Exception:
        return False


@app.post("/api/reveal-photo")
def reveal_photo(
    payload: RevealRequest,
    user: dict = Depends(verify_firebase_token),
):
    enforce_rate_limit(f"reveal:{user['uid']}", max_requests=20, window_sec=60)
    safe_target = "".join(c for c in payload.target_id if c.isalnum() or c in "-_")
    if not safe_target:
        raise HTTPException(status_code=400, detail="Invalid target_id.")

    if user["uid"] != safe_target:
        has_consent = _check_mutual_consent_in_db(user["uid"], safe_target, user["id_token"])
        if not has_consent:
            raise HTTPException(
                status_code=403,
                detail="Mutual consent required in database. Original photo remains locked on server.",
            )

    private_path = PRIVATE_DIR / f"{safe_target}.jpg"
    if not private_path.exists():
        raise HTTPException(status_code=404, detail="Original photo not found.")
    return FileResponse(private_path, media_type="image/jpeg")


def _call_gemini(prompt_text: str) -> str:
    api_key = os.environ.get("GEMINI_API_KEY", "")
    model = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not configured on server.")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {"temperature": 0.65, "maxOutputTokens": 240},
    }).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
    except Exception as exc:
        print(f"[Gemini Error] model={model}: {exc}")
        raise HTTPException(status_code=502, detail="AI service error.")


class QuestionRequest(BaseModel):
    category: str = "emotional_intelligence"


@app.post("/api/ai/question")
def ai_question(
    payload: QuestionRequest,
    user: dict = Depends(verify_firebase_token),
):
    enforce_rate_limit(f"ai-q:{user['uid']}", max_requests=15, window_sec=60)
    prompt = (
        f'Generate ONE unique, realistic everyday situational dating question for category "{payload.category}" '
        'with 4 neutral response options. Return ONLY valid JSON: {"question": "...", "options": ["...", "...", "...", "..."]}'
    )
    raw = _call_gemini(prompt)
    match = re.search(r"\{[\s\S]*\}", raw)
    if not match:
        raise HTTPException(status_code=502, detail="Invalid AI response format.")
    return json.loads(match.group(0))


class IcebreakerRequest(BaseModel):
    personAName: str
    personBName: str
    sharedInterests: list[str] = []
    topic: str = "Life & Values"


@app.post("/api/ai/icebreaker")
def ai_icebreaker(
    payload: IcebreakerRequest,
    user: dict = Depends(verify_firebase_token),
):
    enforce_rate_limit(f"ai-ice:{user['uid']}", max_requests=15, window_sec=60)
    interests = ", ".join(payload.sharedInterests) if payload.sharedInterests else "life, values, music"
    prompt = (
        f"You are Spark, a warm, respectful conversation host in a blind dating chat between {payload.personAName} and {payload.personBName}. "
        f'Requested topic: "{payload.topic}". Shared interests: {interests}. '
        f'Write ONE short, engaging conversation starter about "{payload.topic}" visible to BOTH of them, addressing one by first name. Keep it under 2 sentences.'
    )
    text = _call_gemini(prompt).strip()
    return {"suggestion": text}


class NoHumanCheckRequest(BaseModel):
    base64: str


PROFILE_CASCADE = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_profileface.xml"
)
HOG_DETECTOR = cv2.HOGDescriptor()
HOG_DETECTOR.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())


@app.post("/api/check-no-human")
def check_no_human(
    payload: NoHumanCheckRequest,
    user: dict = Depends(verify_firebase_token),
):
    import base64 as b64
    enforce_rate_limit(f"no-human:{user['uid']}", max_requests=20, window_sec=60)
    try:
        raw = b64.b64decode(payload.base64)
        arr = np.frombuffer(raw, np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image payload.")

    if img is None:
        raise HTTPException(status_code=400, detail="Could not decode image.")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = FACE_CASCADE.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(30, 30))
    if len(faces) > 0:
        return {"hasHuman": True, "reason": "Face detected in image."}

    profiles = PROFILE_CASCADE.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(30, 30))
    if len(profiles) > 0:
        return {"hasHuman": True, "reason": "Human profile detected in image."}

    resized = cv2.resize(img, (min(640, img.shape[1]), int(img.shape[0] * min(1.0, 640 / max(1, img.shape[1])))))
    people, _ = HOG_DETECTOR.detectMultiScale(resized, winStride=(8, 8), padding=(8, 8), scale=1.05)
    if len(people) > 0:
        return {"hasHuman": True, "reason": "Person detected in image."}

    return {"hasHuman": False, "reason": "No human detected."}
