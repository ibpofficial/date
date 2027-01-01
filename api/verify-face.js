import { handleCors } from './_lib/cors.js';
import { verifyFirebaseToken } from './_lib/auth.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { readServerEnv } from './_lib/env.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function callGeminiFaceMatch(apiKey, model, idBase64, idMimeType, selfieBase64, selfieMimeType) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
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
                  text:
                    'You are a strict identity face-verification system. Compare Image 1 (profile/ID photo) and Image 2 (live selfie). ' +
                    'Check: (1) Image 1 has one clear human face, (2) Image 2 has one clear real human face, (3) both images show the SAME person. ' +
                    'Respond with ONLY valid JSON: {"idHasFace": boolean, "selfieHasFace": boolean, "samePerson": boolean, "confidence": number (0-100), "message": "short clear reason"}',
                },
                { inlineData: { mimeType: idMimeType, data: idBase64 } },
                { inlineData: { mimeType: selfieMimeType, data: selfieBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.0,
            maxOutputTokens: 180,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[verify-face] Gemini ${model} error ${res.status}:`, errBody.slice(0, 200));
      return null;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    return JSON.parse(match ? match[0] : text);
  } catch (err) {
    clearTimeout(timer);
    console.error(`[verify-face] Gemini ${model} exception:`, err?.message || err);
    return null;
  }
}

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ detail: 'Unauthorized: please sign in again.' });
  }

  if (!checkRateLimit(`face-verify:${user.uid}`, 12, 60_000)) {
    return res.status(429).json({ detail: 'Too many verification attempts. Please wait a minute.' });
  }

  const { idBase64, idMimeType, selfieBase64, selfieMimeType } = req.body || {};
  if (
    !idBase64 ||
    !selfieBase64 ||
    !ALLOWED_TYPES.has(idMimeType) ||
    !ALLOWED_TYPES.has(selfieMimeType)
  ) {
    return res.status(400).json({ detail: 'Upload valid JPG, PNG, or WebP images for both photo and selfie.' });
  }

  const apiKey = readServerEnv('GEMINI_API_KEY');
  if (!apiKey) {
    return res.status(503).json({ detail: 'Face verification service is not configured on the server.' });
  }

  const primaryModel = readServerEnv('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  let result = await callGeminiFaceMatch(apiKey, primaryModel, idBase64, idMimeType, selfieBase64, selfieMimeType);
  if (!result && primaryModel !== 'gemini-3.5-flash-lite') {
    result = await callGeminiFaceMatch(apiKey, 'gemini-3.5-flash-lite', idBase64, idMimeType, selfieBase64, selfieMimeType);
  }

  if (!result) {
    return res.status(502).json({ detail: 'Face recognition service could not reach the AI model. Please retry.' });
  }

  if (!result.idHasFace) {
    return res.status(200).json({
      verified: false,
      message: result.message || 'No clear face detected in your main profile photo.',
    });
  }

  if (!result.selfieHasFace) {
    return res.status(200).json({
      verified: false,
      message: result.message || 'No clear face detected in your live selfie.',
    });
  }

  const confidence = Number(result.confidence || 0);
  const verified = Boolean(result.samePerson && confidence >= 55);

  return res.status(200).json({
    verified,
    confidence,
    message: verified
      ? `Face matched (${Math.round(confidence)}% confidence).`
      : result.message || 'Face did not match your profile photo. Please retake your selfie in good lighting.',
  });
}
