import type { Applicant, Case, Evidence, Task } from './types'
import { addDays, ageOn, biometricsAgeRequired, estimateBil, isDate, isWeekend, todayIn } from './deadlines'
import { duplicates, spellingConflict } from './evidence'
export interface Issue { code: string; critical: boolean; text: string }

/** Every unresolved exception on a case. Deterministic; never invents values. */
export function caseIssues(c: Case, apps: Applicant[], evidence: Evidence[], tasks: Task[], now = new Date()): Issue[] {
  const out: Issue[] = []
  const add = (code: string, critical: boolean, text: string) => out.push({ code, critical, text })
  const today = todayIn('Asia/Dhaka', now)
  const submitted = today
  for (const a of apps) {
    const age = ageOn(a.dob, submitted), later = ageOn(a.dob, addDays(submitted, 180))
    if (age < 14 && later >= 14) add('AGE_14', false, `${a.alias} turns 14 after submission. Age on the submission date controls biometrics; re-check if the application is filed later.`)
    if (age < 80 && later >= 80) add('AGE_80', false, `${a.alias} turns 80 after submission. Biometrics ${biometricsAgeRequired(age) ? 'still required at age ' + age : 'not required'} on the submission date.`)
    if (a.biometric_status === 'unconfirmed') add('BIO_UNCONFIRMED', true, `${a.alias}: prior biometric validity is unconfirmed.`)
    if (a.biometric_expiry && isDate(a.intake.travel_start) && a.biometric_expiry <= addDays(a.intake.travel_start, a.intake.travel_days))
      add('BIO_EXPIRES', true, `${a.alias}: prior biometrics expire ${a.biometric_expiry}, during or before planned travel.`)
    if (a.intake.travel_start_raw && !isDate(a.intake.travel_start_raw.split('/').reverse().join('-'))) add('DATE_INVALID', true, `${a.alias}: travel date "${a.intake.travel_start_raw}" is not a valid date.`)
    else if (!isDate(a.intake.travel_start)) add('DATE_MISSING', true, `${a.alias}: travel start date is missing.`)
    const { travel_days: t, invitation_days: i } = a.intake
    if (i && i !== t) add('DURATION_MISMATCH', true, `Travel duration mismatch: ${t} vs ${i} days`)
    if (a.intake.invitation_mentions_refusal && !a.intake.previous_refusal) add('REFUSAL_CONFLICT', true, `${a.alias}: invitation letter mentions an earlier refusal but intake says none.`)
  }
  if (apps.some((a) => a.relationship === 'cousin')) add('FAMILY_INELIGIBLE', false, 'A cousin is in this group. Family fee caps are not applied automatically.')
  if (apps.length > 1 && !c.applying_together) add('APPLYING_SEPARATELY', false, 'Relatives apply separately. Family fee caps are not applied automatically.')
  for (const e of evidence) if (e.category === 'marriage_certificate' && e.language !== 'en' && !evidence.some((t) => t.category === 'marriage_translation' && t.applicant_id === e.applicant_id && t.status === 'verified'))
    add('TRANSLATION', true, 'Bangla marriage certificate lacks an accepted translation or affidavit.')
  for (const [a, b] of duplicates(evidence)) add('DUPLICATE', false, `Duplicate evidence files: ${a} and ${b} have identical hashes.`)
  const names = spellingConflict(evidence)
  if (names) add('SPELLING', true, `Conflicting passport spellings: ${names.join(' / ')}.`)
  for (const t of tasks.filter((t) => t.status === 'open')) {
    if (t.supersedes) {
      const old = tasks.find((o) => o.id === t.supersedes)
      if (!t.confirmed) add('SUPERSEDED', true, `Revised notice ${t.id} (${t.due_at}, ${t.timezone}) supersedes ${t.supersedes} (${old?.due_at}). Original preserved; confirm the new date.`)
    }
    if (t.due_at && isWeekend(t.due_at) && !t.confirmed) add('WEEKEND', false, `${t.id} due date ${t.due_at} falls on a weekend. No extension is assumed.`)
    if (!t.due_at && t.type === 'biometrics_bil' && t.received_at) add('BIL_ESTIMATE', true, `Unconfirmed estimate: ${estimateBil(t.received_at)} (receipt date + 30 days). Record the date on the BIL.`)
  }
  return out
}
