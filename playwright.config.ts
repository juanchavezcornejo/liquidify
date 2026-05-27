import { defineConfig, devices } from '@playwright/test';

/**
 * Base Playwright config for the `@liquidify` monorepo.
 *
 * Component end-to-end tests live next to their components at
 * `packages/@liquidify/react/src/components/<name>/<name>.e2e.spec.ts`
 * — step 8 of the per-component pipeline (bible §10). Visual
 * baselines land under `tests/__screenshots__/` and will feed
 * `scripts/checks/visual_regression.py` at pre-push under a later
 * WS4 follow-up.
 *
 * @see ADR-0003 — `__screenshots__/**` is in the raw-CSS allow-list
 * @see §10 — Vertical sprint pipeline (bible)
 */
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.e2e.spec.ts',
  testIgnore: ['**/node_modules/**', '**/dist/**', '**/playwright-report/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  snapshotPathTemplate: 'tests/__screenshots__/{testFilePath}/{arg}{ext}',
  use: {
    baseURL: 'http://localhost:6006',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // Serve the playground Storybook so component stories are reachable at
  // baseURL. Stories render chrome-free at /iframe.html?id=<story-id>.
  webServer: {
    command: 'pnpm --filter @liquidify/playground dev',
    url: 'http://localhost:6006',
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
