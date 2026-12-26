// The only path to the model. Keys stay in environment variables and are never logged or returned.
import { z } from 'zod'
import { PROMPTS, TOKEN_LIMIT, latestVersion, type Agent } from '../../src/ai/prompts'
import { INPUT, GEMINI_SCHEMA } from '../../src/ai/schemas'
import { checkOutput, retrieveFor, ruleResult } from '../../src/ai/core'
import { redact } from '../../src/domain/guardrail'

// The 3.5 model is a last resort: Google retired or restricted the 2.5 models (see /docs, Assumptions).
const MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite']
const TIMEOUT = 8000, BUDGET = 25000, LIMIT = 4000, PER_MINUTE = 20
const Body = z.strictObject({ agent: z.enum(['evidence', 'interview', 'message']), version: z.string().max(10).optional(), input: z.record(z.string(), z.unknown()) })
const hits = new Map<string, number[]>()
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })

export default async function handler(req: Request, context?: { ip?: string }) {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  const ip = context?.ip ?? 'unknown', now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60000)
  if (recent.length >= PER_MINUTE) return json({ error: 'Rate limit: 20 requests per minute' }, 429)
  hits.set(ip, [...recent, now])
  const text = await req.text()
  if (text.length > LIMIT) return json({ error: `Input too large (limit ${LIMIT} characters)` }, 413)
  let body: z.infer<typeof Body>, input: any
  try {
    body = Body.parse(JSON.parse(text))
    input = INPUT[body.agent].parse(body.input)
  } catch { return json({ error: 'Invalid input' }, 400) }
  if (input.excerpts) input.excerpts = input.excerpts.map((e: string) => redact(e))
  if (input.response !== undefined) input.response = redact(input.response)

  const agent: Agent = body.agent
  const version = body.version && body.version in PROMPTS[agent] ? body.version : latestVersion(agent)
  const records = retrieveFor(agent, input)
  const citations = records.map((r) => r.id)
  const meta = { agent, prompt_version: version, model: null as string | null, key_index: null as number | null, latency_ms: 0, tokens: 0, schema_ok: false, fallback: false }
  if (!records.length) return json({ noRule: true, citations, meta })

  const keys = [process.env.GEMINI_API_KEY_1, process.env.GEMINI_API_KEY_2].map((k, i) => ({ k, i: i + 1 })).filter((x) => x.k)
  const system = (PROMPTS[agent] as Record<string, string>)[version]
  const prompt = `Knowledge records:\n${records.map((r) => `[${r.id}] ${r.body}`).join('\n')}\n${agent === 'message' ? `Approved phrases are the sentences "Please provide your <document>." and "অনুগ্রহ করে আপনার <নথি> দিন।" for these: ${JSON.stringify(ruleResult(agent, input))}\n` : ''}<user_input>${JSON.stringify(input).replaceAll('<', '\\u003c')}</user_input>`
  const reasons: string[] = keys.length ? [] : ['no API key configured']

  attempts: for (const model of MODELS) for (const { k, i } of keys) {
    let correction = ''
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      const left = BUDGET - (Date.now() - now)
      if (left < 1000) { reasons.push('time budget used'); break attempts }
      meta.model = model; meta.key_index = i
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST', signal: AbortSignal.timeout(Math.min(TIMEOUT, left)),
          headers: { 'content-type': 'application/json', 'x-goog-api-key': k! },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: prompt + correction }] }],
            generationConfig: { responseMimeType: 'application/json', responseSchema: GEMINI_SCHEMA[agent], maxOutputTokens: TOKEN_LIMIT[agent], temperature: 0.2, ...(model.startsWith('gemini-2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}) },
          }),
        })
        if (res.status === 400) { reasons.push('HTTP 400'); break attempts }
        if (!res.ok) { reasons.push(`HTTP ${res.status}`); break }
        const data: any = await res.json()
        meta.tokens += data.usageMetadata?.totalTokenCount ?? 0
        let raw: unknown
        try { raw = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text ?? '') } catch { raw = null }
        const checked = checkOutput(agent, raw, input, records)
        if ('value' in checked) {
          meta.schema_ok = true; meta.latency_ms = Date.now() - now
          return json({ aiFallback: false, output: checked.value, citations, meta })
        }
        reasons.push(checked.error)
        if (tryNo === 1) break attempts
        correction = `\nYour previous reply was rejected (${checked.error}). Fix it.`
      } catch (e) {
        reasons.push((e as Error).name === 'TimeoutError' ? 'timeout' : 'network error'); break
      }
    }
  }
  meta.fallback = true; meta.latency_ms = Date.now() - now
  return json({ aiFallback: true, output: ruleResult(agent, input), citations, meta, reason: reasons.at(-1), attempts: reasons })
}
