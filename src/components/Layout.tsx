import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { useT } from '../i18n'
import { currentUser, setLang, setUser, useStore } from '../store'
import { Button } from './ui'

export const NAV: [string, string][] = [['/', 'Home'], ['/app', 'Workspace'], ['/features', 'Features'], ['/demo-user', 'Demo user'], ['/demo-admin', 'Demo admin'], ['/admin', 'Admin'], ['/audit', 'Audit'], ['/data', 'Data'], ['/security', 'Security'], ['/architecture', 'Architecture'], ['/presentation', 'Presentation'], ['/pitchdeck', 'Pitch deck'], ['/launch', 'Launch kit'], ['/docs', 'Docs']]
const APP: [string, string][] = [['/app', 'Dashboard'], ['/app/cases', 'Cases'], ['/app/deadlines', 'Deadlines'], ['/app/evidence', 'Evidence'], ['/app/fees', 'Fees'], ['/app/interview', 'Interview'], ['/app/messages', 'Messages'], ['/app/forms', 'Forms'], ['/app/settings', 'Settings']]
const TOURS: Record<string, [string, string][]> = {
  user: [['/app', 'This is your dashboard: cases, deadlines and open issues.'], ['/app/cases', 'Start intake on VL-001.'], ['/app/deadlines', 'Confirm the biometrics notice on VL-002.'], ['/app/evidence', 'Check evidence on VL-003 and see what blocks submission.'], ['/app/fees', 'Calculate family fees on VL-004, then explore interview, messages and forms.']],
  admin: [['/admin', 'Approve or reject flagged items. Start with VL-008.'], ['/admin', 'Manage user roles and authorization.'], ['/admin', 'Switch AI agents on or off and choose prompt versions.'], ['/admin', 'Watch AI health: calls, failures, fallback rate, key index.'], ['/audit', 'Every action appears in the audit trail.']],
}
function Tour() {
  const [params, setParams] = useSearchParams()
  const path = useLocation().pathname
  const kind = params.get('tour'), step = Math.min(+(params.get('step') ?? 1), 5)
  if (!kind || !TOURS[kind] || path.startsWith('/demo')) return null
  const steps = TOURS[kind], next = steps[step]
  return (
    <aside aria-label="Guided tour" className="fixed inset-x-2 bottom-2 z-20 mx-auto max-w-md rounded-lg border border-teal-700 bg-white p-3 shadow-lg">
      <p className="text-sm font-semibold">Guided tour: step {step} of 5</p><p className="text-sm">{steps[step - 1][1]}</p>
      <div className="mt-2 flex gap-2">
        {next && <Link className="rounded-md bg-teal-700 px-3 py-2 text-sm text-white" to={`${next[0]}?tour=${kind}&step=${step + 1}`}>Next</Link>}
        <Button variant="ghost" onClick={() => { params.delete('tour'); params.delete('step'); setParams(params) }}>End tour</Button>
      </div>
    </aside>
  )
}
export default function Layout() {
  const t = useT()
  const s = useStore()
  const [open, setOpen] = useState(false)
  const path = useLocation().pathname
  const link = ({ isActive }: { isActive: boolean }) => `rounded px-2 py-1 text-sm ${isActive ? 'bg-teal-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900" lang={s.lang}>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link to="/" className="text-lg font-bold text-teal-800">VisaLedger AI</Link>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Demo role" className="max-w-44 rounded border border-slate-300 p-1 text-sm" value={currentUser(s).id} onChange={(e) => setUser(e.target.value)}>{s.db.users.map((u) => <option key={u.id} value={u.id}>{u.alias} ({u.role})</option>)}</select>
              <Button variant="ghost" onClick={() => setLang(s.lang === 'en' ? 'bn' : 'en')} aria-label="Toggle language">{s.lang === 'en' ? 'বাংলা' : 'English'}</Button>
              <Button variant="ghost" className="sm:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</Button>
            </div>
          </div>
          <nav aria-label="Main" className={`mt-2 flex-wrap gap-1 sm:flex ${open ? 'flex' : 'hidden'}`}>{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={link} onClick={() => setOpen(false)}>{t(label)}</NavLink>)}</nav>
          {path.startsWith('/app') && <nav aria-label="Workspace" className="mt-2 flex flex-wrap gap-1 border-t border-slate-100 pt-2">{APP.map(([to, label]) => <NavLink key={to} to={to} end={to === '/app'} className={link}>{t(label)}</NavLink>)}</nav>}
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <Tour />
      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-600">{t('AI-assisted. Synthetic demo data. Legal advice is not provided.')}</footer>
    </div>
  )
}
