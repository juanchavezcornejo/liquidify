import { configDefaults, defineConfig } from 'vitest/config';

/**
 * Shared Vitest preset for every package in the workspace.
 *
 * The v8 coverage provider emits `coverage/coverage-final.json` and
 * `coverage/coverage-summary.json`. `scripts/checks/coverage_floor.py`
 * parses the summary at `pre-push` to enforce the ADR-0002 floors
 * (100% line; branch 90% glass, 85% react, 80% tokens).
 *
 * Each package's `vitest.config.ts` merges this preset via
 * `mergeConfig` from `vitest/config` so per-package overrides stay
 * additive and the coverage shape stays consistent across the
 * workspace.
 *
 * @see ADR-0002 — Coverage floors and mutation probe
 */
export default defineConfig({
  test: {
    // `.tsbuild/` is the TypeScript project-references output directory
    // (`tsconfig.refs.json` → `outDir: ./.tsbuild`), gitignored build
    // artefacts. It contains COMPILED copies of every `*.test.ts` as
    // `*.test.js`. Vitest's default discovery would run those stale
    // duplicates alongside the real `src/**` tests; the glass compiled
    // copies read `./glass.css` relative to `.tsbuild/` (absent there) and
    // throw at collection time, failing the suite before the v8 provider
    // writes `coverage-summary.json` — so `fresh_coverage.py` sees no
    // summary at all. Excluding the whole output dir (default excludes
    // cover `dist/` but not `.tsbuild/`) keeps discovery on source only.
    exclude: [...configDefaults.exclude, '**/.tsbuild/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'json-summary'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.stories.{ts,tsx}'],
    },
  },
});
