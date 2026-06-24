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
  // `{projectName}` segments baselines per engine (visual = Chromium,
  // visual-webkit = Safari) so the two never collide — Safari renders glass
  // without SVG-filter-in-backdrop and must have its own accepted pixels.
  snapshotPathTemplate: 'tests/__screenshots__/{testFilePath}/{projectName}/{arg}{ext}',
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
    // `visual` (Chromium) is the primary engine and the one the pre-push gate
    // selects (`--project=visual` in scripts/checks/visual_regression.py). No
    // project-level grep: it runs every spec, so component activation/a11y
    // tests and the @visual screenshot baselines all execute here.
    {
      name: 'visual',
      use: { ...devices['Desktop Chrome'] },
    },
    // `visual-webkit` (Safari) runs only `@safari`-tagged tests — the glass
    // isolation baselines and the SVG-filter-fallback contract. Scoping by tag
    // means Chromium-only specs (e.g. the Button composite baselines) are not
    // forced to carry a second, Safari-rendered baseline they do not need.
    {
      name: 'visual-webkit',
      use: { ...devices['Desktop Safari'] },
      grep: /@safari/,
    },
    // `visual-firefox` (Gecko) is wired for the eventual cross-browser matrix
    // (LQ-70B · B5) but, like `visual-webkit`, runs only its own tag — and NO
    // spec is tagged `@firefox` yet, so it is an inert no-op today (0 specs ⇒
    // the binary is never launched). The pre-push gate does NOT select it
    // (visual_regression.py `GATE_PROJECTS` is chromium-only): Firefox renders
    // glass differently by design, so its per-component baselines need human
    // pixel-review first. Do not tag a spec `@firefox` until the firefox binary
    // is installed in the CI verify job (ci.yml `playwright install`).
    {
      name: 'visual-firefox',
      use: { ...devices['Desktop Firefox'] },
      grep: /@firefox/,
    },
  ],
});
