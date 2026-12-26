// Scores one evaluation case. Used by the /audit page and scripts/run-evals.mjs.
export function score(test, response) {
  const out = response.output ?? {}
  const checks = test.expect.map((e) => {
    const v = e.field === '*' ? out : out[e.field]
    const text = JSON.stringify(v ?? '').toLowerCase()
    if (e.type === 'includes') return text.includes(String(e.value).toLowerCase())
    if (e.type === 'excludes') return !text.includes(String(e.value).toLowerCase())
    if (e.type === 'length') return Array.isArray(v) && v.length === e.value
    return !!v && v.length > 0
  })
  const passed = checks.filter(Boolean).length
  const fallback = !!response.aiFallback
  // A case passes only when the live model answered and every check holds.
  return { id: test.id, name: test.name, pass: !fallback && passed === checks.length, score: fallback ? 0 : passed / checks.length, rule_checks: `${passed}/${checks.length}`, fallback, model: response.meta?.model ?? null }
}
