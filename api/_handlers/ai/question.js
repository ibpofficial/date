import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { readServerEnv } from '../../_lib/env.js';

const FALLBACK_QUESTIONS = [
  {
    question: 'You and your partner both had an exhausting week and disagree on whether to go out or stay in. What happens?',
    options: [
      'Split the evening: short walk out, then cozy night in.',
      'Let whoever had the tougher week pick.',
      'Stay in tonight and plan tomorrow properly.',
      'Take 20 minutes to decompress separately first.',
    ],
  },
  {
    question: 'Someone you are dating forgets an important small detail you mentioned twice. How do you react?',
    options: [
      'Bring it up lightly and see how they respond.',
      'Notice it quietly and watch if it becomes a pattern.',
      'Assume they were distracted and let it go.',
      'Tell them directly why small details matter to me.',
    ],
  },
  {
    question: 'You notice your partner is quieter than usual at dinner with your friends. What do you do?',
    options: [
      'Check in privately with a gentle touch or quick text.',
      'Pull them into a topic they love.',
      'Give them space until we leave, then ask how they feel.',
      'Ask openly if they want to head out early.',
    ],
  },
];

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
  }

  if (!checkRateLimit(`ai-q:${user.uid}`, 15, 60_000)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  }

  const apiKey = readServerEnv('GEMINI_API_KEY');
  const GEMINI_MODEL = readServerEnv('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  if (!apiKey) {
    const pick = FALLBACK_QUESTIONS[Math.floor(Math.random() * FALLBACK_QUESTIONS.length)];
    return res.status(200).json(pick);
  }

  const category = req.body?.category || 'emotional_intelligence';
  const prompt = `Generate ONE unique, realistic everyday situational dating question for category "${category}" with 4 neutral response options. Return ONLY valid JSON: {"question": "...", "options": ["...", "...", "...", "..."]}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 240 },
        }),
      }
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errBody = await response.text();
      console.error(`[Gemini Question Error] model=${GEMINI_MODEL} status=${response.status}:`, errBody);
      throw new Error('Upstream error');
    }
    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Invalid JSON');
    return res.status(200).json(JSON.parse(match[0]));
  } catch (err) {
    clearTimeout(timeoutId);
    console.error('[api/ai/question fallback]', err?.message || err);
    const pick = FALLBACK_QUESTIONS[Math.floor(Math.random() * FALLBACK_QUESTIONS.length)];
    return res.status(200).json(pick);
  }
}
