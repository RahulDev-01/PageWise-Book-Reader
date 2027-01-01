// api/insights.js
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing GEMINI_API_KEY environment variable' });
  }

  try {
    const { prompt, contents, generationConfig } = req.body || {};

    // Supports sending either a simple { prompt: "..." } or a full Gemini { contents: [...] } payload
    const payload = {
      contents: contents || [{ parts: [{ text: prompt }] }],
    };
    if (generationConfig) {
      payload.generationConfig = generationConfig;
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || 'Gemini API request failed',
      });
    }

    // Extract the generated text cleanly
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('') || '';

    return res.status(200).json({ text, raw: data });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}