// Fails the build if anything that looks like a key ships in dist.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const PATTERNS = [/AIza[0-9A-Za-z_-]{30,}/, /AQ\.[0-9A-Za-z_-]{40,}/, /sk-(ant-|proj-)?[0-9A-Za-z_-]{32,}/, /gh[pousr]_[0-9A-Za-z]{30,}/, /nfp_[0-9A-Za-z]{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/]
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
const files = walk('dist')
const bad = files.filter((f) => PATTERNS.some((p) => p.test(readFileSync(f, 'utf8'))))
if (bad.length) { console.error('Key-like string found in:', bad); process.exit(1) }
console.log(`secret check passed (${files.length} files)`)
