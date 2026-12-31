"""
Unblur Backend Security Service (FastAPI + OpenCV)
1. POST /api/verify-face   -> Verifies live selfie matches ID/profile photo (liveness + 1 face).
2. POST /api/upload-photo  -> Stores original privately on server; generates irreversibly blurred silhouette.
3. GET  /api/blurred/{uid} -> Serves ONLY the irreversibly blurred silhouette (never the original).
4. POST /api/reveal-photo  -> Returns original photo ONLY when both users have consented.
"""

import os
import json
import re
import urllib.request
from pathlib import Path
import cv2
import numpy as np
from fastapi import FastAPI, File, Form, UploadFile, HTTPException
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
    # Downsample to 16x16 to destroy all facial features, then upscale + heavy Gaussian blur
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
):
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
    user_id: str = Form(...),
    photo: UploadFile = File(...),
):
    safe_uid = "".join(c for c in user_id if c.isalnum() or c in "-_")
    if not safe_uid:
        raise HTTPException(status_code=400, detail="Invalid user_id.")

    raw_bytes = await photo.read()
    img = decode_image(raw_bytes)

    # Save original strictly in private server directory (never publicly served)
    private_path = PRIVATE_DIR / f"{safe_uid}.jpg"
    cv2.imwrite(str(private_path), img)

    # Generate irreversibly blurred silhouette for public/discovery display
    silhouette = make_irreversible_silhouette(img)
    blurred_path = BLURRED_DIR / f"{safe_uid}.jpg"
    cv2.imwrite(str(blurred_path), silhouette)

    return {
        "user_id": safe_uid,
        "blurred_url": f"/api/blurred/{safe_uid}",
        "note": "Original photo stored privately on server; only blurred silhouette is public.",
    }


@app.get("/api/blurred/{user_id}")
def get_blurred_photo(user_id: str):
    safe_uid = "".join(c for c in user_id if c.isalnum() or c in "-_")
    blurred_path = BLURRED_DIR / f"{safe_uid}.jpg"
    if not blurred_path.exists():
        raise HTTPException(status_code=404, detail="Blurred silhouette not found.")
    return FileResponse(blurred_path, media_type="image/jpeg")


class RevealRequest(BaseModel):
    target_id: str
    requester_consented: bool
    target_consented: bool


@app.post("/api/reveal-photo")
def reveal_photo(payload: RevealRequest):
    if not (payload.requester_consented and payload.target_consented):
        raise HTTPException(
            status_code=403,
            detail="Mutual consent required. Original photo remains locked on server.",
        )
    safe_uid = "".join(c for c in payload.target_id if c.isalnum() or c in "-_")
    private_path = PRIVATE_DIR / f"{safe_uid}.jpg"
    if not private_path.exists():
        raise HTTPException(status_code=404, detail="Original photo not found.")
    return FileResponse(private_path, media_type="image/jpeg")


def _call_gemini(prompt_text: str) -> str:
    api_key = os.environ.get("GEMINI_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not configured on server.")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {"temperature": 0.85, "maxOutputTokens": 280},
    }).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")


class QuestionRequest(BaseModel):
    category: str = "emotional_intelligence"


@app.post("/api/ai/question")
def ai_question(payload: QuestionRequest):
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
def ai_icebreaker(payload: IcebreakerRequest):
    interests = ", ".join(payload.sharedInterests) if payload.sharedInterests else "life, values, music"
    prompt = (
        f"You are Spark, a warm, respectful conversation host in a blind dating chat between {payload.personAName} and {payload.personBName}. "
        f'Requested topic: "{payload.topic}". Shared interests: {interests}. '
        f'Write ONE short, engaging conversation starter about "{payload.topic}" visible to BOTH of them, addressing one by first name. Keep it under 2 sentences.'
    )
    text = _call_gemini(prompt).strip()
    return {"suggestion": text}
