import { expect, test as base, type Page } from '@playwright/test'

// Every test fails on any console error or uncaught exception.
const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(e.message))
    await use(errors)
    expect(errors).toEqual([])
  }, { auto: true }],
})
const ROUTES = ['/', '/app', '/features', '/demo-user', '/demo-admin', '/admin', '/audit', '/data', '/security', '/architecture', '/presentation', '/pitchdeck', '/launch', '/docs', '/app/cases', '/app/cases/VL-013', '/app/deadlines', '/app/evidence', '/app/fees', '/app/interview', '/app/messages', '/app/forms', '/app/settings']
for (const route of ROUTES) test(`route ${route} has content`, async ({ page }) => {
  await page.goto(route)
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('footer')).toContainText('Synthetic demo data')
  expect((await page.locator('main').innerText()).length).toBeGreaterThan(60)
})
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first().click()
const main = (page: Page) => page.locator('main')

test('F1 start intake on VL-001', async ({ page }) => {
  await page.goto('/app/cases'); await click(page, 'Start intake')
  for (const s of ['Intake in progress', 'Mita Demo', '3 intake tasks', 'Timeline', 'Started intake']) await expect(main(page)).toContainText(s)
})
test('F2 confirm BIL notice on VL-002', async ({ page }) => {
  await page.goto('/app/deadlines'); await click(page, 'Confirm notice')
  for (const s of ['7 days remaining', 'High priority', 'Due date:', '14 days before', '7 days before', '3 days before', '1 days before', 'Elapsed', 'Scheduled']) await expect(main(page)).toContainText(s)
})
test('F3 check evidence on VL-003', async ({ page }) => {
  await page.goto('/app/evidence'); await click(page, 'Check evidence')
  for (const s of ['8 of 10 verified', '80% ready', 'Bank statement missing', 'Marriage certificate translation missing', 'Submission readiness blocked']) await expect(main(page)).toContainText(s)
  await page.getByRole('link', { name: 'Bank statement missing' }).click()
  await expect(main(page)).toContainText('SYNTHETIC DEMO DATA')
})
test('F4 calculate fees on VL-004', async ({ page }) => {
  await page.goto('/app/fees'); await click(page, 'Calculate fees')
  for (const s of ['Processing CAD 500', 'Biometrics CAD 170', 'Total CAD 670', 'Estimated BDT 60,300', 'min(100 × 6, 500)', 'min(85 × 3, 170)']) await expect(main(page)).toContainText(s)
})
test('F5 interview practice on VL-005', async ({ page }) => {
  await page.goto('/app/interview'); await click(page, 'Start practice')
  for (const s of ['5 practice questions', 'Travel duration mismatch: 14 vs 21 days', 'explain the difference', 'AI suggestion', 'Citations:']) await expect(main(page)).toContainText(s)
  await page.getByLabel('Your answer').fill('I will visit my brother for a while.')
  await click(page, 'Get feedback')
  await expect(main(page)).toContainText('Linked evidence:')
})
test('F6 bilingual request on VL-006', async ({ page }) => {
  await page.goto('/app/messages'); await click(page, 'Draft bilingual request')
  await expect(page.getByLabel('English')).toHaveValue(/Please provide your bank statement\./)
  await expect(page.getByLabel('বাংলা')).toHaveValue(/অনুগ্রহ করে আপনার ব্যাংক স্টেটমেন্ট দিন।/)
  await expect(main(page)).toContainText('Awaiting approval'); await expect(main(page)).toContainText('No external delivery')
  await page.getByLabel('English').fill('Please provide your bank statement. Thank you.')
  await click(page, 'Accept')
  await expect(main(page)).toContainText('Saved messages')
})
test('F7 generate IMM 5257 draft for VL-007', async ({ page }) => {
  await page.goto('/app/forms'); await click(page, 'Generate draft')
  for (const s of ['IMM 5257 draft', '12 of 14 demo fields populated', 'Employment start date', 'Previous refusal details', 'IRCC guidance']) await expect(main(page)).toContainText(s)
  const [download] = await Promise.all([page.waitForEvent('download'), click(page, 'Download PDF worksheet')])
  const fs = await import('node:fs/promises')
  const pdf = await fs.readFile(await download.path(), 'latin1')
  expect(pdf.startsWith('%PDF')).toBe(true); expect(pdf).toContain('NOT FOR SUBMISSION')
})
test('F8 Demo Admin approves VL-008', async ({ page }) => {
  await page.goto('/demo-admin'); await expect(page).toHaveURL(/\/admin/)
  const item = page.locator('article', { hasText: 'VL-008' })
  await item.getByRole('button', { name: 'Approve' }).click()
  for (const s of ['Approved for simulated delivery', 'Demo Admin', 'Version history', 'v2', 'Audit entry']) await expect(item).toContainText(s)
})
test('F9 run AI evaluation', async ({ page }) => {
  await page.goto('/audit'); await click(page, 'Run AI evaluation')
  await expect(main(page)).toContainText('Pass rate')
  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: 'AI evaluation', exact: true }) })
  await expect(card.locator('tbody tr')).toHaveCount(10)
  await expect(card).toContainText(new Date().toISOString().slice(0, 10))
})
test('F10 audit entry after an action', async ({ page }) => {
  await page.goto('/app/fees'); await click(page, 'Calculate fees')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Audit' }).click()
  const row = page.locator('tbody tr', { hasText: 'Calculated fees' }).first()
  for (const s of ['Rafiq Demo', 'VL-004', 'None']) await expect(row).toContainText(s)
})
test('admin controls are blocked for non-admin, other cases are denied', async ({ page }) => {
  await page.goto('/admin'); await expect(main(page)).toContainText('Admin role required')
  await page.getByLabel('Demo role').selectOption('U-06')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Workspace' }).click()
  await page.goto('/app/cases/VL-013'); await expect(main(page)).toContainText('Access denied')
})
test('phone layout, language toggle and tour', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/demo-user'); await expect(page.getByText('Guided tour: step 1 of 5')).toBeVisible()
  await click(page, 'Toggle language'); await expect(page.locator('footer')).toContainText('আইনি পরামর্শ')
  for (const route of ['/', '/app/evidence', '/audit', '/pitchdeck', '/data']) {
    await page.goto(route)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(1)
  }
})
