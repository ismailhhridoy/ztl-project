// Generates src/data/seed.json. Synthetic demo data only.
// Keys ending in "_offset" are day offsets; the app turns them into dates on first load and freezes them.
import { writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

let s = 42
const rnd = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor((s / 2147483648) * n) }
const pick = (a) => a[rnd(a.length)]
const hash = (x) => createHash('sha256').update(x).digest('hex').slice(0, 32)
const id = (p, n, w = 3) => `${p}-${String(n).padStart(w, '0')}`
const stamp = (r, off = -rnd(90)) => ({ ...r, created_at_offset: off, updated_at_offset: off, source: 'seed' })

const users = [
  ['U-01', 'Rafiq Demo', 'representative', 'en', true],
  ['U-02', 'Demo Admin', 'admin', 'en', true],
  ['U-03', 'Mita Demo', 'coordinator', 'bn', false],
  ['U-04', 'Sadia Demo', 'representative', 'en', true],
  ['U-05', 'Tanvir Demo', 'coordinator', 'bn', false],
  ['U-06', 'Rahman Demo', 'applicant', 'bn', false],
  ['U-07', 'Farzana Demo', 'coordinator', 'en', false],
  ['U-08', 'Imran Demo', 'representative', 'en', false],
].map(([i, alias, role, language, authorized]) => stamp({ id: i, alias, role, language, authorized }, -90))

const named = ['Rahman Demo', 'Karim Demo', 'Akter Demo', 'Hasan Demo Family', 'Nabila Demo', 'Saha Demo', 'Alam Demo', 'Jahan Demo']
const first = ['Arif', 'Bristy', 'Chowdhury', 'Dipa', 'Emon', 'Faria', 'Galib', 'Habiba', 'Ishrat', 'Jamil', 'Kona', 'Lamia', 'Mahin', 'Nusrat', 'Omar', 'Priya', 'Quazi', 'Rumi', 'Shuvo', 'Tania', 'Urmi', 'Wahid', 'Yasmin', 'Zahid', 'Anika', 'Biplob']
const stages = ['intake', 'evidence', 'evidence', 'forms', 'review', 'submitted', 'approved', 'refused', 'closed']

// 12 family groups = VL-004 plus 11 others; extras total 24 (84 applicants - 60 cases)
const extras = { 4: 5, 9: 2, 10: 2, 11: 2, 12: 2, 13: 2, 14: 2, 15: 2, 16: 2, 17: 1, 18: 1, 19: 1 }

const cases = [], applicants = [], evidence = [], tasks = [], artifacts = [], reviews = [], events = []

for (let n = 1; n <= 60; n++) {
  const cid = id('VL', n)
  const title = named[n - 1] ?? `${first[(n - 9) % 26]} Demo ${n}${extras[n] ? ' Family' : ''}`
  const stage = n === 1 ? 'new' : n <= 8 ? (n === 8 ? 'review' : 'evidence') : stages[(n - 9) % stages.length]
  const ids = []
  for (let k = 0; k <= (extras[n] ?? 0); k++) {
    const aid = id('AP', applicants.length + 1)
    ids.push(aid)
    const age = k === 0 ? 28 + rnd(30) : k === 1 ? 26 + rnd(25) : 3 + rnd(12)
    applicants.push(stamp({
      id: aid, case_id: cid,
      alias: k === 0 ? title.replace(' Family', '') : `${title.replace(' Family', '')} Relative ${k}`,
      dob_offset: -Math.round(age * 365.25) - 100,
      relationship: k === 0 ? 'principal' : k === 1 ? 'spouse' : 'child',
      intake: { purpose: 'family visit', travel_start_offset: 75, travel_days: 14, previous_refusal: false },
      biometric_status: pick(['required', 'required', 'prior_valid', 'unconfirmed']),
    }))
  }
  cases.push(stamp({
    id: cid, title, owner_id: n <= 8 ? 'U-01' : pick(['U-01', 'U-04']), coordinator_id: n <= 8 ? 'U-03' : pick(['U-03', 'U-05', 'U-07']),
    applicant_ids: ids, stage, consent: stage !== 'new', route: 'Online IRCC account - visitor visa (TRV)',
    applying_together: true, family_eligible: !!extras[n], flags: [], fee_snapshot: {},
  }))
}

const ap = (cid, k = 0) => applicants.find((a) => a.id === cases.find((c) => c.id === cid).applicant_ids[k])

// VL-004: six eligible applicants, exactly three chargeable for biometrics
;[['principal', 45, 'required'], ['spouse', 41, 'required'], ['child', 17, 'required'], ['child', 11, 'exempt_age'], ['child', 8, 'exempt_age'], ['child', 4, 'exempt_age']].forEach(([rel, age, bio], k) => {
  Object.assign(ap('VL-004', k), { relationship: rel, dob_offset: -Math.round(age * 365.25) - 100, biometric_status: bio })
})
Object.assign(ap('VL-005').intake, { travel_days: 14, invitation_days: 21 })

// Exception 1: child turns 14 after submission; adult turns 80 after submission
Object.assign(ap('VL-009', 2), { dob_offset: -Math.round(14 * 365.25) + 20, biometric_status: 'exempt_age' })
Object.assign(ap('VL-020'), { dob_offset: -Math.round(80 * 365.25) + 25 })
// Exception 2: prior biometrics expire during planned travel / unconfirmed
Object.assign(ap('VL-021'), { biometric_status: 'prior_valid', biometric_expiry_offset: 80 })
ap('VL-022').biometric_status = 'unconfirmed'
// Exception 3: six relatives incl. an ineligible cousin
ap('VL-010', 2).relationship = 'cousin'
cases.find((c) => c.id === 'VL-010').family_eligible = false
cases.find((c) => c.id === 'VL-011').applying_together = false
// Exception 6: earlier refusal disclosure conflicts with intake
Object.assign(ap('VL-023').intake, { travel_days: 10, invitation_days: 30, previous_refusal: false, invitation_mentions_refusal: true })
// Exception 8: missing and invalid dates
Object.assign(ap('VL-024').intake, { travel_start_offset: null })
Object.assign(ap('VL-025').intake, { travel_start_raw: '31/02/2027', travel_start_offset: null })

// Evidence: 480 records
const CATS = ['passport', 'bank_statement', 'employment_letter', 'invitation_letter', 'travel_plan', 'marriage_certificate', 'family_info', 'photo', 'property_record', 'income_tax']
const LABEL = { passport: 'Passport bio page', bank_statement: 'Bank statement', employment_letter: 'Employment letter', invitation_letter: 'Invitation letter', travel_plan: 'Travel plan', marriage_certificate: 'Marriage certificate', family_info: 'Family information form (IMM 5645)', photo: 'Digital photo', property_record: 'Property record', income_tax: 'Income tax return', marriage_translation: 'Marriage certificate translation' }
function ev(a, category, status, extra = {}) {
  const eid = id('EV', evidence.length + 1)
  const language = category === 'marriage_certificate' ? 'bn' : pick(['en', 'en', 'bn', 'mixed'])
  evidence.push(stamp({
    id: eid, applicant_id: a.id, case_id: a.case_id, category, label: LABEL[category] ?? category, language,
    hash: hash(eid), version: 1, status, required: true,
    source_fields: { preview: `Synthetic demo data. ${LABEL[category]} for ${a.alias}. Reference ${eid}.` }, ...extra,
  }))
  return evidence.at(-1)
}

// VL-003: exactly 10 required items, 8 verified, 2 missing
const a3 = ap('VL-003')
;['passport', 'employment_letter', 'invitation_letter', 'travel_plan', 'marriage_certificate', 'family_info', 'photo', 'property_record'].forEach((c) => ev(a3, c, 'verified'))
ev(a3, 'bank_statement', 'missing', { hash: '' })
ev(a3, 'marriage_translation', 'missing', { hash: '' })
// VL-006: bank statement missing
CATS.slice(0, 6).forEach((c) => ev(ap('VL-006'), c, c === 'bank_statement' ? 'missing' : 'verified'))
// VL-007: verified form sources
const a7 = ap('VL-007')
ev(a7, 'passport', 'verified', { source_fields: { preview: 'Synthetic demo data. Passport bio page for Alam Demo.', family_name: 'Alam', given_name: 'Demo', date_of_birth: '1988-03-14', place_of_birth: 'Dhaka', citizenship: 'Bangladesh', passport_expiry: '2031-08-01', sex: 'Unspecified' } })
ev(a7, 'employment_letter', 'verified', { source_fields: { preview: 'Synthetic demo data. Employment letter: Accounts officer at Sample Traders (Demo). Start date not stated.', occupation: 'Accounts officer', employer: 'Sample Traders (Demo)' } })
ev(a7, 'travel_plan', 'verified', { source_fields: { preview: 'Synthetic demo data. Travel plan: family visit, 14 days.', purpose: 'Family visit', travel_days: '14', funds_cad: '6000' } })
// VL-005 evidence
;['passport', 'bank_statement'].forEach((c) => ev(ap('VL-005'), c, 'verified'))
ev(ap('VL-005'), 'invitation_letter', 'received', { source_fields: { preview: 'Synthetic demo data. Invitation letter states a 21 day stay.' } })
// Exception 4: Bangla marriage certificate without translation
ev(ap('VL-012'), 'marriage_certificate', 'received', { language: 'bn' })
ev(ap('VL-012'), 'marriage_translation', 'missing', { hash: '' })
// Exception 5: duplicate hashes and conflicting passport spellings
const d = ev(ap('VL-013'), 'bank_statement', 'received')
ev(ap('VL-013'), 'bank_statement', 'received', { hash: d.hash })
ev(ap('VL-013'), 'passport', 'verified', { source_fields: { preview: 'Synthetic demo data. Passport spelling: Shuvo.', spelled_name: 'Shuvo Demo' } })
ev(ap('VL-013'), 'employment_letter', 'received', { source_fields: { preview: 'Synthetic demo data. Employment letter spelling: Shubho.', spelled_name: 'Shubho Demo' } })
ev(ap('VL-023'), 'invitation_letter', 'received', { source_fields: { preview: 'Synthetic demo data. Invitation states 30 days and mentions an earlier refusal.' } })

const reserved = new Set(['VL-003', 'VL-005', 'VL-006', 'VL-007'].map((c) => ap(c).id))
const pool = applicants.filter((a) => !reserved.has(a.id))
for (let i = 0; evidence.length < 480; i++) ev(pool[i % pool.length], CATS[Math.floor(i / pool.length) % CATS.length], pick(['verified', 'verified', 'verified', 'received', 'missing']))

// Tasks: 150. Offsets relative to demo initialization.
function task(case_id, type, assignee, due, extra = {}) {
  tasks.push(stamp({ id: id('TK', tasks.length + 1), case_id, type, assignee, due_at_offset: due, timezone: 'Asia/Dhaka', confirmed: false, status: 'open', supersedes: null, ...extra }))
  return tasks.at(-1)
}
task('VL-002', 'biometrics_bil', 'U-03', 7, { title: 'Biometric instruction letter (BIL) deadline' })
// Exception 7: revised notice supersedes a weekend deadline in another timezone
const orig = task('VL-026', 'additional_documents', 'U-05', 9, { title: 'Additional documents request', timezone: 'America/Toronto', confirmed: true, status: 'superseded' })
task('VL-026', 'additional_documents', 'U-05', 5, { title: 'Revised additional documents request', timezone: 'America/Toronto', supersedes: orig.id })
task('VL-027', 'biometrics_bil', 'U-03', null, { title: 'BIL deadline not recorded', received_at_offset: -3 })
task('VL-028', 'passport_request', 'U-03', -4, { title: 'Passport request (PPR)', confirmed: true })
const TT = [['collect_evidence', 'Collect missing evidence'], ['translation', 'Arrange translation'], ['biometrics_bil', 'Biometrics deadline'], ['passport_request', 'Passport request (PPR)'], ['follow_up', 'Client follow-up']]
for (let i = 0; tasks.length < 150; i++) {
  const c = cases[8 + (i % 52)]
  const [type, title] = TT[i % TT.length]
  task(c.id, type, c.coordinator_id, rnd(50) - 15, { title, confirmed: rnd(3) > 0, status: rnd(5) === 0 ? 'done' : 'open' })
}

// Artifacts: 90. VL-008 flagged bilingual message awaiting approval.
artifacts.push(stamp({
  id: 'AR-001', case_id: 'VL-008', type: 'message', version: 1, citations: ['K11', 'K09'], approval: 'pending', flagged: true,
  content: { english: 'Please provide your bank statement.', bangla: 'অনুগ্রহ করে আপনার ব্যাংক স্টেটমেন্ট দিন।', flag_reason: 'Flagged for supervisory review before release' },
  history: [{ version: 1, by: 'Mita Demo', action: 'created', at_offset: -1 }],
}, -1))
for (let i = 2; i <= 90; i++) {
  const c = cases[8 + ((i - 2) % 52)]
  const type = ['checklist', 'message', 'form_worksheet'][i % 3]
  artifacts.push(stamp({
    id: id('AR', i), case_id: c.id, type, version: 1, citations: [type === 'message' ? 'K11' : 'K04'],
    approval: ['approved', 'approved', 'draft', 'rejected'][i % 4], flagged: false,
    content: type === 'message' ? { english: 'Please provide your employment letter.', bangla: 'অনুগ্রহ করে আপনার চাকরির প্রত্যয়নপত্র দিন।' } : { note: `Synthetic demo ${type}` },
    history: [{ version: 1, by: 'Mita Demo', action: 'created', at_offset: -rnd(60) }],
  }))
}
const done = artifacts.filter((a) => a.approval === 'approved' || a.approval === 'rejected').slice(0, 24)
done.forEach((a, i) => reviews.push(stamp({ id: id('RV', i + 1), artifact_id: a.id, reviewer_id: pick(['U-01', 'U-04']), decision: a.approval, reason: a.approval === 'approved' ? 'Matches verified sources' : 'Needs a clearer document name' })))

const flow = ['matter_opened', 'consent_recorded', 'checklist_reviewed', 'evidence_verified', 'form_drafted', 'packet_reviewed']
for (let i = 0; i < 120; i++) {
  events.push(stamp({ id: id('WF', i + 1), case_id: cases[8 + (i % 52)].id, action: flow[i % flow.length], actor: pick(['Mita Demo', 'Tanvir Demo', 'Rafiq Demo']) }, -Math.round((i * 89) / 119)))
}

const seed = { label: 'Synthetic demo data', users, cases, applicants, evidence, tasks, artifacts, reviews, events, audit_events: [] }
writeFileSync(new URL('../src/data/seed.json', import.meta.url), JSON.stringify(seed))
console.log(Object.fromEntries(Object.entries(seed).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])), 'families', cases.filter((c) => c.applicant_ids.length > 1).length)
