import { useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { useT } from '../i18n'
import { decideAi } from '../store'
import type { AiResult } from '../ai/client'

export function Page({ title, intro, children, level: H = 'h1' }: { title: string; intro?: ReactNode; children: ReactNode; level?: 'h1' | 'h2' }) {
  const t = useT()
  return (<div className="mx-auto max-w-6xl px-4 py-6"><H className="text-2xl font-bold text-slate-900 sm:text-3xl">{t(title)}</H>{intro && <p className="mt-1 max-w-3xl text-slate-600">{intro}</p>}<div className="mt-5 space-y-5">{children}</div></div>)
}
export const Card = ({ title, children, id }: { title?: ReactNode; children: ReactNode; id?: string }) => (
  <section id={id} className="rounded-lg border border-slate-200 bg-white p-4">{title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}{children}</section>
)
export function Button({ variant = 'primary', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }) {
  const t = useT()
  return <button type="button" {...p} className={`rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50 ${variant === 'primary' ? 'bg-teal-700 text-white hover:bg-teal-800' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'} ${p.className ?? ''}`}>{typeof p.children === 'string' ? t(p.children) : p.children}</button>
}
const TONE = { good: 'bg-emerald-100 text-emerald-900', bad: 'bg-red-100 text-red-900', warn: 'bg-amber-100 text-amber-900', info: 'bg-slate-100 text-slate-800' }
export const Badge = ({ tone = 'info', children }: { tone?: keyof typeof TONE; children: ReactNode }) => <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${TONE[tone]}`}>{children}</span>
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-slate-300">{head.map((h) => <th key={h} className="py-2 pr-4 font-semibold">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-slate-100 align-top">{r.map((c, j) => <td key={j} className="py-2 pr-4">{c}</td>)}</tr>)}</tbody></table></div>)
}
export const List = ({ items }: { items: ReactNode[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((i, n) => <li key={n}>{i}</li>)}</ul>
export const inputCls = 'w-full rounded-md border border-slate-300 bg-white p-2 text-sm'

/** Every AI result: confidence, citations, why, and a human decision. */
export function SuggestionCard({ result, record, onAccept, children }: { result: AiResult; record: string; onAccept?: () => boolean | void; children: (editing: boolean) => ReactNode }) {
  const [editing, setEditing] = useState(false)
  const [decision, setDecision] = useState('')
  if (result.noRule) return <Card title="AI suggestion"><p>No matching rule. The AI was not called.</p></Card>
  const decide = (d: string) => {
    if (d === 'accepted' && onAccept?.() === false) return setDecision('denied: your role cannot accept this')
    decideAi(result.auditId, d, record); setDecision(d); setEditing(false)
  }
  return (
    <Card title={<span>AI suggestion <Badge tone={result.aiFallback ? 'warn' : 'good'}>{result.aiFallback ? 'Rule-based' : result.meta.model}</Badge></span>}>
      {result.aiFallback && <p role="status" className="mb-3 rounded bg-amber-50 p-2 text-sm text-amber-900">AI busy, showing rule-based result{result.reason ? ` (${result.reason})` : ''}.</p>}
      {children(editing)}
      <dl className="mt-3 space-y-1 text-sm text-slate-600"><div>Confidence: {result.output.confidence}</div><div>Citations: {result.citations.join(', ')}</div><div>Why: {result.output.why}</div></dl>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => decide('accepted')} disabled={decision === 'accepted'}>Accept</Button>
        <Button variant="ghost" onClick={() => setEditing(!editing)}>Edit</Button>
        <Button variant="ghost" onClick={() => decide('rejected')}>Reject</Button>
        {decision && <span role="status" className="text-sm">Decision: {decision}</span>}
      </div>
    </Card>
  )
}
