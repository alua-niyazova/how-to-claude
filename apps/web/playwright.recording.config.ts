/**
 * Playwright config used only for capturing enablement-video raw footage.
 *
 * Differences from playwright.config.ts:
 *  - No globalSetup / globalTeardown (the main e2e setup is stale post-RBAC;
 *    the recording spec provisions its own users inline).
 *  - Video recording enabled at 1366×768 (smaller viewport makes UI text
 *    larger relative to the frame — easier on phone-sized viewers).
 *  - Per-test timeout bumped to 360 s — the Module 1 full-take spec runs the
 *    entire shot list end-to-end in a single test (~2 min plus margin).
 *  - Test artifacts written to a dedicated output dir so they don't mix with
 *    the standard E2E run.
 *
 * Run with:
 *   pnpm --filter web exec playwright test \
 *     --config playwright.recording.config.ts \
 *     99-recording-everyone.spec.ts
 */
import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(__dirname, '.env.local') })

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 360_000,
  retries: 0,
  workers: 1,
  outputDir: './tests/recording-output',
  reporter: [['list']],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    trace: 'off',
    screenshot: 'off',
    video: {
      mode: 'on',
      size: { width: 1366, height: 768 },
    },
    viewport: { width: 1366, height: 768 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1366, height: 768 },
      },
    },
  ],
})
