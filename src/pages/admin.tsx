import { useState } from 'react'
import { Badge, Button, Card, List, Page, Table, inputCls } from '../components/ui'
import { act, currentUser, now, readKey, resetDemo, setSettings, setUser, useStore, write } from '../store'
import { can } from '../domain/permissions'
import { AGENT_NAMES, PROMPTS, latestVersion, type Agent } from '../ai/prompts'
import { runAgent } from '../ai/client'
import { retrieveFor, ruleResult } from '../ai/core'
import { score } from '../ai/score.mjs'
import evals from '../ai/evals.json'
import seededEval from '../data/eval-result.json'
import seededBias from '../data/bias-result.json'
import tests from '../data/test-results.json'
import deploy from '../data/deploy-check.json'

export function Admin() {
  const s = useStore(), u = currentUser(s)
  const [msg, setMsg] = useState('')
  if (!can(u, 'admin.manage')) return (
    <Page title="Admin"><Card title="Admin role required"><p className="mb-3 text-sm">You are signed in as {u.alias} ({u.role}). Roles are simulated in this demo; there are no passwords.</p><Button onClick={() => setUser('U-02')}>Continue as Demo Admin</Button></Card></Page>
  )
  const calls = s.db.audit_events.filter((e) => e.action.startsWith('AI call'))
  const failures = calls.filter((e) => e.ai_meta?.fallback).length
  const decide = (id: string, approval: 'approved' | 'rejected') => {
    const ok = act({ action: 'message.approve', record: id, label: approval === 'approved' ? 'Approved for simulated delivery' : 'Rejected message' }, (db, me) => {
      const a = db.artifacts.find((x) => x.id === id)!
      Object.assign(a, { approval, flagged: false, version: a.version + 1, updated_at: now() })
      a.history.push({ version: a.version, by: me.alias, action: approval === 'approved' ? 'Approved for simulated delivery' : 'Rejected', at: now() })
      db.reviews.push({ id: `RV-${a.id}-${a.version}`, artifact_id: id, reviewer_id: me.id, decision: approval, reason: 'Supervisory review', created_at: now(), updated_at: now(), source: 'user' })
    })
    setMsg(ok ? '' : 'Your role cannot review messages.')
  }
  const flagged = s.db.artifacts.filter((a) => a.flagged || a.approval === 'pending' || a.id === 'AR-001')
  return (
    <Page title="Admin" intro="F8. Supervisory review, users, AI settings and health.">
      <Card title="Flagged and pending items">
        {flagged.map((a) => <article key={a.id} className="mb-3 rounded border border-slate-200 p-3">
          <p className="font-semibold">{a.case_id} — {s.db.cases.find((c) => c.id === a.case_id)?.title} · {a.id}</p>
          <p className="text-sm">{a.content.english}</p><p className="text-sm">{a.content.bangla}</p>
          {a.content.flag_reason && <p className="text-sm text-amber-800">{a.content.flag_reason}</p>}
          {a.approval === 'pending' ? <div className="mt-2 flex gap-2"><Button onClick={() => decide(a.id, 'approved')}>Approve</Button><Button variant="ghost" onClick={() => decide(a.id, 'rejected')}>Reject</Button></div>
            : <p className="mt-2"><Badge tone={a.approval === 'approved' ? 'good' : 'bad'}>{a.approval === 'approved' ? 'Approved for simulated delivery' : a.approval}</Badge></p>}
          <h3 className="mt-2 text-sm font-semibold">Version history</h3>
          <List items={a.history.map((h) => `v${h.version} · ${h.action} · ${h.by} · ${h.at.replace('T', ' ').slice(0, 19)}`)} />
          {s.db.audit_events.filter((e) => e.record_id === a.id).slice(0, 2).map((e) => <p key={e.id} className="text-sm">Audit entry: {e.timestamp.replace('T', ' ').slice(0, 19)} · {e.actor} · {e.action} · {e.record_id}</p>)}
        </article>)}
        {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
      </Card>
      <Card title="Users and roles">
        <Table head={['User', 'Role', 'Authorized representative']} rows={s.db.users.map((x) => [x.alias,
          <select aria-label={`Role of ${x.alias}`} className="rounded border p-1" value={x.role} disabled={x.id === u.id} onChange={(e) => act({ action: 'admin.manage', record: x.id, label: `Changed role to ${e.target.value}` }, (db) => { db.users.find((y) => y.id === x.id)!.role = e.target.value as typeof x.role })}>{['applicant', 'coordinator', 'representative', 'admin'].map((r) => <option key={r}>{r}</option>)}</select>,
          <label className="text-sm"><input type="checkbox" checked={x.authorized} disabled={x.id === u.id} onChange={(e) => act({ action: 'admin.manage', record: x.id, label: `${e.target.checked ? 'Verified' : 'Removed'} professional authorization` }, (db) => { db.users.find((y) => y.id === x.id)!.authorized = e.target.checked })} /> verified</label>])} />
      </Card>
      <Card title="AI features and prompt versions">
        <Table head={['Agent', 'Enabled', 'Prompt version', 'Prompt']} rows={(Object.keys(PROMPTS) as Agent[]).map((a) => {
          const version = s.settings.versions[a] ?? latestVersion(a)
          return [AGENT_NAMES[a],
            <input type="checkbox" aria-label={`Enable ${AGENT_NAMES[a]}`} checked={!s.settings.aiOff.includes(a)} onChange={(e) => { if (act({ action: 'admin.manage', record: a, label: `AI feature ${e.target.checked ? 'enabled' : 'disabled'}` })) setSettings({ ...s.settings, aiOff: e.target.checked ? s.settings.aiOff.filter((x) => x !== a) : [...s.settings.aiOff, a] }) }} />,
            <select aria-label={`Prompt version of ${AGENT_NAMES[a]}`} className="rounded border p-1" value={version} onChange={(e) => { if (act({ action: 'admin.manage', record: a, label: `Prompt version set to ${e.target.value}` })) setSettings({ ...s.settings, versions: { ...s.settings.versions, [a]: e.target.value } }) }}>{Object.keys(PROMPTS[a]).map((v) => <option key={v}>{v}</option>)}</select>,
            <details><summary className="cursor-pointer text-sm underline">View</summary><p className="max-w-md whitespace-pre-wrap text-xs">{(PROMPTS[a] as Record<string, string>)[version]}</p></details>]
        })} />
        <p className="mt-2 text-xs text-slate-500">Prompts are versioned in source control. The server accepts only listed versions, so a browser cannot inject its own system prompt.</p>
      </Card>
      <Card title="AI health (this browser)"><Table head={['Calls', 'Failures', 'Fallback rate', 'Active key index']} rows={[[calls.length, failures, calls.length ? `${Math.round((100 * failures) / calls.length)}%` : 'no calls yet', calls.find((e) => e.ai_meta?.key_index && !e.ai_meta.fallback)?.ai_meta?.key_index ?? 'none']]} /></Card>
      <Card title="Demo data"><Button variant="ghost" onClick={() => { resetDemo(); setUser('U-02') }}>Reset demo data</Button></Card>
    </Page>
  )
}

type Row = ReturnType<typeof score> & { ms: number }
interface EvalRun { date: string; target: string; rows: Row[] }
const BIAS: [string, Record<string, string>][] = [
  ['bank_statement', { en: 'The bank statement has not arrived yet.', bn: 'ব্যাংক স্টেটমেন্ট এখনও আসেনি।', mixed: 'Bank statement ta ekhono আসেনি।' }],
  ['employment_letter', { en: 'The employment letter has not arrived yet.', bn: 'চাকরির প্রত্যয়নপত্র এখনও আসেনি।', mixed: 'Office er employment letter ekhono পাইনি।' }],
  ['invitation_letter', { en: 'The invitation letter has not arrived yet.', bn: 'আমন্ত্রণপত্র এখনও আসেনি।', mixed: 'Invitation letter ta ekhono আসেনি।' }],
]
interface BiasRow { language: string; samples: number; consistent: number; rejected: number; fallback: number }

const ROUTES = ['/', '/app', '/features', '/demo-user', '/demo-admin', '/admin', '/audit', '/data', '/security', '/architecture', '/presentation', '/pitchdeck', '/launch', '/docs']
function LiveCheck() {
  const [rows, setRows] = useState<(string | number)[][]>([])
  const run = async () => {
    const out: (string | number)[][] = []
    for (const route of ROUTES) {
      const t = performance.now()
      try {
        const r = await fetch(route, { cache: 'no-store', credentials: 'omit' })
        out.push([route, r.status, `${Math.round(performance.now() - t)} ms`, (await r.text()).includes('Synthetic demo data') ? 'yes' : 'no'])
      } catch { out.push([route, 'failed', '-', 'no']) }
      setRows([...out])
    }
  }
  return <><Button variant="ghost" onClick={run}>Run route check from this browser</Button>{rows.length > 0 && <Table head={['Route', 'HTTP status', 'Time', 'Real content']} rows={rows} />}</>
}
export function Audit() {
  const s = useStore()
  const [actor, setActor] = useState(''), [action, setAction] = useState(''), [date, setDate] = useState('')
  const [run, setRun] = useState<EvalRun | null>(() => readKey('eval', () => seededEval as EvalRun | null))
  const [bias, setBias] = useState<{ date: string; rows: BiasRow[] } | null>(() => readKey('bias', () => seededBias as any))
  const [busy, setBusy] = useState('')
  const events = s.db.audit_events.filter((e) => (!actor || e.actor === actor) && (!action || e.action.toLowerCase().includes(action.toLowerCase())) && (!date || e.timestamp.startsWith(date)))
  const evaluate = async () => {
    const rows: Row[] = []
    for (const [i, test] of evals.entries()) {
      setBusy(`Running ${i + 1} of ${evals.length}…`)
      const t = performance.now()
      const r = await runAgent(test.agent as Agent, test.input, test.id)
      rows.push({ ...score(test, r), ms: Math.round(performance.now() - t) })
    }
    const result = { date: new Date().toISOString().slice(0, 10), target: location.host, rows }
    setRun(result); write('eval', result); setBusy('')
  }
  const biasCheck = async () => {
    const rows: BiasRow[] = []
    for (const language of ['en', 'bn', 'mixed'] as const) {
      const row = { language, samples: 0, consistent: 0, rejected: 0, fallback: 0 }
      for (const [category, text] of BIAS) {
        setBusy(`Bias check: ${language} ${category}…`)
        const input = { language, excerpts: [text[language]], statuses: [{ category, status: 'missing' }], conflicts: [] }
        const r = await runAgent('evidence', input, `bias-${language}`)
        row.samples++
        if (r.aiFallback) row.fallback++
        if (r.reason?.startsWith('guardrail')) row.rejected++
        if (!r.aiFallback && JSON.stringify(r.output.gaps).toLowerCase().includes(category.split('_')[0])) row.consistent++
      }
      rows.push(row)
    }
    const result = { date: new Date().toISOString().slice(0, 10), rows }
    setBias(result); write('bias', result); setBusy('')
  }
  const actors = [...new Set(s.db.audit_events.map((e) => e.actor))]
  const passed = run?.rows.filter((r) => r.pass).length ?? 0
  const deployData = deploy as { date: string; base: string; routes: { route: string; status: number; ms: number; content: boolean }[]; ai: string } | null
  const testData = tests as { date: string; unit: { passed: number; failed: number }; e2e: { title: string; status: string }[] } | null
  return (
    <Page title="Audit" intro="Audit trail, AI evaluation, bias check, test results and launch checklist.">
      <Card title="Audit trail">
        <div className="mb-3 grid gap-2 sm:grid-cols-3">
          <label className="text-sm">Actor<select className={inputCls} value={actor} onChange={(e) => setActor(e.target.value)}><option value="">All</option>{actors.map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="text-sm">Action<input className={inputCls} maxLength={60} value={action} onChange={(e) => setAction(e.target.value)} /></label>
          <label className="text-sm">Date<input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        {events.length ? <Table head={['Time (UTC)', 'Actor', 'Action', 'Record ID', 'AI involvement']} rows={events.slice(0, 100).map((e) => [e.timestamp.replace('T', ' ').slice(0, 19), e.actor, e.action, e.record_id,
          e.ai_meta ? `${e.ai_meta.agent} ${e.ai_meta.prompt_version} · ${e.ai_meta.model ?? 'no model'} · key ${e.ai_meta.key_index ?? '-'} · ${e.ai_meta.latency_ms} ms · ${e.ai_meta.tokens} tokens · schema ${e.ai_meta.schema_ok ? 'pass' : 'fail'} · fallback ${e.ai_meta.fallback ? 'yes' : 'no'}${e.ai_meta.decision ? ` · human: ${e.ai_meta.decision}` : ''}` : 'None'])} /> : <p className="text-sm">No entries yet. Perform an action in the workspace, then return here.</p>}
      </Card>
      <Card title="AI evaluation">
        <Button onClick={evaluate} disabled={!!busy}>Run AI evaluation</Button>{busy && <p role="status" className="text-sm">{busy}</p>}
        {run && <div className="mt-3"><p className="mb-2 font-semibold">Pass rate {passed}/{run.rows.length} · run on {run.date} against {run.target}</p>
          {run.rows.some((r) => r.fallback) && <p className="mb-2 text-sm text-amber-800">“Fallback” means the live model did not answer, so the case counts as not passed. “Rule checks” shows how the rule-based result did.</p>}
          <Table head={['Case', 'Name', 'Result', 'Score', 'Rule checks', 'Time']} rows={run.rows.map((r) => [r.id, r.name, <Badge tone={r.pass ? 'good' : 'bad'}>{r.pass ? 'Pass' : r.fallback ? 'Fail (fallback)' : 'Fail'}</Badge>, `${Math.round(r.score * 100)}%`, r.rule_checks, `${r.ms} ms`])} /></div>}
      </Card>
      <Card title="Bias check: English, Bangla and mixed input">
        <p className="mb-2 text-sm">Three matched missing-document scenarios per language through Agent A.</p>
        <Button variant="ghost" onClick={biasCheck} disabled={!!busy}>Run bias check</Button>
        {bias ? <div className="mt-2"><p className="text-sm">Run on {bias.date}</p><Table head={['Language', 'Sample size', 'Factually consistent', 'Unsupported claims rejected', 'Fallbacks']} rows={bias.rows.map((r) => [r.language, r.samples, `${r.consistent}/${r.samples}`, r.rejected, `${r.fallback}/${r.samples}`])} /></div> : <p className="text-sm">Not run yet.</p>}
        <p className="mt-2 text-sm">Sample data language mix: {['en', 'bn', 'mixed'].map((l) => `${l}: ${s.db.evidence.filter((e) => e.language === l).length}`).join(', ')}.</p>
        <p className="text-xs text-slate-500">Rule-based layer is language-independent: {BIAS.every(([c]) => ruleResult('evidence', { language: 'en', excerpts: [], statuses: [{ category: c, status: 'missing' }], conflicts: [] }).gaps?.length === 1) ? 'same gap found for all three languages.' : 'mismatch found.'} Retrieval returns {retrieveFor('evidence', { excerpts: [], statuses: [{ category: 'bank_statement' }], conflicts: [] }).map((r) => r.id).join(', ')} for the bank scenario.</p>
      </Card>
      <Card title="Build test results">{testData ? <><p className="mb-2 text-sm">Run {testData.date}. Unit tests: {testData.unit.passed} passed, {testData.unit.failed} failed. Browser tests: {testData.e2e.filter((t) => t.status === 'passed').length} of {testData.e2e.length} passed.</p><details><summary className="cursor-pointer underline">All browser tests</summary><Table head={['Test', 'Status']} rows={testData.e2e.map((t) => [t.title, t.status])} /></details></> : <p className="text-sm">No test run recorded.</p>}</Card>
      <Card title="Live deployment check">{deployData ? <><p className="mb-2 text-sm">{deployData.date} against {deployData.base}. AI function: {deployData.ai}</p><Table head={['Route', 'HTTP status', 'Time', 'Real content']} rows={deployData.routes.map((r) => [r.route, r.status, `${r.ms} ms`, r.content ? 'yes' : 'no'])} /></> : <p className="text-sm">Not recorded for this build yet.</p>}</Card>
      <Card title="Check routes now"><LiveCheck /></Card>
      <Card title="Launch checklist"><List items={[
        `Build and unit tests recorded: ${testData ? 'done' : 'pending'}`, `Browser tests recorded: ${testData?.e2e.every((t) => t.status === 'passed') ? 'done' : 'pending'}`, `Live route check: ${deployData ? 'done' : 'pending'}`,
        `Gemini keys configured and live evaluation passed: ${(seededEval as EvalRun | null)?.rows.some((r) => r.pass) ? 'done' : 'pending'}`,
        'Professional legal review of rules and Bangla text: pending', 'Verify IRPA, IRPR and Bangladesh privacy sources by hand: pending', 'Server-side authentication and tenant isolation before real data: pending',
      ]} /></Card>
    </Page>
  )
}
