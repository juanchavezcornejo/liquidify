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
      // src/vitest.d.ts is a type-only jest-dom augmentation with no runtime
      // lines; exclude it so the 100%-line floor reflects real code. The
      // include preset matches *.ts, so the declaration must be listed
      // explicitly (glob + exact path) to drop out of the v8 `all` sweep.
      // src/test-utils/** holds e2e-only helpers (ADR-0008 axe wrapper) that
      // are never imported by Vitest unit tests; exclude so they don't drag
      // the line floor under 100%.
      exclude: ['**/*.d.ts', 'src/vitest.d.ts', 'src/test-utils/**'],
    },
  },
});
