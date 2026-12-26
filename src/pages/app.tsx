import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, List, Page, Table, inputCls } from '../components/ui'
import { act, currentUser, now, useStore, newId } from '../store'
import { ownsCase } from '../domain/permissions'
import { caseIssues } from '../domain/issues'
import { addDays, daysRemaining, estimateBil, isDate, priority, reminders, todayIn } from '../domain/deadlines'
import { duplicates, missingItems, readiness } from '../domain/evidence'
import { fees, RATE, type FeeGroup } from '../domain/fees'
import { GLOSSARY } from '../domain/rules'
import { DOC } from '../ai/core'

export function useVisibleCases() {
  const s = useStore(), u = currentUser(s)
  return { s, u, cases: s.db.cases.filter((c) => ownsCase(u, c)) }
}
/** Case selector defaulting to the sample record for this feature. Only owned cases are listed. */
export function useCase(featured: string) {
  const { s, u, cases } = useVisibleCases()
  const [params, setParams] = useSearchParams()
  const c = cases.find((x) => x.id === (params.get('case') ?? featured)) ?? cases[0]
  const picker = c ? (
    <label className="block max-w-sm text-sm">Case
      <select className={inputCls} value={c.id} onChange={(e) => setParams({ case: e.target.value })}>{cases.map((x) => <option key={x.id} value={x.id}>{x.id} — {x.title}</option>)}</select>
    </label>) : <Card><p>No case is assigned to this role. Choose “Rafiq Demo” in the header.</p></Card>
  const apps = c ? s.db.applicants.filter((a) => a.case_id === c.id) : []
  const evidence = c ? s.db.evidence.filter((e) => e.case_id === c.id) : []
  const tasks = c ? s.db.tasks.filter((t) => t.case_id === c.id) : []
  return { s, u, c, apps, evidence, tasks, picker, issues: c ? caseIssues(c, apps, evidence, tasks) : [] }
}
const STAGE: Record<string, string> = { new: 'New', intake: 'Intake in progress', evidence: 'Evidence collection', forms: 'Form preparation', review: 'Representative review', submitted: 'Submitted', approved: 'Approved', refused: 'Refused', closed: 'Closed' }

export function Dashboard() {
  const { s, cases } = useVisibleCases()
  const today = todayIn('Asia/Dhaka')
  const ids = new Set(cases.map((c) => c.id))
  const open = s.db.tasks.filter((t) => ids.has(t.case_id) && t.status === 'open' && t.due_at)
  const stats: [string, number][] = [['Cases', cases.length], ['Overdue notices', open.filter((t) => t.due_at! < today).length], ['Due in 14 days', open.filter((t) => t.due_at! >= today && t.due_at! <= addDays(today, 14)).length], ['Awaiting approval', s.db.artifacts.filter((a) => ids.has(a.case_id) && a.approval === 'pending').length]]
  const links: [string, string][] = [['F1 Start intake', '/app/cases'], ['F2 Confirm notice', '/app/deadlines'], ['F3 Check evidence', '/app/evidence'], ['F4 Calculate fees', '/app/fees'], ['F5 Interview practice', '/app/interview'], ['F6 Bilingual request', '/app/messages'], ['F7 Form draft', '/app/forms']]
  return (
    <Page title="Workspace" intro="Synthetic demo data. Your changes stay in this browser only.">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([k, v]) => <Card key={k}><p className="text-sm text-slate-600">{k}</p><p className="text-3xl font-bold">{v}</p></Card>)}</div>
      <Card title="Sample tasks"><div className="flex flex-wrap gap-2">{links.map(([l, to]) => <Link key={to} to={to} className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100">{l}</Link>)}</div></Card>
      <Card title="Glossary"><Table head={['Term', 'Meaning', 'বাংলা']} rows={GLOSSARY} /></Card>
    </Page>
  )
}

export function Cases() {
  const { s, u, c, apps, evidence, issues, picker } = useCase('VL-001')
  const { cases } = useVisibleCases()
  const [msg, setMsg] = useState('')
  if (!c) return <Page title="Cases">{picker}</Page>
  const intakeTasks = s.db.tasks.filter((t) => t.case_id === c.id && t.type.startsWith('intake_'))
  const timeline = [
    ...s.db.events.filter((e) => e.case_id === c.id).map((e) => [e.created_at, e.action.replaceAll('_', ' '), e.actor]),
    ...s.db.audit_events.filter((e) => e.record_id === c.id).map((e) => [e.timestamp.replace('T', ' ').slice(0, 19), e.action, e.actor]),
    [c.created_at, 'Matter opened', 'system'],
  ].sort((a, b) => b[0].localeCompare(a[0]))
  const start = () => {
    const ok = act({ action: 'intake.start', record: c.id, caseId: c.id, label: 'Started intake' }, (db) => {
      const k = db.cases.find((x) => x.id === c.id)!
      if (k.stage !== 'new') return
      Object.assign(k, { stage: 'intake', consent: true, updated_at: now() })
      for (const [type, title] of [['intake_consent', 'Record consent and engagement'], ['intake_details', 'Complete applicant intake'], ['intake_representative', 'Sign IMM 5476 representative appointment']])
        db.tasks.push({ id: newId('TK'), case_id: c.id, type, title, assignee: k.coordinator_id, due_at: addDays(todayIn('Asia/Dhaka'), 7), timezone: 'Asia/Dhaka', confirmed: false, status: 'open', supersedes: null, created_at: now(), updated_at: now(), source: 'user' })
    })
    setMsg(ok ? '' : 'Your role cannot start intake.')
  }
  return (
    <Page title="Cases" intro="F1. Open a matter, record consent and generate applicant tasks.">
      {picker}
      <Card title={`${c.id} — ${c.title}`}>
        <p className="mb-2"><Badge tone="info">{STAGE[c.stage]}</Badge> Coordinator: {s.db.users.find((x) => x.id === c.coordinator_id)?.alias}</p>
        <p className="mb-2 text-sm">Route: {c.route} · Applicants: {apps.length} · Evidence: {evidence.length}</p>
        {c.stage === 'new' && <Button onClick={start}>Start intake</Button>}
        {msg && <p role="alert" className="text-red-700">{msg}</p>}
        <Link className="ml-2 text-sm text-teal-800 underline" to={`/app/cases/${c.id}`}>Open case file</Link>
      </Card>
      {intakeTasks.length > 0 && <Card title={`${intakeTasks.length} intake tasks`}><List items={intakeTasks.map((t) => `${t.title} — due ${t.due_at}`)} /></Card>}
      <Card title="Timeline"><Table head={['When', 'Event', 'Actor']} rows={timeline} /></Card>
      {issues.length > 0 && <Card title="Open issues"><List items={issues.map((i) => i.text)} /></Card>}
      <Card title={`All assigned cases (${cases.length})`}><Table head={['Case', 'Name', 'Stage']} rows={cases.map((x) => [<Link className="underline" to={`/app/cases/${x.id}`}>{x.id}</Link>, x.title, STAGE[x.stage]])} /></Card>
      <p className="text-sm text-slate-500">Signed in as {u.alias} (simulated role).</p>
    </Page>
  )
}

export function CaseDetail() {
  const { id } = useParams()
  const s = useStore(), u = currentUser(s)
  const c = s.db.cases.find((x) => x.id === id)
  const [msg, setMsg] = useState('')
  if (!c || !ownsCase(u, c)) return <Page title="Case file"><Card><p role="alert">Access denied or case not found. You can only open cases assigned to your role.</p></Card></Page>
  const apps = s.db.applicants.filter((a) => a.case_id === c.id)
  const evidence = s.db.evidence.filter((e) => e.case_id === c.id)
  const tasks = s.db.tasks.filter((t) => t.case_id === c.id)
  const issues = caseIssues(c, apps, evidence, tasks)
  const r = readiness(evidence, issues.filter((i) => i.critical).map((i) => i.code))
  const gate = (action: 'packet.approve' | 'case.close', label: string, stage: string) => {
    if (action === 'packet.approve' && !r.ready) return setMsg('Blocked: unresolved critical flags or unverified evidence.')
    const ok = act({ action, record: c.id, caseId: c.id, label }, (db) => { db.cases.find((x) => x.id === c.id)!.stage = stage })
    setMsg(ok ? `${label} recorded.` : 'Only an authorized representative can do this.')
  }
  return (
    <Page title={`${c.id} — ${c.title}`} intro={`${STAGE[c.stage]} · ${c.route}`}>
      <Card title="Readiness"><p>{r.label} ({r.verified} of {r.total} verified) <Badge tone={r.ready ? 'good' : 'bad'}>{r.ready ? 'Ready for representative review' : 'Submission readiness blocked'}</Badge></p>
        <div className="mt-3 flex gap-2"><Button onClick={() => gate('packet.approve', 'Approved review packet', 'review')}>Approve review packet</Button><Button variant="ghost" onClick={() => gate('case.close', 'Closed case', 'closed')}>Close case</Button></div>{msg && <p role="status" className="mt-2 text-sm">{msg}</p>}</Card>
      <Card title="Unresolved issues">{issues.length ? <List items={issues.map((i) => <>{i.critical && <Badge tone="bad">Critical</Badge>} {i.text}</>)} /> : <p>None found.</p>}</Card>
      <Card title="Applicants"><Table head={['Alias', 'Relationship', 'Date of birth', 'Biometrics', 'Travel']} rows={apps.map((a) => [a.alias, a.relationship, a.dob, a.biometric_status, a.intake.travel_start ? `${a.intake.travel_start}, ${a.intake.travel_days} days` : 'Not recorded'])} /></Card>
      <Card title="Links"><div className="flex flex-wrap gap-3 text-sm underline">{['deadlines', 'evidence', 'fees', 'interview', 'messages', 'forms'].map((p) => <Link key={p} to={`/app/${p}?case=${c.id}`}>{p}</Link>)}</div></Card>
    </Page>
  )
}

export function Deadlines() {
  const { s, c, tasks, picker } = useCase('VL-002')
  const { cases } = useVisibleCases()

  const [msg, setMsg] = useState('')
  const [revised, setRevised] = useState('')
  if (!c) return <Page title="Deadlines">{picker}</Page>
  const active = tasks.filter((t) => t.status === 'open' && !t.type.startsWith('intake_'))
  const t = active.find((x) => x.type === 'biometrics_bil') ?? active[0]
  const today = t ? todayIn(t.timezone) : ''
  const confirm = () => {
    const ok = act({ action: 'deadline.confirm', record: t!.id, caseId: c.id, label: 'Confirmed notice deadline' }, (db) => { Object.assign(db.tasks.find((x) => x.id === t!.id)!, { confirmed: true, updated_at: now() }) })
    setMsg(ok ? '' : 'Only an authorized representative can confirm deadlines.')
  }
  const supersede = () => {
    if (!isDate(revised)) return setMsg('Enter a valid date (YYYY-MM-DD). Nothing was changed.')
    const ok = act({ action: 'deadline.confirm', record: t!.id, caseId: c.id, label: 'Recorded revised notice' }, (db) => {
      db.tasks.find((x) => x.id === t!.id)!.status = 'superseded'
      db.tasks.push({ ...t!, id: newId('TK'), title: `Revised: ${t!.title}`, due_at: revised, confirmed: false, supersedes: t!.id, status: 'open', created_at: now(), updated_at: now(), source: 'user' })
    })
    setMsg(ok ? 'Revised notice recorded. The original is preserved; confirm the new date.' : 'Only an authorized representative can change deadlines.')
  }
  const ids = new Set(cases.map((x) => x.id))
  const all = s.db.tasks.filter((x) => ids.has(x.case_id) && x.status === 'open' && x.due_at).sort((a, b) => a.due_at!.localeCompare(b.due_at!)).slice(0, 25)
  return (
    <Page title="Deadlines" intro="F2. Days remaining use the calendar date in the notice's timezone. Extensions are never assumed.">
      {picker}
      {t ? <Card title={`${c.id} — ${c.title}: ${t.title}`}>
        {!t.due_at && <p className="mb-2 rounded bg-amber-50 p-2 text-sm">{t.received_at ? `Unconfirmed estimate: ${estimateBil(t.received_at)} (receipt date + 30 calendar days).` : 'No date recorded.'} Record the date from the notice.</p>}
        {t.due_at && !t.confirmed && <p className="mb-2 text-sm">Notice date {t.due_at} ({t.timezone}) is not yet confirmed.</p>}
        {t.due_at && !t.confirmed && <Button onClick={confirm}>Confirm notice</Button>}
        {t.due_at && t.confirmed && <div className="space-y-2">
          <p className="text-2xl font-bold">{daysRemaining(t.due_at, today) < 0 ? `${-daysRemaining(t.due_at, today)} days overdue` : `${daysRemaining(t.due_at, today)} days remaining`}</p>
          <p><Badge tone={daysRemaining(t.due_at, today) <= 7 ? 'bad' : 'warn'}>{priority(daysRemaining(t.due_at, today))}</Badge> Due date: <strong>{t.due_at}</strong> ({t.timezone})</p>
          <Table head={['Reminder', 'Date', 'Status']} rows={reminders(t.due_at, today).map((r) => [`${r.daysBefore} days before`, r.date, r.state])} />
        </div>}
        <div className="mt-3 flex flex-wrap items-end gap-2"><label className="text-sm">Revised notice date<input className={inputCls} type="date" value={revised} onChange={(e) => setRevised(e.target.value)} /></label><Button variant="ghost" onClick={supersede}>Record revised notice</Button></div>
        {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
      </Card> : <Card><p>No open notices on this case.</p></Card>}
      <Card title="Next 25 open notices"><Table head={['Case', 'Task', 'Due', 'Status']} rows={all.map((x) => [x.case_id, x.title, x.due_at, <Badge tone={x.due_at! < todayIn(x.timezone) ? 'bad' : 'info'}>{priority(daysRemaining(x.due_at!, todayIn(x.timezone)))}{x.confirmed ? '' : ' · unconfirmed'}</Badge>])} /></Card>
    </Page>
  )
}

export function EvidencePage() {
  const { s, c, apps, evidence, issues, picker } = useCase('VL-003')
  const [checked, setChecked] = useState('')
  const [preview, setPreview] = useState('')
  const [msg, setMsg] = useState('')
  if (!c) return <Page title="Evidence">{picker}</Page>
  const r = readiness(evidence, issues.filter((i) => i.critical).map((i) => i.code))
  const check = () => { if (act({ action: 'evidence.check', record: c.id, caseId: c.id, label: 'Checked evidence' })) setChecked(c.id); else setMsg('Your role cannot check evidence.') }
  const verify = (id: string) => { const ok = act({ action: 'evidence.verify', record: id, caseId: c.id, label: 'Verified evidence' }, (db) => { Object.assign(db.evidence.find((e) => e.id === id)!, { status: 'verified', updated_at: now() }) }); setMsg(ok ? '' : 'Your role cannot verify evidence.') }
  const p = evidence.find((e) => e.id === preview)
  const name = (id: string) => apps.find((a) => a.id === id)?.alias
  return (
    <Page title="Evidence" intro="F3. Humans verify source documents. Readiness counts only verified required items.">
      {picker}
      <Card title={`${c.id} — ${c.title}`}>
        <Button onClick={check}>Check evidence</Button>
        {checked === c.id && <div className="mt-3 space-y-2">
          <p className="text-2xl font-bold">{r.verified} of {r.total} verified</p>
          <p className="text-xl">{r.label}</p>
          <List items={missingItems(evidence).map((e) => <a className="text-red-800 underline" href={`#${e.id}`} onClick={() => setPreview(e.id)}>{e.label} missing</a>)} />
          {duplicates(evidence).map(([a, b]) => <p key={b} className="text-sm">Duplicate files: {a} and {b}.</p>)}
          {issues.filter((i) => i.critical).map((i) => <p key={i.text} className="text-sm text-red-800">{i.text}</p>)}
          <p><Badge tone={r.ready ? 'good' : 'bad'}>{r.ready ? 'Ready for representative review' : 'Submission readiness blocked'}</Badge></p>
        </div>}
        {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
      </Card>
      {p && <Card title={`Source preview: ${p.id}`}><div className="rounded border border-dashed border-slate-400 bg-slate-50 p-4 text-sm"><p className="font-semibold">SYNTHETIC DEMO DATA</p><p>{p.status === 'missing' ? `No file received for ${p.label}.` : p.source_fields.preview}</p><p className="text-slate-500">Language: {p.language} · Version {p.version} · Hash {p.hash || 'none'}</p></div></Card>}
      <Card title={`Evidence records (${evidence.length} of ${s.db.evidence.length})`}>
        <Table head={['Document', 'Applicant', 'Status', 'Source', 'Verify']} rows={evidence.map((e) => [<span id={e.id}>{e.label}</span>, name(e.applicant_id), <Badge tone={e.status === 'verified' ? 'good' : e.status === 'missing' ? 'bad' : 'warn'}>{e.status}</Badge>, <button className="underline" onClick={() => setPreview(e.id)}>{e.id} preview</button>, e.status === 'received' ? <Button variant="ghost" onClick={() => verify(e.id)}>Verify</Button> : ''])} />
      </Card>
      <p className="text-sm">Document types: {Object.values(DOC).map((d) => d[0]).join(', ')}.</p>
    </Page>
  )
}

export function Fees() {
  const { c, apps, picker } = useCase('VL-004')
  const [result, setResult] = useState<ReturnType<typeof fees> & { unresolved: string[]; for: string }>()
  if (!c) return <Page title="Fees">{picker}</Page>
  const chargeable = (list: typeof apps) => list.filter((a) => a.biometric_status === 'required' || a.biometric_status === 'unconfirmed').length
  const groups: FeeGroup[] = c.applying_together && c.family_eligible && apps.length > 1
    ? [{ applicants: apps.length, chargeable: chargeable(apps), eligibleFamily: true }]
    : [{ applicants: apps.length, chargeable: chargeable(apps), eligibleFamily: false }]
  const calc = () => {
    const f = fees(groups)
    const unresolved = apps.filter((a) => a.biometric_status === 'unconfirmed').map((a) => `${a.alias}: exemption or prior biometrics unconfirmed, counted as chargeable.`)
    if (!c.family_eligible && apps.length > 1) unresolved.push('Family eligibility not met: caps not applied.')
    if (!c.applying_together) unresolved.push('Applying separately: caps not applied.')
    if (act({ action: 'fees.calculate', record: c.id, caseId: c.id, label: 'Calculated fees' }, (db) => { db.cases.find((x) => x.id === c.id)!.fee_snapshot = { ...f, rate: RATE.bdtPerCad, at: now() } })) setResult({ ...f, unresolved, for: c.id })
  }
  return (
    <Page title="Fees" intro="F4. Government fees only. Service and VAC charges are excluded.">
      {picker}
      <Card title={`${c.id} — ${c.title}`}>
        <p className="mb-2 text-sm">{apps.length} applicants · {chargeable(apps)} chargeable biometrics · {c.applying_together ? 'applying together' : 'applying separately'} · {c.family_eligible ? 'eligible family' : 'family cap not applicable'}</p>
        <Button onClick={calc}>Calculate fees</Button>
        {result?.for === c.id && <div className="mt-3 space-y-1">
          <p>Processing CAD {result.processing}</p><p>Biometrics CAD {result.biometrics}</p><p className="text-2xl font-bold">Total CAD {result.total}</p>
          <p className="text-xl">Estimated BDT {result.bdt.toLocaleString('en-US')}</p>
          <p className="text-sm text-slate-600">Rate: {RATE.bdtPerCad} BDT/CAD ({RATE.dated}).</p>
          <List items={result.lines} />{result.unresolved.map((u) => <p key={u} className="text-sm text-amber-800">{u}</p>)}
        </div>}
      </Card>
    </Page>
  )
}
