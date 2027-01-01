import { verifyFirebaseToken } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';

function getFallbackIcebreaker({ personAName, personBName, topic }) {
  const map = {
    'Faith & Life Purpose': `${personAName}, aap batao spirituality ya life purpose ki kya ahmiyat hai tumhari zindagi mein? ${personBName}, you jump in too!`,
    'Travel & Adventure': `If you both had 48 hours and zero budget limits, where are you flying tonight? ${personAName}, you go first!`,
    'Childhood & Dreams': `${personBName}, what is one childhood dream you still secretly care about? ${personAName}, see if you relate!`,
    'Music & Late-Night Talks': `It's 1:30 AM on an empty road—${personAName}, which song are you playing first for ${personBName}?`,
  };
  return (
    map[topic] ||
    `Let's talk about ${topic}: ${personAName}, what is one honest thought or story you would share with ${personBName}?`
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
  }

  if (!checkRateLimit(`ai-ice:${user.uid}`, 15, 60_000)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  }

  const {
    personAName = 'Friend',
    personBName = 'Match',
    sharedInterests = [],
    topic = 'Life & Values',
  } = req.body || {};

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ suggestion: getFallbackIcebreaker({ personAName, personBName, topic }) });
  }

  const interests = sharedInterests.length ? sharedInterests.join(', ') : 'life, values, music';
  const prompt = `You are Spark, a warm, respectful conversation host in a blind dating chat between ${personAName} and ${personBName}. Requested topic: "${topic}". Shared interests: ${interests}. Write ONE short, engaging conversation starter about "${topic}" visible to BOTH of them, addressing one by first name. Keep it under 2 sentences.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.85, maxOutputTokens: 200 },
        }),
      }
    );

    if (!response.ok) throw new Error('Upstream error');
    const data = await response.json();
    const text = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    return res.status(200).json({
      suggestion: text || getFallbackIcebreaker({ personAName, personBName, topic }),
    });
  } catch {
    return res.status(200).json({ suggestion: getFallbackIcebreaker({ personAName, personBName, topic }) });
  }
}
