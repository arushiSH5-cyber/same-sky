// POST /api/house  → { styles:[3], light, concept }
// Free tiers only: Groq first, Gemini if Groq fails. The page never waits on this:
// it already built the house with local rules, this only refines the ideas.
// The AI never writes the words shown on screen. It only picks from our lists.
export const config = { path: '/api/house' };

const sys = (b) => `You help a museum installation suggest cozy house designs. Visitors type something a loved one at home always says, in any language.
Reply with JSON only: {"styles":[3 different keys from ${JSON.stringify(b.styles)}],"light":one key from ${JSON.stringify(b.lights)},"concept":one key from ${JSON.stringify(b.concepts)} or null}.
"concept" is the MEANING of the phrase in any language (e.g. "khana kha liya", "¿ya comiste?" and "have you eaten" are all "eaten"). Never choose by stereotype of a place; choose by the feeling of the words. Only use "snow" if continent is AN.`;

async function groq(b) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant', temperature: 0.4, max_tokens: 80, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: sys(b) }, { role: 'user', content: JSON.stringify({ text: b.text, continent: b.continent }) }] })
  });
  if (!r.ok) throw new Error('groq ' + r.status);
  return JSON.parse((await r.json()).choices[0].message.content);
}
async function gemini(b) {
  const m = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: sys(b) }] }, contents: [{ role: 'user', parts: [{ text: JSON.stringify({ text: b.text, continent: b.continent }) }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 80, responseMimeType: 'application/json' } })
  });
  if (!r.ok) throw new Error('gemini ' + r.status);
  return JSON.parse((await r.json()).candidates[0].content.parts[0].text);
}
export default async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 });
  const b = await req.json().catch(() => ({}));
  if (!b.text || String(b.text).length > 200) return Response.json({ error: 'bad input' }, { status: 400 });
  for (const f of [process.env.GROQ_API_KEY && groq, process.env.GEMINI_API_KEY && gemini].filter(Boolean)) {
    try { return Response.json(await f(b)); } catch (e) { console.warn(String(e)); }
  }
  return Response.json({ error: 'no ai available' }, { status: 503 }); // page falls back to local rules
};
