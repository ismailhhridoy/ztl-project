// Local stand-in for Netlify: serves dist with the production headers and runs the AI function.
import { createServer as http } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, extname, normalize } from 'node:path'
import { createServer as vite } from 'vite'
const toml = readFileSync('netlify.toml', 'utf8')
const headers = Object.fromEntries([...toml.matchAll(/^\s+(Content-Security-Policy|X-Content-Type-Options|Referrer-Policy|Permissions-Policy) = "(.*)"$/gm)].map((m) => [m[1], m[2]]))
const ssr = await vite({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
const { default: ai } = await ssr.ssrLoadModule('/netlify/functions/ai.ts')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }
const port = Number(process.env.PORT ?? 4180)
http(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  if (path === '/.netlify/functions/ai') {
    const chunks = []; for await (const c of req) chunks.push(c)
    const r = await ai(new Request('http://x' + path, { method: req.method, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), { ip: 'local-' + (req.headers['x-test-visitor'] ?? '') })
    res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text())
  }
  let file = join('dist', normalize(path))
  if (existsSync(file + '.html')) file += '.html'
  else if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) file = 'dist/index.html'
  res.writeHead(200, { ...headers, 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
}).listen(port, () => console.log('http://localhost:' + port))
