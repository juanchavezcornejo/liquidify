import { mergeConfig } from 'vitest/config';
import shared from '../../../vitest.shared';

/**
 * Motion-engine Vitest config. Adds jsdom so the sensor adapters
 * (pointer / deviceorientation event binding) can be exercised against a
 * DOM. The spring integrator and scheduler are pure and need no environment;
 * the shared preset supplies the v8 coverage shape enforced by
 * `coverage_floor.py` (ADR-0002: 100% line / 90% branch for motion).
 */
export default mergeConfig(shared, {
  test: {
    environment: 'jsdom',
    coverage: {
      exclude: ['src/types.ts'],
    },
  },
});
