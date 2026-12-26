// Writes real HTML for every public route so a plain HTTP request returns content.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { render } from '../dist-ssr/entry-server.js'
export const ROUTES = ['/', '/app', '/features', '/demo-user', '/demo-admin', '/admin', '/audit', '/data', '/security', '/architecture', '/presentation', '/pitchdeck', '/launch', '/docs', '/app/cases', '/app/deadlines', '/app/evidence', '/app/fees', '/app/interview', '/app/messages', '/app/forms', '/app/settings']
const template = readFileSync('dist/index.html', 'utf8')
for (const route of ROUTES) {
  const html = template.replace('<div id="root"></div>', () => `<div id="root">${render(route)}</div>`)
  // app.html (not app/index.html) so that /app answers 200 without a trailing-slash redirect
  if (route.lastIndexOf('/') > 0) mkdirSync('dist' + route.slice(0, route.lastIndexOf('/')), { recursive: true })
  writeFileSync(route === '/' ? 'dist/index.html' : `dist${route}.html`, html)
}
console.log(`prerendered ${ROUTES.length} routes`)
