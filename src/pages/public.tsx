import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Card, Page, Table } from '../components/ui'
import { setUser } from '../store'
import { useT } from '../i18n'
import tests from '../data/test-results.json'

const LINE = 'Manage every immigration case, deadline and document in one place, with AI assistance and human approval.'
export function Landing() {
  const t = useT()
  return (
    <div>
      <section className="bg-teal-900 px-4 py-14 text-white"><div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold sm:text-4xl">{t(LINE)}</h1>
        <p className="mt-3 max-w-2xl text-teal-100">For immigration lawyers and authorized consultants in Dhaka handling Canadian visitor visa files.</p>
        <Link to="/demo-user" className="mt-6 inline-block rounded-md bg-white px-5 py-3 font-semibold text-teal-900">{t('Try the live demo')}</Link>
      </div></section>
      <Page level="h2" title="Why VisaLedger AI" intro="Planning estimate, to be validated in pilots: 20 new applications × 6 staff hours × BDT 800 = BDT 96,000 of staff time a month.">
        <Card title="The problem"><p>Evidence arrives in Bangla and English through email and chat. Staff retype form fields, translate requests and chase dates. A missed biometrics letter or contradictory travel dates can cause rework, delay or refusal.</p></Card>
        <div className="grid gap-3 md:grid-cols-3">{[['No missed dates', 'Deadlines in the notice timezone with reminders at 14, 7, 3 and 1 days.'], ['Evidence you can trace', 'Every verified item links to its source; unresolved critical flags block filing readiness.'], ['Bilingual, approved by people', 'English and Bangla drafts that nobody receives until a person approves.']].map(([h, p]) => <Card key={h} title={h}><p className="text-sm">{p}</p></Card>)}</div>
        <Card title="How it works"><ol className="list-decimal space-y-1 pl-5"><li>Open a matter and record consent; tasks are created.</li><li>Rules build the checklist, fees and reminders; AI suggests gaps and conflicts.</li><li>A person verifies, approves and files through the official IRCC channel.</li></ol></Card>
        <Card title="FAQ">{[['Does it file with IRCC?', 'No. There is no government portal integration. You file through the official channel.'], ['Does it predict approval?', 'No. It organizes evidence and never predicts a decision.'], ['Is my data real?', 'No. Every record is synthetic demo data stored only in your browser.'], ['What if the AI is unavailable?', 'Rule-based results are shown and labelled.']].map(([q, a]) => <details key={q} className="border-b py-2"><summary className="cursor-pointer font-medium">{q}</summary><p className="text-sm">{a}</p></details>)}</Card>
      </Page>
    </div>
  )
}

export const CLAIMS: [string, string, string][] = [['F1', 'Case management', '/app/cases'], ['F2', 'Deadline tracking', '/app/deadlines'], ['F3', 'Evidence organization', '/app/evidence'], ['F4', 'Government fee calculator', '/app/fees'], ['F5', 'AI interview preparation', '/app/interview'], ['F6', 'Multilingual client communication', '/app/messages'], ['F7', 'Form generation', '/app/forms'], ['F8', 'Supervisory review', '/admin'], ['F9', 'AI self-check', '/audit'], ['F10', 'Audit trail', '/audit']]
export function Features() {
  const data = tests as { date: string; e2e: { title: string; status: string }[] } | null
  return (
    <Page title="Features" intro="A claim is marked Built only when its browser test passed in the recorded run. F5, F6 and F9 also work when the AI is unavailable: they show rule-based results and say so.">
      <Card><Table head={['No.', 'Name', 'Link', 'Status', 'Last passing test']} rows={CLAIMS.map(([n, name, to]) => {
        const runs = data?.e2e.filter((t) => t.title.startsWith(n + ' ')) ?? []
        const ok = runs.length > 0 && runs.every((t) => t.status === 'passed')
        return [n, name, <Link className="underline" to={to}>{to}</Link>, <Badge tone={ok ? 'good' : 'bad'}>{ok ? 'Built' : 'Not built'}</Badge>, ok ? data!.date : '—']
      })} /></Card>
    </Page>
  )
}
function Demo({ userId, to, label }: { userId: string; to: string; label: string }) {
  const nav = useNavigate()
  const go = () => { setUser(userId); nav(to) }
  useEffect(go, [])
  return <Page title={label}><Card><p className="mb-3">Signing in to the simulated {label.toLowerCase()} with no password, then opening a 5-step guided tour.</p><Button onClick={go}>Continue</Button></Card></Page>
}
export const DemoUser = () => <Demo userId="U-01" to="/app?tour=user&step=1" label="Demo user" />
export const DemoAdmin = () => <Demo userId="U-02" to="/admin?tour=admin&step=1" label="Demo admin" />
export const NotFound = () => <Page title="Page not found"><Card><Link className="underline" to="/">Go home</Link></Card></Page>
