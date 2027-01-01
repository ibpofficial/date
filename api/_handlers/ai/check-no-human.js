import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { readServerEnv } from '../../_lib/env.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function checkWithPython(base64, authHeader) {
  const pyBase = readServerEnv('PYTHON_BACKEND_URL') || 'http://127.0.0.1:8000';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${pyBase}/api/check-no-human`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      body: JSON.stringify({ base64 }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function callGeminiVision(apiKey, model, base64, mimeType) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Inspect this image strictly for safety. Is there ANY human, face, person, selfie, crowd, silhouette of a person, or human body part (hand, arm, leg, etc.) visible anywhere in the image? If you are unsure or there is even a small chance a human is present, set hasHuman to true. Respond with ONLY valid JSON: {"hasHuman": true or false, "reason": "short explanation"}',
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.0,
            maxOutputTokens: 150,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[check-no-human] Gemini ${model} error ${res.status}:`, errBody.slice(0, 200));
      return { status: res.status, result: null };
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : text);
    return {
      status: 200,
      result: {
        hasHuman: Boolean(parsed?.hasHuman),
        reason: parsed?.reason || '',
      },
    };
  } catch (err) {
    clearTimeout(timer);
    console.error(`[check-no-human] Gemini ${model} exception:`, err?.message || err);
    return { status: 500, result: null };
  }
}

async function checkWithGemini(base64, mimeType) {
  const apiKey = readServerEnv('GEMINI_API_KEY');
  if (!apiKey) return null;

  const primaryModel = readServerEnv('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  const attempt1 = await callGeminiVision(apiKey, primaryModel, base64, mimeType);
  if (attempt1.result) return attempt1.result;

  if (primaryModel !== 'gemini-3.5-flash-lite') {
    const attempt2 = await callGeminiVision(apiKey, 'gemini-3.5-flash-lite', base64, mimeType);
    if (attempt2.result) return attempt2.result;
  }
  return null;
}

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
  }

  if (!checkRateLimit(`no-human:${user.uid}`, 20, 60_000)) {
    return res.status(429).json({ error: 'Too many image checks. Please wait a moment.' });
  }

  const { base64, mimeType } = req.body || {};
  if (!base64 || !ALLOWED_TYPES.has(mimeType)) {
    return res.status(400).json({ error: 'Invalid image. Only JPG, PNG, and WebP are allowed.' });
  }

  const [pyResult, aiResult] = await Promise.all([
    checkWithPython(base64, req.headers.authorization || req.headers.Authorization),
    checkWithGemini(base64, mimeType),
  ]);

  // Fail-closed: never allow upload if neither detector actually ran
  if (!pyResult && !aiResult) {
    return res.status(503).json({
      allowed: false,
      error:
        'Human-detection security check is offline (configure GEMINI_API_KEY or start backend/face_verify.py). Upload blocked for safety.',
    });
  }

  if (pyResult?.hasHuman) {
    return res.status(200).json({
      allowed: false,
      reason: pyResult.reason || 'Human detected by Python OpenCV check. Upload rejected.',
    });
  }

  if (aiResult?.hasHuman) {
    return res.status(200).json({
      allowed: false,
      reason: aiResult.reason || 'Human detected by AI vision check. Upload rejected.',
    });
  }

  return res.status(200).json({
    allowed: true,
    checkedBy: [pyResult ? 'python' : null, aiResult ? 'ai' : null].filter(Boolean),
  });
}
