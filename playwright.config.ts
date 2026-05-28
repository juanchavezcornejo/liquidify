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
  //
  // Local: `storybook dev` for HMR-friendly iteration.
  // CI: build the static bundle once, then serve it — `storybook dev`
  // streams the bundler, HMR, and websockets even when nothing consumes
  // them, which inflates cold-start variance and risks flake near the
  // 120s timeout. The static path is deterministic and cold-starts in
  // seconds. `pnpm exec http-server` resolves the workspace-installed
  // dependency (devDependency on the root package.json) — no runtime
  // network fetch, no `pnpm dlx` cold-cache flake vector.
  webServer: {
    command: process.env.CI
      ? 'pnpm --filter @liquidify/playground build && pnpm exec http-server apps/playground/storybook-static -p 6006 -s -c-1'
      : 'pnpm --filter @liquidify/playground dev',
    url: 'http://localhost:6006',
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
