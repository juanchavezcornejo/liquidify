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
// Storybook port. Overridable via `PLAYWRIGHT_STORYBOOK_PORT` so a serial
// landing run in the main checkout can pick a free port when a concurrent
// sibling worktree's `storybook dev` already holds the default 6006 (each
// worktree is a full repo copy that can run its own dev server at the same
// time). Unset, behaviour is byte-identical to the historical hardcoded 6006.
const STORYBOOK_PORT = process.env.PLAYWRIGHT_STORYBOOK_PORT ?? '6006';
const STORYBOOK_URL = `http://localhost:${STORYBOOK_PORT}`;

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.e2e.spec.ts',
  // `.claude/worktrees/**` holds sibling git worktrees checked out for the
  // parallel phase-5 build (each a full repo copy with its own node_modules
  // and its own component spec files). Left unignored, testDir: '.' walks
  // into them too: their spec files import `@playwright/test` from their OWN
  // node_modules, a second physical copy loaded in the same process, which
  // trips playwright's own duplicate-require guard (`Requiring @playwright/test
  // second time`) and kills collection before a single test runs — this bit
  // the very first main-checkout run once sibling worktrees existed.
  testIgnore: [
    '**/node_modules/**',
    '**/dist/**',
    '**/playwright-report/**',
    '**/.claude/worktrees/**',
  ],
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
    baseURL: STORYBOOK_URL,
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
      ? `pnpm --filter @liquidify/playground build && pnpm exec http-server apps/playground/storybook-static -p ${STORYBOOK_PORT} -s -c-1`
      : 'pnpm --filter @liquidify/playground dev',
    url: STORYBOOK_URL,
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
    // `visual-webkit` (Safari) runs `@safari`-tagged tests — the glass
    // isolation baselines and the SVG-filter-fallback contract — PLUS
    // `@browser-matrix`-tagged tests (audit §6.9/§9 "Browser matrix": full
    // behavior coverage per interactive component across Chromium/WebKit/
    // Firefox, not just Chromium visuals). Scoping by tag means Chromium-only
    // specs (e.g. the Button composite baselines) are not forced to carry a
    // second, Safari-rendered baseline they do not need.
    {
      name: 'visual-webkit',
      use: { ...devices['Desktop Safari'] },
      grep: /@safari|@browser-matrix/,
    },
    // `visual-firefox` (Gecko) runs `@firefox`-tagged tests PLUS
    // `@browser-matrix`-tagged tests — the same audit §6.9/§9 behavior-matrix
    // rationale as `visual-webkit` above. The pre-push gate does NOT select
    // either non-Chromium project (visual_regression.py `GATE_PROJECTS` is
    // chromium-only): Safari and Firefox render glass differently by design,
    // so their per-component *visual* baselines still need human pixel-review
    // before they could gate. Many `@browser-matrix` specs DO carry a
    // `toHaveScreenshot` (the "per-engine visual" assertions), so the e2e
    // gate (e2e_tests.py) runs the non-chromium projects with
    // `--ignore-snapshots` — their behavioral assertions (activation/keyboard/
    // a11y/geometry) execute and gate, while the screenshot expectations are
    // skipped until a reviewed, CI-matching baseline exists. Only the firefox
    // binary being installed (ci.yml `playwright install`) is required.
    {
      name: 'visual-firefox',
      use: { ...devices['Desktop Firefox'] },
      grep: /@firefox|@browser-matrix/,
    },
  ],
});
