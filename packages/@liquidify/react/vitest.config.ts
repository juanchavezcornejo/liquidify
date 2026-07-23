import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { mergeConfig } from 'vitest/config';
import shared from '../../../vitest.shared';

// Resolve testing-library + jest-dom from this package so the playground
// tests included below (LQ-424) can reach them. pnpm's strict node_modules
// layout means Vite's default resolution starts from the test file's
// directory; the playground has no testing-library devDep on purpose
// (acceptance criterion: "no new deps in package.json"). Aliasing the
// bare specifier to its package directory routes both the bare specifier
// and any subpath import (e.g. `@testing-library/jest-dom/vitest`)
// through this package's resolution.
const require = createRequire(import.meta.url);
const packageDir = (specifier: string): string => {
  const pkgJson = require.resolve(`${specifier}/package.json`);
  return dirname(pkgJson);
};
const rtlDir = packageDir('@testing-library/react');
const jestDomDir = packageDir('@testing-library/jest-dom');
// LQ-70B B8: the regression corpus lives at the repo root (tests/regression/),
// outside this package's node_modules, so the automatic JSX runtime's
// `react/jsx-(dev-)runtime` import cannot resolve from there under pnpm's strict
// layout. Route it through this package's react — same technique as the
// testing-library aliases above.
const reactDir = packageDir('react');

/**
 * React component Vitest config. Adds the jsdom environment and the
 * jest-dom matchers so components (Button and siblings) can be rendered
 * via React Testing Library and asserted against the DOM. The shared
 * preset still supplies the v8 coverage shape enforced by
 * `coverage_floor.py` (ADR-0002: 100% line / 85% branch for react).
 */
export default mergeConfig(shared, {
  // Force the automatic JSX runtime for every transformed file. src/ tests pick
  // it up from this package's tsconfig, but the cross-workspace includes (the
  // LQ-424 playground harness and the LQ-70B B8 regression corpus under
  // ../../../tests/regression) resolve a different nearest tsconfig, so without
  // this they'd transform with the classic runtime ("React is not defined").
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      { find: /^@testing-library\/react$/, replacement: resolve(rtlDir) },
      { find: /^@testing-library\/jest-dom$/, replacement: resolve(jestDomDir) },
      {
        find: /^@testing-library\/jest-dom\/(.*)$/,
        replacement: `${jestDomDir}/$1`,
      },
      { find: /^react\/jsx-runtime$/, replacement: `${reactDir}/jsx-runtime` },
      { find: /^react\/jsx-dev-runtime$/, replacement: `${reactDir}/jsx-dev-runtime` },
    ],
  },
  test: {
    environment: 'jsdom',
    // vitest.polyfills.ts MUST come first: it restores the AnimationEvent /
    // TransitionEvent constructors jsdom 29 dropped, and must run before
    // vitest.setup.ts imports @testing-library/react (→ react-dom), which
    // feature-detects those constructors when its event plugins register.
    setupFiles: ['./vitest.polyfills.ts', './vitest.setup.ts'],
    // Playwright owns *.e2e.spec.ts (LQ-419). Keep them out of the Vitest
    // unit run — the @playwright/test runner cannot execute under Vitest.
    exclude: ['**/node_modules/**', '**/*.e2e.spec.ts'],
    // LQ-424: the Refraction Lab harness lives in apps/playground but its
    // determinism contract must be enforced at the same Vitest stage as
    // the component unit suites. Reaching across the workspace keeps the
    // playground free of an additional toolchain (no new devDeps) while
    // the harness is still gated by `pnpm -w turbo run test`.
    // LQ-70B B8: the regression corpus (tests/regression/, bible §12.7) runs at
    // the same Vitest stage as the unit suites — same cross-workspace reach as
    // the LQ-424 playground harness. `pnpm -w turbo run test` exercises every RG-*.
    include: [
      'src/**/*.test.{ts,tsx}',
      '../../../apps/playground/src/**/*.test.{ts,tsx}',
      '../../../tests/regression/**/*.test.{ts,tsx}',
    ],
    coverage: {
      // `**/*.d.ts` drops any future declaration file from the v8 `all`
      // sweep (the jest-dom matcher augmentation is inlined as a reference
      // directive in the test file itself — no standalone .d.ts ships).
      // `src/test-utils/**` holds e2e-only helpers (ADR-0005 axe wrapper)
      // that Vitest never imports; excluding them keeps the 100%-line floor
      // honest. If a helper is ever consumed by a unit test, drop the
      // path-specific exclude and rely on real coverage.
      exclude: ['**/*.d.ts', 'src/test-utils/**', '**/*.e2e.spec.ts'],
    },
  },
});
