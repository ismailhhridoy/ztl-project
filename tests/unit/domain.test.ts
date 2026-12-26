import { describe, expect, it } from 'vitest'
import { fees } from '../../src/domain/fees'
import { addDays, ageOn, biometricsAgeRequired, daysRemaining, estimateBil, isDate, priority, reminders, todayIn } from '../../src/domain/deadlines'
import { readiness } from '../../src/domain/evidence'
import { guard, redact } from '../../src/domain/guardrail'
import { retrieve } from '../../src/domain/retrieval'
import { can } from '../../src/domain/permissions'
import { mapForm } from '../../src/domain/forms'
import { caseIssues } from '../../src/domain/issues'
import { freshDB } from '../../src/store'
import { checkOutput, ruleResult } from '../../src/ai/core'
import handler from '../../netlify/functions/ai'

describe('fee formulas', () => {
  it('caps an eligible family of six with three chargeable', () => {
    const f = fees([{ applicants: 6, chargeable: 3, eligibleFamily: true }])
    expect([f.processing, f.biometrics, f.total, f.bdt]).toEqual([500, 170, 670, 60300])
  })
  it('does not cap ineligible groups and sums groups', () => {
    const f = fees([{ applicants: 6, chargeable: 3, eligibleFamily: false }, { applicants: 2, chargeable: 1, eligibleFamily: true }])
    expect([f.processing, f.biometrics]).toEqual([800, 340])
  })
})
describe('deadline formulas', () => {
  it('counts calendar days, negative when overdue', () => {
    expect(daysRemaining('2027-01-08', '2027-01-01')).toBe(7)
    expect(daysRemaining('2026-12-30', '2027-01-01')).toBe(-2)
    expect(priority(-2)).toBe('Overdue'); expect(priority(7)).toBe('High priority')
  })
  it('uses the notice timezone for today', () => {
    const at = new Date('2027-01-01T01:00:00Z')
    expect(todayIn('Asia/Dhaka', at)).toBe('2027-01-01'); expect(todayIn('America/Toronto', at)).toBe('2026-12-31')
  })
  it('schedules reminders 14, 7, 3, 1 days before', () => {
    const r = reminders('2027-01-08', '2027-01-01')
    expect(r.map((x) => x.date)).toEqual(['2026-12-25', '2027-01-01', '2027-01-05', '2027-01-07'])
    expect(r.map((x) => x.state)).toEqual(['Elapsed', 'Due today', 'Scheduled', 'Scheduled'])
  })
  it('estimates BIL as receipt + 30 and rejects invalid dates', () => {
    expect(estimateBil('2027-01-01')).toBe('2027-01-31'); expect(isDate('2027-02-31')).toBe(false); expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })
  it('applies biometric ages 14 to 79', () => {
    expect([13, 14, 79, 80].map(biometricsAgeRequired)).toEqual([false, true, true, false])
    expect(ageOn('2013-01-02', '2027-01-01')).toBe(13)
  })
})
describe('readiness', () => {
  const item = (status: string, required = true) => ({ status, required, category: 'x' })
  it('rounds verified over applicable required, excluding waived and optional', () => {
    expect(readiness([...Array(8).fill(item('verified')), item('missing'), item('missing'), item('waived'), item('missing', false)]).label).toBe('80% ready')
  })
  it('shows checklist pending for zero and blocks on critical flags', () => {
    expect(readiness([]).label).toBe('Checklist pending')
    expect(readiness([item('verified')], ['SPELLING']).ready).toBe(false)
  })
})
describe('seed and exceptions', () => {
  const db = freshDB()
  const issues = (id: string) => caseIssues(db.cases.find((c) => c.id === id)!, db.applicants.filter((a) => a.case_id === id), db.evidence.filter((e) => e.case_id === id), db.tasks.filter((t) => t.case_id === id)).map((i) => i.code)
  it('has the specified counts', () => {
    expect([db.users.length, db.cases.length, db.applicants.length, db.evidence.length, db.tasks.length, db.artifacts.length, db.reviews.length, db.events.length]).toEqual([8, 60, 84, 480, 150, 90, 24, 120])
    expect(db.cases.filter((c) => c.applicant_ids.length > 1).length).toBe(12)
  })
  it('surfaces all eight exception scenarios', () => {
    expect(issues('VL-009')).toContain('AGE_14'); expect(issues('VL-020')).toContain('AGE_80')
    expect(issues('VL-021')).toContain('BIO_EXPIRES'); expect(issues('VL-022')).toContain('BIO_UNCONFIRMED')
    expect(issues('VL-010')).toContain('FAMILY_INELIGIBLE'); expect(issues('VL-011')).toContain('APPLYING_SEPARATELY')
    expect(issues('VL-012')).toContain('TRANSLATION')
    expect(issues('VL-013')).toEqual(expect.arrayContaining(['DUPLICATE', 'SPELLING']))
    expect(issues('VL-005')).toContain('DURATION_MISMATCH'); expect(issues('VL-023')).toContain('REFUSAL_CONFLICT')
    expect(issues('VL-026')).toContain('SUPERSEDED')
    expect(issues('VL-024')).toContain('DATE_MISSING'); expect(issues('VL-025')).toContain('DATE_INVALID'); expect(issues('VL-027')).toContain('BIL_ESTIMATE')
  })
  it('maps 12 of 14 form fields for VL-007', () => {
    const f = mapForm(db.evidence.filter((e) => e.case_id === 'VL-007'))
    expect([f.filled, f.total]).toEqual([12, 14]); expect(f.missing).toEqual(['Employment start date', 'Previous refusal details'])
  })
  it('enforces roles, authorization and ownership', () => {
    const user = (id: string) => db.users.find((u) => u.id === id)!
    const vl1 = db.cases[0]
    expect(can(user('U-01'), 'deadline.confirm', vl1)).toBe(true)
    expect(can(user('U-03'), 'deadline.confirm', vl1)).toBe(false)
    expect(can(user('U-08'), 'packet.approve')).toBe(false)
    expect(can(user('U-04'), 'intake.start', vl1)).toBe(false)
    expect(can(user('U-02'), 'message.approve', vl1)).toBe(true)
    expect(can(user('U-06'), 'message.draft')).toBe(false)
  })
})
describe('retrieval and guardrail', () => {
  it('returns at most three matching records, none for unrelated text', () => {
    const r = retrieve('biometrics fee family exemption')
    expect(r.length).toBeLessThanOrEqual(3); expect(r[0].id).toBe('K06'); expect(retrieve('zebra volcano')).toEqual([])
  })
  it('rejects contacts, predictions and unknown numbers', () => {
    expect(guard({ a: 'mail me x@y.com' }, '')).toMatch(/contact/)
    expect(guard({ a: 'Your visa will be approved' }, '')).toMatch(/advice/)
    expect(guard({ a: 'Stay 30 days' }, '14 days')).toMatch(/numbers/)
    expect(guard({ a: '১৪ দিন' }, '14 days')).toBeNull()
  })
  it('redacts names, emails, numbers and IDs', () => {
    expect(redact('Karim Demo A1234567 a@b.co +880 1700 000000', ['Karim Demo'])).not.toMatch(/Karim|A1234567|a@b|1700/)
  })
  it('accepts rule results through the same output check', () => {
    const input = { missing: ['bank_statement'], deadlines: ['2027-01-15'], tone: 'polite' }
    expect('value' in checkOutput('message', ruleResult('message', input), input, [])).toBe(true)
  })
})
describe('AI function', () => {
  const post = (body: unknown, ip = 'a') => handler(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }), { ip })
  const good = { agent: 'message', input: { missing: ['bank_statement'], deadlines: [], tone: 'polite' } }
  it('falls back cleanly without keys', async () => {
    delete process.env.GEMINI_API_KEY_1; delete process.env.GEMINI_API_KEY_2
    const r = await (await post(good)).json()
    expect(r.aiFallback).toBe(true); expect(r.output.english).toContain('Please provide your bank statement.')
  })
  it('rejects bad and oversized input and rate limits', async () => {
    expect((await post({ agent: 'message', input: { name: 'x' } }, 'b')).status).toBe(400)
    expect((await post({ x: 'y'.repeat(5000) }, 'b')).status).toBe(413)
    for (let i = 0; i < 20; i++) await post(good, 'c')
    expect((await post(good, 'c')).status).toBe(429)
  })
  it('rotates keys then models, and does not retry HTTP 400', async () => {
    process.env.GEMINI_API_KEY_1 = 'test-one'; process.env.GEMINI_API_KEY_2 = 'test-two'
    const real = globalThis.fetch, seen: string[] = []
    let status = 429
    globalThis.fetch = (async (url: any, init: any) => { seen.push(`${String(url).split('models/')[1].split(':')[0]} ${init.headers['x-goog-api-key']}`); return new Response('{}', { status }) }) as typeof fetch
    const r = await (await post(good, 'd')).json()
    expect(seen).toEqual(['gemini-2.5-flash test-one', 'gemini-2.5-flash test-two', 'gemini-2.5-flash-lite test-one', 'gemini-2.5-flash-lite test-two', 'gemini-3.5-flash-lite test-one', 'gemini-3.5-flash-lite test-two'])
    expect(r.aiFallback).toBe(true); expect(JSON.stringify(r)).not.toContain('test-one')
    seen.length = 0; status = 400; await post(good, 'e'); expect(seen.length).toBe(1)
    globalThis.fetch = real; delete process.env.GEMINI_API_KEY_1; delete process.env.GEMINI_API_KEY_2
  })
})
