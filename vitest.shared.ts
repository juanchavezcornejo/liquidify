import { defineConfig } from 'vitest/config';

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
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'json-summary'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.stories.{ts,tsx}'],
    },
  },
});
