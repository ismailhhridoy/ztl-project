// Runs unit and browser tests and stores the real results for /features and /audit.
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
const run = (cmd) => { try { return execSync(cmd, { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'inherit'] }) } catch (e) { return e.stdout } }
run('npx vitest run --reporter=json --outputFile=.vitest/unit.json')
const unit = JSON.parse(readFileSync('.vitest/unit.json', 'utf8'))
run('npx playwright test --reporter=json > pw-report.json')
const pw = JSON.parse(readFileSync('pw-report.json', 'utf8'))
const flat = (s) => [...(s.specs ?? []).map((x) => ({ title: x.title, status: x.ok ? 'passed' : 'failed', error: x.tests[0]?.results[0]?.error?.message })), ...(s.suites ?? []).flatMap(flat)]
const e2e = pw.suites.flatMap(flat)
for (const t of e2e.filter((t) => t.status === 'failed')) console.log('FAIL', t.title, t.error?.slice(0, 700))
for (const f of unit.testResults) for (const a of f.assertionResults) if (a.status !== 'passed') console.log('FAIL', a.fullName, a.failureMessages[0]?.slice(0, 500))
writeFileSync('src/data/test-results.json', JSON.stringify({ date: new Date().toISOString().slice(0, 10), unit: { passed: unit.numPassedTests, failed: unit.numFailedTests }, e2e: e2e.map(({ title, status }) => ({ title, status })) }, null, 1))
console.log(`unit ${unit.numPassedTests}/${unit.numTotalTests}, e2e ${e2e.filter((t) => t.status === 'passed').length}/${e2e.length}`)
