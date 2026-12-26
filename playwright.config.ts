import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', workers: 1, timeout: 60000,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:4180', ...devices['Desktop Chrome'] },
  webServer: process.env.BASE_URL ? undefined : { command: 'node scripts/serve.mjs', url: 'http://localhost:4180', reuseExistingServer: false },
})
