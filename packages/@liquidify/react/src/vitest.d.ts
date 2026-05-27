/**
 * Makes the jest-dom matcher augmentation (`toBeInTheDocument`,
 * `toHaveAttribute`, `toBeDisabled`, …) visible to `tsc` when it
 * type-checks the in-`src` test files. The runtime registration happens
 * in `vitest.setup.ts`; this side-effect import is the type-only mirror.
 */
import "@testing-library/jest-dom/vitest"
