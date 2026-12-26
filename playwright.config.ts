import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, workers: 6, fullyParallel: true, reporter: 'list',
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'chrome', testIgnore: /ipad/, use: { channel: 'chrome', launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } } },
    // The engine behind every iPad browser. Install once with: npx playwright install webkit
    { name: 'ipad', testMatch: /ipad/, use: { ...devices['iPad Pro 11 landscape'] } },
  ],
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: true },
})
