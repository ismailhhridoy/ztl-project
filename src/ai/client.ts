import type { Agent } from './prompts'
import { latestVersion } from './prompts'
import { INPUT } from './schemas'
import { retrieveFor, ruleResult } from './core'
import { getState, logAi } from '../store'
import type { AiMeta } from '../domain/types'

export interface AiResult { noRule?: boolean; aiFallback: boolean; output: any; citations: string[]; meta: AiMeta; reason?: string; auditId: string }

export async function runAgent(agent: Agent, raw: unknown, record: string): Promise<AiResult> {
  const input = INPUT[agent].parse(raw)
  const { settings } = getState()
  const version = settings.versions[agent] ?? latestVersion(agent)
  const meta: AiMeta = { agent, prompt_version: version, model: null, key_index: null, latency_ms: 0, tokens: 0, schema_ok: false, fallback: true }
  const records = retrieveFor(agent, input)
  const citations = records.map((r) => r.id)
  const done = (r: Omit<AiResult, 'auditId'>): AiResult => ({ ...r, auditId: logAi(record, r.meta) })
  if (!records.length) return done({ noRule: true, aiFallback: true, output: null, citations, meta })
  const local = (reason: string) => done({ aiFallback: true, output: ruleResult(agent, input), citations, meta, reason })
  if (settings.aiOff.includes(agent)) return local('AI feature turned off by admin')
  try {
    const res = await fetch('/.netlify/functions/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ agent, version, input }), signal: AbortSignal.timeout(28000) })
    if (!res.ok) return local(`AI service returned HTTP ${res.status}`)
    return done(await res.json())
  } catch { return local('AI service unreachable') }
}
