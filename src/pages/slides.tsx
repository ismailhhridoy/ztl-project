import { List, Page, Table } from '../components/ui'
import type { ReactNode } from 'react'

function Deck({ title, slides }: { title: string; slides: [string, ReactNode][] }) {
  return <Page title={title} intro={`${slides.length} slides. Synthetic demo product.`}>{slides.map(([h, body], i) => <section key={h} className="flex min-h-64 flex-col rounded-lg border border-slate-300 bg-white p-6 sm:aspect-video"><p className="text-xs text-slate-500">Slide {i + 1} of {slides.length}</p><h2 className="mb-3 text-xl font-bold text-teal-800">{h}</h2><div className="flex-1 overflow-auto">{body}</div></section>)}</Page>
}
const L = (...items: string[]) => <List items={items} />

export function Presentation() {
  return <Deck title="Presentation" slides={[
    ['VisaLedger AI', L('Manage every immigration case, deadline and document in one place, with AI assistance and human approval.', 'AI-native case workflow for Canadian visitor visa practices in Dhaka')],
    ['The problem', L('30–100 active files, Bangla and English evidence by email and chat', 'Planning estimate: 6 staff hours per new application, BDT 96,000 a month at 60 cases', 'Missed notices and contradictory dates cause rework, delay or refusal')],
    ['Workflow', L('Intake and consent create tasks', 'Rules build checklist, fees and reminders', 'AI suggests gaps and conflicts; humans verify', 'Representative approves forms, messages and closure')],
    ['Features', L('Cases, deadlines, evidence, fees', 'Interview practice, bilingual messages, form worksheets', 'Supervisory review, AI self-check, audit trail')],
    ['AI with guardrails', L('Three agents, strict schemas, cited knowledge records', 'No names or IDs sent', 'Rule-based fallback; nothing changes without a person')],
    ['Trust and compliance', L('Versioned rules with source links', 'Role checks and audit trail', 'Production needs server authentication and Bangladesh-hosted storage')],
    ['Success measure', L('Median staff time from 6 hours to 2 hours per submission-ready application', 'Measured from timestamped workflow events in a pilot; not yet measured')],
    ['Next step', L('Try /demo-user', 'Pilot with authorized reviewers', 'Verify sources and Bangla text professionally')],
  ]} />
}

const YEARS: [string, string, string, string, string][] = [
  ['1', '100 × $1,200 = $120,000', '30 × $3,600 = $108,000', '5 × $12,000 = $60,000', 'US$288,000'],
  ['2', '500 × $1,200 = $600,000', '200 × $3,600 = $720,000', '30 × $12,000 = $360,000', 'US$1,680,000'],
  ['3', '2,000 × $1,200 = $2,400,000', '1,000 × $3,600 = $3,600,000', '200 × $12,000 = $2,400,000', 'US$8,400,000'],
  ['4', '8,000 × $1,200 = $9,600,000', '4,000 × $3,600 = $14,400,000', '800 × $12,000 = $9,600,000', 'US$33,600,000'],
  ['5', '20,000 × $1,200 = $24,000,000', '12,000 × $3,600 = $43,200,000', '3,000 × $12,000 = $36,000,000', 'US$103,200,000'],
]
const P = <p className="mt-2 text-sm font-semibold">All figures: Projection.</p>
export function Pitchdeck() {
  return <Deck title="Pitch deck" slides={[
    ['VisaLedger AI', L('One place for immigration cases, deadlines and documents', 'AI assistance, human approval')],
    ['Problem', <>{L('Projection: 20 new applications × 6 hours × BDT 800 = BDT 96,000 staff cost a month for a 60-case practice', 'Target: 2 hours per application, to be validated in pilots')}{P}</>],
    ['Solution and who pays', L('Buyers: immigration law firms, authorized consultancies, enterprise immigration providers', 'Bilingual evidence reconciliation, versioned rules, transparent family fees, source-linked interview practice, measurable human review')],
    ['Pricing and margin', <><Table head={['Plan', 'Per firm per month', 'Cost to serve', 'Gross margin']} rows={[['Starter', 'BDT 12,000 / US$100', 'US$25', '75%'], ['Practice', 'BDT 36,000 / US$300', 'US$75', '75%'], ['Enterprise', 'BDT 120,000 / US$1,000', 'US$250', '75%']]} /><p className="text-sm">Projection: assumed BDT 120 = US$1. Cost is 10% AI, 8% infrastructure, 7% support.</p></>],
    ['Five-year revenue', <><Table head={['Year', 'Starter', 'Practice', 'Enterprise', 'Total']} rows={YEARS} />{P}</>],
    ['Assumptions', L('Projection: customer counts are average full-year-equivalent paying firms in mutually exclusive tiers', 'Projection: annual price = monthly × 12', 'Projection: 10% annual logo churn, replacements included in acquisition needs', 'Projection: 20% qualified trial-to-paid conversion', 'Projection: constant 75% gross margin and illustrative exchange rate', 'Projection: year 5 needs 35,000 global paying firms, more visa categories and partners. Aggressive, needs market validation. At 50% adoption: US$51.6M')],
    ['Local and national', L('Projection: first 50–100 paying practices in Dhaka via law offices, authorized representatives and document-service partners', 'Bangla and English onboarding, mobile-first, resumable drafts; bank transfer or bKash invoicing later', 'All eight divisions: remote onboarding, training, bKash and Nagad billing later, Bangladesh-hosted storage')],
    ['Global', <><Table head={['Country', 'Language / currency', 'Law', 'Hosting']} rows={[['Canada', 'English, French / CAD', <><a className="underline" href="https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/02_05_d_15" rel="noreferrer">IRPA s.91, PIPEDA or provincial law</a></>, 'Canada'], ['United Kingdom', 'English / GBP', <a className="underline" href="https://www.gov.uk/data-protection" rel="noreferrer">UK GDPR, Data Protection Act 2018</a>, 'UK'], ['Australia', 'English / AUD', <a className="underline" href="https://www.oaic.gov.au/privacy/privacy-legislation/the-privacy-act" rel="noreferrer">Privacy Act 1988, APPs</a>, 'Australia']]} /><p className="text-sm">Regional hosting is a product choice. Each country needs reviewed rules, licensing, forms, fees, transfer safeguards and retention first.</p></>],
    ['Competition and moat', L('Alternatives: Docketwise, INSZoom, spreadsheets with email. Their current capabilities are not verified here, so no comparison is claimed.', 'Our focus: Bangla-English reconciliation, jurisdiction-versioned rules, family-fee calculations, source-linked practice, measurable review', 'Defensibility: reviewed bilingual knowledge, consented correction patterns, regression tests')],
    ['Ask and next steps', <>{L('Projection: interview 20 practice owners, recruit authorized reviewers', 'Projection: 100 paying firms from 500 qualified trials in 8 weeks', 'No customers or revenue today')}{P}</>],
  ]} />
}
