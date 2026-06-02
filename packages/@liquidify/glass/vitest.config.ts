import { mergeConfig } from 'vitest/config';
import shared from '../../../vitest.shared';

/**
 * Glass-engine Vitest config. Adds the jsdom environment and the
 * jest-dom matchers so component layers (GlassRoot, GlassPrimitive,
 * the SVG filter) can be rendered and asserted against the DOM. The
 * shared preset still supplies the v8 coverage shape enforced by
 * `coverage_floor.py` (ADR-0002: 100% line / 90% branch for glass).
 */
export default mergeConfig(shared, {
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      exclude: [
        // Type-only files have no executable statements — V8 reports 0%.
        'src/types.ts',
        // Generated artefacts are codegen outputs; their correctness is
        // asserted by the material-tokens and glass-engine codegen tests.
        'src/**/generated/**',
      ],
    },
  },
});
