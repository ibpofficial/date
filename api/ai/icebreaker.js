export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured' });
  }

  const {
    personAName = 'Friend',
    personBName = 'Match',
    sharedInterests = [],
    topic = 'Life & Values',
  } = req.body || {};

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

    if (!response.ok) {
      return res.status(502).json({ error: 'Upstream AI error' });
    }

    const data = await response.json();
    const text = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    return res.status(200).json({ suggestion: text });
  } catch {
    return res.status(500).json({ error: 'Failed to generate icebreaker' });
  }
}
