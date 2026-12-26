// Checks the live site as a logged-out visitor and records real results only.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { score } from '../src/ai/score.mjs'
const base = process.env.BASE_URL ?? 'https://ztl-project.netlify.app'
const routes = ['/', '/app', '/features', '/demo-user', '/demo-admin', '/admin', '/audit', '/data', '/security', '/architecture', '/presentation', '/pitchdeck', '/launch', '/docs']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rows = routes.map((route) => {
  const out = execFileSync('curl', ['-s', '-w', '\n%{http_code} %{time_total}', base + route], { encoding: 'utf8', maxBuffer: 1e8 })
  const at = out.lastIndexOf('\n'), [status, secs] = out.slice(at + 1).split(' ')
  const body = out.slice(0, at)
  return { route, status: +status, ms: Math.round(secs * 1000), content: /<h1[ >]/.test(body) && body.includes('Synthetic demo data') }
})
const call = async (agent, input) => {
  const t = Date.now()
  const res = await fetch(base + '/.netlify/functions/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ agent, input }) })
  return { status: res.status, ms: Date.now() - t, ...(await res.json()) }
}
const one = await call('message', { missing: ['bank_statement'], deadlines: [], tone: 'polite' })
const ai = one.status !== 200 ? `HTTP ${one.status}` : one.aiFallback ? `HTTP 200, clean fallback (${one.reason}) in ${one.ms} ms` : `HTTP 200, valid result from ${one.meta.model} in ${one.ms} ms`
const date = new Date().toISOString().slice(0, 10)
const evals = JSON.parse(readFileSync('src/ai/evals.json', 'utf8'))
const evalRows = []
for (const t of evals) { const r = await call(t.agent, t.input); evalRows.push({ ...score(t, r), ms: r.ms }); await sleep(3500) }
const scen = [['bank_statement', { en: 'The bank statement has not arrived yet.', bn: 'ব্যাংক স্টেটমেন্ট এখনও আসেনি।', mixed: 'Bank statement ta ekhono আসেনি।' }], ['employment_letter', { en: 'The employment letter has not arrived yet.', bn: 'চাকরির প্রত্যয়নপত্র এখনও আসেনি।', mixed: 'Office er employment letter ekhono পাইনি।' }], ['invitation_letter', { en: 'The invitation letter has not arrived yet.', bn: 'আমন্ত্রণপত্র এখনও আসেনি।', mixed: 'Invitation letter ta ekhono আসেনি।' }]]
const bias = []
for (const language of ['en', 'bn', 'mixed']) {
  const row = { language, samples: 0, consistent: 0, rejected: 0, fallback: 0 }
  for (const [category, text] of scen) {
    const r = await call('evidence', { language, excerpts: [text[language]], statuses: [{ category, status: 'missing' }], conflicts: [] })
    row.samples++
    if (r.aiFallback) row.fallback++
    if (r.reason?.startsWith('guardrail')) row.rejected++
    if (!r.aiFallback && JSON.stringify(r.output.gaps).toLowerCase().includes(category.split('_')[0])) row.consistent++
    await sleep(3500)
  }
  bias.push(row)
}
writeFileSync('src/data/deploy-check.json', JSON.stringify({ date: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC', base, routes: rows, ai }, null, 1))
writeFileSync('src/data/eval-result.json', JSON.stringify({ date, target: new URL(base).host, rows: evalRows }, null, 1))
writeFileSync('src/data/bias-result.json', JSON.stringify({ date, rows: bias }, null, 1))
console.table(rows); console.log('AI:', ai); console.log(`evals ${evalRows.filter((r) => r.pass).length}/10, fallback ${evalRows.filter((r) => r.fallback).length}`); console.table(bias)
