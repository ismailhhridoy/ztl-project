import { useState } from 'react'
import { Badge, Button, Card, List, Page, SuggestionCard, Table, inputCls } from '../components/ui'
import { act, currentUser, newId, now, readKey, resetDemo, useStore, write } from '../store'
import { runAgent, type AiResult } from '../ai/client'
import { DOC } from '../ai/core'
import { mapForm } from '../domain/forms'
import { redact } from '../domain/guardrail'
import { useCase } from './app'

const names = (apps: { alias: string }[]) => apps.flatMap((a) => [a.alias, ...a.alias.split(' ').filter((p) => p !== 'Demo' && p.length > 2)])

export function Interview() {
  const { c, apps, evidence, picker } = useCase('VL-005')
  const [res, setRes] = useState<AiResult & { for: string }>()
  const [fb, setFb] = useState<AiResult & { for: string }>()
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState(() => readKey('draft:interview', () => ''))
  const [edited, setEdited] = useState('')
  if (!c) return <Page title="Interview">{picker}</Page>
  const a = apps[0]
  const durations = [a.intake.travel_days, ...(a.intake.invitation_days ? [a.intake.invitation_days] : [])]
  const gaps = [...new Set(evidence.filter((e) => e.status === 'missing' && e.category in DOC).map((e) => e.category))].slice(0, 10)
  const run = async (mode: 'questions' | 'feedback') => {
    if (!act({ action: 'interview.practice', record: c.id, caseId: c.id, label: mode === 'questions' ? 'Started interview practice' : 'Requested answer feedback' })) return
    setBusy(true)
    const r = { ...(await runAgent('interview', { mode, purpose: 'family visit', durations, gaps, response: redact(answer, names(apps)).slice(0, 1000) }, c.id)), for: c.id }
    if (mode === 'questions') { setRes(r); setFb(undefined); setEdited(r.output?.questions.join('\n') ?? '') } else setFb(r)
    setBusy(false)
  }
  const mismatch = durations.length > 1 && durations[0] !== durations[1]
  return (
    <Page title="Interview" intro="F5. Truthful practice only. No scripted answers and no success scores.">
      {picker}
      <Card title={`${c.id} — ${c.title}`}>
        <p className="mb-2 text-sm">Intake: {durations[0]} days{durations[1] !== undefined && ` · Invitation letter: ${durations[1]} days`}</p>
        <Button onClick={() => run('questions')} disabled={busy}>{busy ? 'Working…' : 'Start practice'}</Button>
      </Card>
      {res?.for === c.id && <>
        {mismatch && <Card><p className="font-semibold text-red-800">Travel duration mismatch: {durations[0]} vs {durations[1]} days</p></Card>}
        <SuggestionCard result={res} record={c.id} onAccept={() => act({ action: 'ai.accept', record: c.id, caseId: c.id, label: 'Saved practice questions' }, (db) => { db.artifacts.push({ id: newId('AR'), case_id: c.id, type: 'interview', content: { questions: edited }, version: 1, citations: res.citations, approval: 'draft', flagged: false, history: [{ version: 1, by: currentUser().alias, action: 'accepted', at: now() }], created_at: now(), updated_at: now(), source: 'user' }) })}>
          {(editing) => editing ? <textarea aria-label="Edit questions" className={inputCls} rows={8} value={edited} onChange={(e) => setEdited(e.target.value)} /> : <><h3 className="font-semibold">{edited.split('\n').filter(Boolean).length} practice questions</h3><ol className="list-decimal space-y-1 pl-5">{edited.split('\n').filter(Boolean).map((q) => <li key={q}>{q}</li>)}</ol></>}
        </SuggestionCard>
        <Card title="Your answer"><textarea aria-label="Your answer" className={inputCls} rows={4} maxLength={1000} value={answer} onChange={(e) => { setAnswer(e.target.value); write('draft:interview', e.target.value) }} placeholder="Answer in English or Bangla, truthfully." />
          <div className="mt-2"><Button onClick={() => run('feedback')} disabled={busy || !answer.trim()}>Get feedback</Button></div></Card>
      </>}
      {fb?.for === c.id && <SuggestionCard result={fb} record={c.id}>{() => <><List items={fb.output.feedback} /><p className="mt-2 text-sm">Linked evidence: {evidence.filter((e) => ['invitation_letter', 'travel_plan', 'bank_statement'].includes(e.category)).map((e) => `${e.label} (${e.id}, ${e.status})`).join('; ') || 'none recorded'}</p></>}</SuggestionCard>}
    </Page>
  )
}

export function Messages() {
  const { s, c, evidence, tasks, picker } = useCase('VL-006')
  const [res, setRes] = useState<AiResult & { for: string }>()
  const [text, setText] = useState({ english: '', bangla: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  if (!c) return <Page title="Messages">{picker}</Page>
  const missing = [...new Set(evidence.filter((e) => e.status === 'missing' && e.category in DOC).map((e) => e.category))].slice(0, 8)
  const draft = async () => {
    if (!missing.length) return setMsg('No missing documents on this case.')
    if (!act({ action: 'message.draft', record: c.id, caseId: c.id, label: 'Drafted bilingual request' })) return setMsg('Your role cannot draft messages.')
    setBusy(true); setMsg('')
    const deadlines = tasks.filter((t) => t.status === 'open' && t.confirmed && t.type === 'collect_evidence' && t.due_at).map((t) => t.due_at!).slice(0, 1)
    const r = await runAgent('message', { missing, deadlines, tone: 'polite' }, c.id)
    setRes({ ...r, for: c.id }); if (r.output) setText({ english: r.output.english, bangla: r.output.bangla }); setBusy(false)
  }
  const save = () => act({ action: 'message.draft', record: c.id, caseId: c.id, label: 'Saved message for approval' }, (db) => {
    db.artifacts.unshift({ id: newId('AR'), case_id: c.id, type: 'message', content: { ...text }, version: 1, citations: res!.citations, approval: 'pending', flagged: false, history: [{ version: 1, by: currentUser().alias, action: 'created', at: now() }], created_at: now(), updated_at: now(), source: 'user' })
  })
  const list = s.db.artifacts.filter((a) => a.case_id === c.id && a.type === 'message')
  return (
    <Page title="Messages" intro="F6. English and Bangla drafts. Nothing is sent: delivery is simulated and needs approval.">
      {picker}
      <Card title={`${c.id} — ${c.title}`}><p className="mb-2 text-sm">Missing: {missing.map((m) => DOC[m][0]).join(', ') || 'nothing'}</p><Button onClick={draft} disabled={busy}>{busy ? 'Working…' : 'Draft bilingual request'}</Button>{msg && <p role="status" className="mt-2 text-sm">{msg}</p>}</Card>
      {res?.for === c.id && <>
        <p><Badge tone="warn">Awaiting approval</Badge> <span className="text-sm">No external delivery.</span></p>
        <SuggestionCard result={res} record={c.id} onAccept={save}>{() => <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">English<textarea className={inputCls} rows={6} maxLength={900} value={text.english} onChange={(e) => setText({ ...text, english: e.target.value })} /></label>
          <label className="text-sm">বাংলা<textarea className={inputCls} rows={6} maxLength={900} value={text.bangla} onChange={(e) => setText({ ...text, bangla: e.target.value })} /></label></div>}</SuggestionCard>
      </>}
      {list.length > 0 && <Card title="Saved messages"><Table head={['ID', 'English', 'Status']} rows={list.map((a) => [a.id, a.content.english, a.approval === 'pending' ? 'Awaiting approval' : a.approval === 'approved' ? 'Approved for simulated delivery' : a.approval])} /></Card>}
    </Page>
  )
}

export function Forms() {
  const { c, apps, evidence, picker } = useCase('VL-007')
  const [done, setDone] = useState('')
  if (!c) return <Page title="Forms">{picker}</Page>
  const form = mapForm(evidence.filter((e) => e.applicant_id === apps[0].id))
  const generate = () => {
    if (act({ action: 'form.generate', record: c.id, caseId: c.id, label: 'Generated IMM 5257 draft' }, (db) => { db.artifacts.push({ id: newId('AR'), case_id: c.id, type: 'form_worksheet', content: Object.fromEntries(form.rows.map((r) => [r.key, r.value])), version: 1, citations: ['K04'], approval: 'draft', flagged: false, history: [{ version: 1, by: currentUser().alias, action: 'generated', at: now() }], created_at: now(), updated_at: now(), source: 'user' }) })) setDone(c.id)
  }
  const download = async () => {
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF()
    const mark = () => { pdf.setTextColor(220, 150, 150); pdf.setFontSize(26); pdf.text('DRAFT — NOT FOR SUBMISSION'.replace('—', '-'), 35, 200, { angle: 45 }); pdf.setTextColor(0) }
    mark(); pdf.setFontSize(14); pdf.text(`IMM 5257 draft worksheet - ${c.id} ${apps[0].alias}`, 15, 18); pdf.setFontSize(10)
    pdf.text('DRAFT - NOT FOR SUBMISSION. Not an official IRCC form. Synthetic demo data.', 15, 26)
    form.rows.forEach((r, i) => pdf.text(`${r.label}: ${r.value || '[MISSING]'}${r.source ? `   (source ${r.source})` : ''}`, 15, 40 + i * 9))
    pdf.text('Official forms: https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=425', 15, 176)
    pdf.save(`${c.id}-IMM5257-draft.pdf`)
    act({ action: 'form.generate', record: c.id, caseId: c.id, label: 'Downloaded draft worksheet' })
  }
  return (
    <Page title="Forms" intro="F7. Worksheet from verified fields only. It never replaces the official validated form.">
      {picker}
      <Card title={`${c.id} — ${c.title}`}>
        <Button onClick={generate}>Generate draft</Button>
        {done === c.id && <div className="mt-3 space-y-2">
          <p className="text-xl font-bold">IMM 5257 draft</p><p>{form.filled} of {form.total} demo fields populated</p>
          {form.missing.length > 0 && <p className="text-red-800">Missing: {form.missing.map((m) => `“${m}”`).join(', ')}</p>}
          <Table head={['Field', 'Value', 'Source']} rows={form.rows.map((r) => [r.label, r.value || <Badge tone="bad">Missing</Badge>, <>{r.source ?? '—'} <a className="underline" href={r.link} target="_blank" rel="noreferrer">IRCC guidance</a></>])} />
          <Button onClick={download}>Download PDF worksheet</Button>
        </div>}
      </Card>
    </Page>
  )
}

export function Settings() {
  const s = useStore(), u = currentUser(s)
  const [memory, setMemory] = useState(() => readKey<string>(`memory:${u.id}`, () => ''))
  const [msg, setMsg] = useState('')
  const exportData = () => {
    const data = Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('app:')).map((k) => [k, JSON.parse(localStorage.getItem(k)!)]))
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'visaledger-demo-data.json'; a.click(); URL.revokeObjectURL(a.href)
  }
  return (
    <Page title="Settings" intro="Your demo data lives only in this browser.">
      <Card title={`Assistant memory for ${u.alias}`}>
        <pre className="whitespace-pre-wrap text-sm">{memory || 'No memory stored yet.'}</pre>
        <p className="mt-2 text-xs text-slate-500">At most 300 words. Per user. Not sent to the model.</p>
        <Button variant="ghost" onClick={() => { localStorage.removeItem(`app:memory:${u.id}`); setMemory(''); setMsg('Memory deleted.') }}>Delete memory</Button>
      </Card>
      <Card title="Privacy"><div className="flex flex-wrap gap-2"><Button onClick={exportData}>Export data (JSON)</Button><Button variant="ghost" onClick={() => { resetDemo(); setMemory(''); setMsg('Your data was deleted. The demo seed is restored.') }}>Delete my data</Button></div>{msg && <p role="status" className="mt-2 text-sm">{msg}</p>}</Card>
    </Page>
  )
}
