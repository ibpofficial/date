export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured' });
  }

  const category = req.body?.category || 'emotional_intelligence';
  const prompt = `Generate ONE unique, realistic everyday situational dating question for category "${category}" with 4 neutral response options. Return ONLY valid JSON: {"question": "...", "options": ["...", "...", "...", "..."]}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.85, maxOutputTokens: 280 },
        }),
      }
    );

    if (!response.ok) {
      return res.status(502).json({ error: 'Upstream AI error' });
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) {
      return res.status(502).json({ error: 'Invalid AI response format' });
    }

    return res.status(200).json(JSON.parse(match[0]));
  } catch {
    return res.status(500).json({ error: 'Failed to generate question' });
  }
}
