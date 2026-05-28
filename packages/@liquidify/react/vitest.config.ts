import { mergeConfig } from 'vitest/config';
import shared from '../../../vitest.shared';

/**
 * React component Vitest config. Adds the jsdom environment and the
 * jest-dom matchers so components (Button and siblings) can be rendered
 * via React Testing Library and asserted against the DOM. The shared
 * preset still supplies the v8 coverage shape enforced by
 * `coverage_floor.py` (ADR-0002: 100% line / 85% branch for react).
 */
export default mergeConfig(shared, {
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    // Playwright owns *.e2e.spec.ts (LQ-419). Keep them out of the Vitest
    // unit run — the @playwright/test runner cannot execute under Vitest.
    exclude: ['**/node_modules/**', '**/*.e2e.spec.ts'],
    coverage: {
      // `**/*.d.ts` drops any future declaration file from the v8 `all`
      // sweep (the jest-dom matcher augmentation is inlined as a reference
      // directive in the test file itself — no standalone .d.ts ships).
      // `src/test-utils/**` holds e2e-only helpers (ADR-0005 axe wrapper)
      // that Vitest never imports; excluding them keeps the 100%-line floor
      // honest. If a helper is ever consumed by a unit test, drop the
      // path-specific exclude and rely on real coverage.
      exclude: ['**/*.d.ts', 'src/test-utils/**'],
    },
  },
});
