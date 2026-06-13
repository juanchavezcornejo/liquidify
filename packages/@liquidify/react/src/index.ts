/**
 * React component library for Apple's Liquid Glass material.
 *
 * `@liquidify/react` is the consumer-facing package. It exports React components
 * that render the Liquid Glass material using the four-layer engine from
 * `@liquidify/glass` and design tokens from `@liquidify/tokens`.
 *
 * ## Component structure
 *
 * Every component lives in `src/components/<name>/` as exactly five files:
 *
 * - `spec.md` — canonical specification (§11 schema)
 * - `<name>.tsx` — implementation
 * - `<name>.test.tsx` — unit tests
 * - `<name>.stories.tsx` — Storybook stories
 * - `<name>.e2e.spec.ts` — Playwright end-to-end tests
 *
 * ## Exports
 *
 * Named exports only. No default exports.
 *
 * ## Unit policy (ADR-0003)
 *
 * `rem`-primary, tokens-only. All visual values come from `--lq-*` tokens.
 * Raw `px`, `em`, and `pt` are forbidden — enforced by `no_raw_css_units.py`.
 *
 * @see ADR-0003 — CSS units and token policy
 * @see §07 — Repository structure (bible)
 * @see §11 — Spec as source of truth (bible)
 */

export type { ButtonProps, ButtonSize, ButtonVariant } from "./components/button/button"
export { Button } from "./components/button/button"
export type { Size } from "./sizing"
export { SIZE_SCALE } from "./sizing"
export type { SlotProps } from "./slot"
export { Slot } from "./slot"
export type { ThemeContextValue, ThemeProps, ThemeScheme } from "./Theme"
export { THEME_SCHEMES, Theme, useThemeContext } from "./Theme"

/**
 * Placeholder package handle. Replaced by the public component exports
 * in a later WS4 ticket; exported now so the package has a typed surface
 * the build and checks can resolve against.
 */
export const _react = null as Record<string, unknown> | null
