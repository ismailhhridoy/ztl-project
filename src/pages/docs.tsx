import { useEffect, useRef, useState } from 'react'
import { Card, List, Page, Table } from '../components/ui'
import seed from '../data/seed.json'
import { KB } from '../domain/retrieval'
import { RULES } from '../domain/rules'
import { ROLE_TABLE } from '../domain/permissions'

const REPO = 'https://github.com/ismailhhridoy/ztl-project'
const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="underline break-all" href={href} target="_blank" rel="noreferrer">{children}</a>

const TABLES: [string, string][] = [
  ['users', 'id, alias, role, language, authorized'], ['cases', 'id, owner_id, coordinator_id, applicant_ids[], stage, consent, route, flags[], fee_snapshot, applying_together, family_eligible'], ['applicants', 'id, case_id, alias, dob, relationship, intake, biometric_status'], ['evidence', 'id, applicant_id, case_id, category, language, hash, version, status, required, source_fields'], ['tasks', 'id, case_id, type, assignee, due_at, timezone, confirmed, status, supersedes'], ['artifacts', 'id, case_id, type, content, version, citations[], approval, history[]'], ['reviews', 'id, artifact_id, reviewer_id, decision, reason'], ['events', 'id, case_id, action, actor (90 days of workflow history)'], ['audit_events', 'id, actor, action, record_id, ai_meta, timestamp'],
]
const DICT: [string, string][] = [['alias', 'Obvious synthetic name, never a real person'], ['stage', 'new, intake, evidence, forms, review, submitted, approved, refused, closed'], ['status (evidence)', 'verified, received, missing, waived'], ['hash', 'File fingerprint used to detect duplicates'], ['supersedes', 'Earlier notice replaced by this one; the original is kept'], ['approval', 'draft, pending, approved, rejected'], ['source', '"seed" or "user"'], ['created_at / updated_at', 'Dates; every table has them']]

export function DataPage() {
  const s = seed as unknown as Record<string, any[]>
  return (
    <Page title="Data" intro="Synthetic demo data. No real person, passport or biometric information is stored.">
      <Card title="Data model"><Table head={['Table', 'Fields', 'Seed records']} rows={TABLES.map(([t, f]) => [t, f, s[t]?.length ?? 0])} /><p className="mt-2 text-sm">Every table also has created_at, updated_at and source.</p></Card>
      <Card title="Data dictionary"><Table head={['Field', 'Meaning']} rows={DICT} /></Card>
      <Card title="Sample records"><pre className="overflow-x-auto text-xs">{JSON.stringify({ case: s.cases[3], applicant: s.applicants[0], evidence: s.evidence[0], task: s.tasks[0] }, null, 2)}</pre></Card>
      <Card title="Sources and lineage"><List items={['scripts/gen-seed.mjs generates src/data/seed.json deterministically; day offsets become dates on first visit and stay frozen until reset.', 'Changes are written to localStorage under the "app:" prefix with source "user".', 'Form fields come only from verified evidence and name the source record.', `Knowledge base: ${KB.length} bilingual records in src/data/kb.json.`]} />
        <Table head={['ID', 'Record']} rows={KB.map((k) => [k.id, k.title])} /></Card>
      <Card title="Rules (versioned)"><Table head={['#', 'Rule', 'Version', 'Effective', 'Source', 'Last checked', 'Note']} rows={RULES.map((r) => [r.n, r.name, r.v, r.effective, <Ext href={r.url}>official link</Ext>, r.checked ?? 'Not verified', r.note])} /></Card>
      <Card title="Retention and location"><p className="text-sm">Demo: data stays in your browser until you reset or delete it. The only data sent off the device is the redacted AI input described on the Security page. Production policy (not yet built): encrypted Bangladesh-hosted primary storage and backups, documented processing grounds, classification under the Personal Data Protection Act 2026 (to be verified), purpose-specific retention, reviewed cross-border transfers, external AI disabled for confidential files until approved, audit entries kept 90 days, server-side authentication, tenant isolation and enforceable deletion.</p></Card>
    </Page>
  )
}

export function SecurityPage() {
  return (
    <Page title="Security" intro="Controls in this demo, and what production still needs.">
      <Card title="Roles and permissions"><Table head={['Role', 'Can view', 'Can edit', 'Can approve']} rows={ROLE_TABLE} /><p className="mt-2 text-sm">Demo Admin holds both admin and authorized-representative permissions. Roles are simulated in the browser: this demonstrates the workflow and is not access control for real data.</p></Card>
      <Card title="Controls"><List items={['Every action checks role and case ownership before running; denied attempts are audited.', 'zod validation on AI inputs in the browser and in the function; 4,000 character limit; 20 requests per minute per visitor.', 'React escapes all rendered user text; no raw HTML from users.', 'Content-Security-Policy, X-Content-Type-Options, Referrer-Policy and Permissions-Policy headers.', 'The build fails if a key-like string appears in the output.', 'No third-party trackers or cookies.', 'AI output passes a schema and guardrail check before display and can never write data by itself.']} /></Card>
      <Card title="Threat model"><Table head={['Threat', 'Mitigation', 'Residual risk']} rows={[['Prompt injection in evidence text', 'Text wrapped in <user_input>, fixed server prompts, schema and guardrail, human Accept', 'Model may still produce poor wording'], ['Key exposure', 'Keys only in Netlify environment variables, read in the function; build scan', 'Account compromise'], ['Personal data sent to the model', 'Strict input schema, redaction of names, numbers, IDs', 'Free-text answers may hold details redaction misses'], ['Abuse of the AI endpoint', 'Rate and size limits', 'Limit is per function instance'], ['Direct route access', 'Role and ownership checks on pages and actions', 'Browser storage can be edited by its owner'], ['XSS', 'CSP, React escaping', 'Dependency vulnerabilities']]} /></Card>
      <Card title="Key protection and privacy"><p className="text-sm">GEMINI_API_KEY_1 and GEMINI_API_KEY_2 are never logged, returned or shown; logs record only the key index. Export or delete your data at /app/settings.</p></Card>
      <Card title="Report a vulnerability"><p className="text-sm">Open a private security advisory at <Ext href={`${REPO}/security/advisories/new`}>{REPO}/security</Ext>, or an issue without sensitive details.</p></Card>
    </Page>
  )
}

const DIAGRAMS: [string, string][] = [
  ['System', 'flowchart LR\n  U[Browser: React app] -->|reads| S[(seed.json + kb.json)]\n  U -->|saves| L[(localStorage app:)]\n  U -->|redacted fields| F[Netlify Function ai.ts]\n  F -->|key and model rotation| G[Gemini API]\n  F -->|fallback| R[Rule engine]\n  C[Netlify CDN] --> U'],
  ['Data flow', 'flowchart TD\n  A[Case data] --> B[Domain rules: fees, deadlines, readiness]\n  A --> C[Redact and select fields]\n  C --> D[Retrieve top 3 knowledge records]\n  D --> E[Model]\n  E --> G[Schema and guardrail check]\n  G --> H[Suggestion card]\n  H -->|human Accept| A\n  H --> I[Audit log]\n  B --> I'],
  ['Agent flow', 'sequenceDiagram\n  participant P as Person\n  participant B as Browser\n  participant F as ai.ts\n  participant M as Gemini\n  P->>B: Start\n  B->>F: agent, version, redacted input\n  F->>F: validate, retrieve\n  F->>M: prompt and schema\n  M-->>F: JSON or error\n  F->>F: guardrail, retry once, rotate, fallback\n  F-->>B: output, citations, meta\n  P->>B: Accept, Edit or Reject'],
]
function Mermaid({ code, name }: { code: string; name: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    import('mermaid').then(async ({ default: m }) => {
      m.initialize({ startOnLoad: false, securityLevel: 'strict' })
      const { svg } = await m.render('m-' + name.replace(/\W/g, ''), code)
      if (live && ref.current) ref.current.innerHTML = svg
    }).catch(() => setFailed(true))
    return () => { live = false }
  }, [code, name])
  return <><div ref={ref} role="img" aria-label={`${name} diagram`} className="overflow-x-auto" />{failed && <p className="text-sm">Diagram could not render; source below.</p>}<details><summary className="cursor-pointer text-sm underline">Diagram source</summary><pre className="overflow-x-auto text-xs">{code}</pre></details></>
}
export function ArchitecturePage() {
  return (
    <Page title="Architecture" intro="A static React app plus one server function.">
      {DIAGRAMS.map(([n, c]) => <Card key={n} title={`${n} diagram`}><Mermaid code={c} name={n} /></Card>)}
      <Card title="Why these choices"><Table head={['Choice', 'Reason']} rows={[['Vite, React, TypeScript', 'Fast static build with typed domain rules'], ['Tailwind', 'Small CSS, mobile-first layouts'], ['React Router', 'Real URLs; each route is pre-rendered to HTML'], ['localStorage, no database', 'Isolated sandbox per visitor and no personal data on a server'], ['One Netlify Function', 'Single place that holds keys, validation and limits'], ['Deterministic rules first', 'Fees, dates and readiness must never depend on a model'], ['zod', 'Same validation in browser and server'], ['jsPDF, Mermaid', 'Loaded only when needed']]} /></Card>
    </Page>
  )
}

export function DocsPage() {
  const sections: [string, string[]][] = [
    ['User guide', ['Open /demo-user for the guided tour.', 'Cases: start intake. Deadlines: confirm a notice; record revised notices without losing the original.', 'Evidence: check, preview and verify. Fees: calculate. Interview, Messages, Forms: review every draft before Accept.', 'Language toggle is in the header. Reset or delete data in Settings or Admin.']],
    ['Admin guide', ['Open /demo-admin.', 'Approve or reject flagged items; every decision keeps version history and an audit entry.', 'Change roles and authorization, switch agents off, select prompt versions, watch AI health, reset data.']],
    ['Developer setup', ['npm install', 'npm run seed (regenerates synthetic data)', 'npm run build', 'npm test (unit) and npm run test:e2e (browser)', 'npm run preview (serves dist and the AI function locally)', 'Deploy: npx netlify-cli deploy --prod --dir dist --functions netlify/functions']],
    ['Environment variables (names only)', ['GEMINI_API_KEY_1', 'GEMINI_API_KEY_2']],
    ['Assumptions', ['The primary demo user is an authorized representative (Rafiq Demo); Mita Demo coordinates VL-001 to VL-008.', 'Demo timezone is Asia/Dhaka unless a notice states another. Rate is a synthetic 90 BDT/CAD.', '"Turns 14 or 80 after submission" is checked over the next 180 days.', 'Weekend deadlines are flagged, never moved.', 'Family fee caps apply only when the group is marked eligible and applying together.', 'IMM 5257 worksheet uses 14 demo fields, not the official field set.', '/admin is publicly reachable as required, but its controls appear only for the simulated admin role.', 'Prompt "editing" means selecting among versioned prompts, to prevent browser-supplied system prompts.', 'AI gateway moves to the next key on other server errors as well as 429, 500, 503 and timeouts; HTTP 400 stops.', 'A 25 second overall budget keeps the function within platform limits.', 'gemini-2.5-flash was shut down on 2026-12-01 and 2.5 Flash-Lite is limited to earlier users, so gemini-3.5-flash-lite is tried after the two specified models.', 'The stored live deployment check was measured on a preview deploy of the same build; /audit can re-run it live.', 'Evaluation cases count as passed only when the live model answered.']],
    ['Known limits', ['Demo roles are not authentication; data in the browser can be edited by its owner.', 'IRPA, IRPR and Bangladesh privacy sources could not be verified automatically on 2026-12-26; verify by hand.', 'Bangla text has not had professional review and only key interface labels are translated.', 'No government portal integration, payments, real documents or OCR; previews are synthetic.', 'Rate limiting is in memory per function instance.', 'Model names are fixed in code; if a model is retired the app falls back to rules until updated.', 'Redaction is pattern based and can miss personal details typed into free text.', 'Data does not sync between devices or users.', 'Deadline rules do not include holidays or IRCC service disruptions.']],
  ]
  return <Page title="Docs">{sections.map(([h, items]) => <Card key={h} title={h}><List items={items} /></Card>)}</Page>
}
