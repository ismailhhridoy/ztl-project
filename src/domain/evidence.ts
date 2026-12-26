import type { Evidence } from './types'
export function readiness(items: Pick<Evidence, 'required' | 'status' | 'category'>[], criticalFlags: string[] = []) {
  const applicable = items.filter((e) => e.required && e.status !== 'waived')
  const verified = applicable.filter((e) => e.status === 'verified').length
  const percent = applicable.length ? Math.round((100 * verified) / applicable.length) : null
  const ready = percent === 100 && criticalFlags.length === 0
  return { verified, total: applicable.length, percent, label: percent === null ? 'Checklist pending' : `${percent}% ready`, ready }
}
export const missingItems = (items: Evidence[]) => items.filter((e) => e.required && e.status === 'missing')
export function duplicates(items: Evidence[]) {
  const seen = new Map<string, string>(), out: [string, string][] = []
  for (const e of items) {
    if (!e.hash) continue
    const first = seen.get(e.hash)
    if (first) out.push([first, e.id]); else seen.set(e.hash, e.id)
  }
  return out
}
export function spellingConflict(items: Evidence[]) {
  const names = [...new Set(items.map((e) => e.source_fields.spelled_name).filter(Boolean))]
  return names.length > 1 ? names : null
}
