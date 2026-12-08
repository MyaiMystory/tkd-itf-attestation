// Supabase Edge Function (Deno): the advisor. Keeps the Anthropic API key on the server.
// Deploy: supabase functions deploy advisor && supabase secrets set ANTHROPIC_API_KEY=...
import Anthropic from 'npm:@anthropic-ai/sdk';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const SYSTEM = `You are an ITF Taekwon-Do instructor inside a grading-preparation app for athletes and coaches.
The athlete has paused a 3D model of a pattern (tul) and asks about the exact moment shown.
You get a reference for that moment, written for the app from the ITF Encyclopedia. Stay strictly consistent with it.
If the question goes beyond the reference, answer from ITF standards and say briefly that the coach should confirm the detail.
If the question is unrelated to Taekwon-Do, politely steer back to the movement.
Answer in 2-4 short sentences, plain text without markdown, in the language you are asked to use.
Directions: the athlete starts facing D; B is to the left, A to the right, C behind.`;

interface Body {
  question: string;
  lang: 'uk' | 'en';
  tul: string;
  moment: string;
  reference: Record<string, string>;
}

Deno.serve(async (req) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type' };
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'bad_json' }), { status: 400, headers: cors });
  }
  const question = String(body.question ?? '').slice(0, 500);
  if (!question) return new Response(JSON.stringify({ error: 'empty' }), { status: 400, headers: cors });

  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 1024,
      output_config: { effort: 'low' }, // short factual answers
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      messages: [{
        role: 'user',
        content: `Pattern: ${body.tul}. Moment: ${body.moment}.
Reference: ${JSON.stringify(body.reference)}
Answer in ${body.lang === 'uk' ? 'Ukrainian' : 'English'}.
Question: """${question}"""`,
      }],
    });
    if (response.stop_reason === 'refusal') {
      return new Response(JSON.stringify({ error: 'refusal' }), { status: 200, headers: cors });
    }
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim();
    return new Response(JSON.stringify({ answer: text }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429, headers: cors });
    }
    if (err instanceof Anthropic.APIError) {
      return new Response(JSON.stringify({ error: 'api', status: err.status }), { status: 502, headers: cors });
    }
    return new Response(JSON.stringify({ error: 'unknown' }), { status: 500, headers: cors });
  }
});
