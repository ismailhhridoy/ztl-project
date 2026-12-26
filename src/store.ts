import { useSyncExternalStore } from 'react'
import seed from './data/seed.json'
import type { AiMeta, AuditEvent, DB, User } from './domain/types'
import { addDays, todayIn } from './domain/deadlines'
import { can, type Action } from './domain/permissions'
import type { Agent } from './ai/prompts'

export interface Settings { aiOff: Agent[]; versions: Partial<Record<Agent, string>> }
interface State { db: DB; userId: string; lang: 'en' | 'bn'; settings: Settings }
const PREFIX = 'app:'
const hasStorage = typeof window !== 'undefined' && !!window.localStorage

/** Turns every *_offset day count into a date, once. */
function materialize(node: any, today: string): any {
  if (Array.isArray(node)) return node.map((n) => materialize(n, today))
  if (!node || typeof node !== 'object') return node
  const out: any = {}
  for (const [k, v] of Object.entries(node)) {
    if (k.endsWith('_offset')) out[k.slice(0, -7)] = typeof v === 'number' ? addDays(today, v) : null
    else out[k] = materialize(v, today)
  }
  return out
}
export const freshDB = (): DB => materialize(seed, todayIn('Asia/Dhaka'))

const read = <T,>(k: string, fallback: () => T): T => {
  if (!hasStorage) return fallback()
  try { const v = localStorage.getItem(PREFIX + k); return v ? JSON.parse(v) : fallback() } catch { return fallback() }
}
export const write = (k: string, v: unknown) => { if (hasStorage) try { localStorage.setItem(PREFIX + k, JSON.stringify(v)) } catch { /* storage full or blocked: keep working in memory */ } }
export const readKey = read

function load(): State {
  const db = read('db', freshDB)
  write('db', db)
  return { db, userId: read('session', () => 'U-01'), lang: read('lang', () => 'en' as const), settings: read('settings', () => ({ aiOff: [], versions: {} }) as Settings) }
}
let state: State = load()
const listeners = new Set<() => void>()
function set(next: Partial<State>) {
  state = { ...state, ...next }
  if (next.db) write('db', next.db)
  if (next.userId) write('session', next.userId)
  if (next.lang) write('lang', next.lang)
  if (next.settings) write('settings', next.settings)
  listeners.forEach((l) => l())
}
const server = state
export function useStore() {
  return useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => state, () => server)
}
export const getState = () => state
export const currentUser = (s: State = state): User => s.db.users.find((u) => u.id === s.userId) ?? s.db.users[0]
export const now = () => new Date().toISOString()
let seq = 0
export const newId = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`

function remember(u: User, line: string) {
  const prev = read<string>(`memory:${u.id}`, () => '')
  const head = `Preferences: language ${state.lang}. Role ${u.role}.`
  const recent = [line, ...prev.split('\n').slice(1)].filter(Boolean)
  while ([head, ...recent].join(' ').split(/\s+/).length > 300) recent.pop()
  write(`memory:${u.id}`, [head, ...recent].join('\n'))
}

interface ActOptions { action: Action; record: string; label: string; caseId?: string; ai?: AiMeta | null }
/** Every data change goes through here: role and ownership check, change, audit entry. */
export function act({ action, record, label, caseId, ai = null }: ActOptions, change?: (db: DB, u: User) => void): boolean {
  const u = currentUser()
  const c = caseId ? state.db.cases.find((x) => x.id === caseId) : undefined
  const allowed = can(u, action, c)
  const db: DB = structuredClone(state.db)
  if (allowed) change?.(db, u)
  db.audit_events.unshift(event(u.alias, allowed ? label : `Denied: ${label}`, record, ai))
  set({ db })
  if (allowed) remember(u, `${now().slice(0, 16)} ${label} ${record}`)
  return allowed
}
const event = (actor: string, action: string, record: string, ai: AiMeta | null): AuditEvent => {
  const t = now()
  return { id: newId('AU'), actor, action, record_id: record, ai_meta: ai, timestamp: t, created_at: t, updated_at: t, source: 'user' }
}
export function logAi(record: string, meta: AiMeta): string {
  const db: DB = structuredClone(state.db)
  const e = event(currentUser().alias, `AI call: ${meta.agent}`, record, meta)
  db.audit_events.unshift(e)
  set({ db })
  return e.id
}
export function decideAi(auditId: string, decision: string, record: string) {
  const db: DB = structuredClone(state.db)
  const call = db.audit_events.find((e) => e.id === auditId)
  if (call?.ai_meta) call.ai_meta.decision = decision
  db.audit_events.unshift(event(currentUser().alias, `AI suggestion ${decision}`, record, call?.ai_meta ?? null))
  set({ db })
}
export const setUser = (userId: string) => set({ userId })
export const setLang = (lang: 'en' | 'bn') => set({ lang })
export const setSettings = (settings: Settings) => set({ settings })
export function resetDemo() {
  if (hasStorage) Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k))
  set({ db: freshDB(), userId: 'U-01', lang: 'en', settings: { aiOff: [], versions: {} } })
}
