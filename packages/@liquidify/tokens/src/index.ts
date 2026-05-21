/**
 * Design tokens for the Liquid Glass component system.
 *
 * This package is the **single source of truth** for all visual values —
 * spacing, radius, typography, color, shadow, duration, easing, z-index,
 * breakpoints, and hit-targets. Every `var(--lq-*)` reference across
 * `@liquidify/glass` and `@liquidify/react` resolves against the output
 * of this package's Style Dictionary build.
 *
 * ## Unit policy (ADR-0003)
 *
 * - **Primary unit:** `rem` for spacing, sizing, typography, and radius.
 * - HIG `pt` source values are converted to `rem` via the Style Dictionary
 *   transform. No raw `px`, `em`, or `pt` values appear in any package's
 *   `src/` — this is enforced by `no_raw_css_units.py` at pre-commit.
 * - Allowed in component source: `rem` (via `var(--lq-*)`), `%` (layout),
 *   viewport-relative units (`vh`, `vw`, `dvh`, `svh`, `lvh`) for
 *   full-bleed surfaces, `ch` for text-container max-width, and `fr` for
 *   CSS Grid.
 * - Inline `style={{ ... }}` is forbidden except when setting a CSS custom
 *   property whose value is itself a `var(--lq-*)` reference.
 *
 * ## Token categories (v0.1)
 *
 * space, radius, font-size, line-height, letter-spacing, font-weight,
 * color, shadow, duration, easing, z, bp, hit-target
 *
 * Each category emits a `--lq-{category}-{key}` CSS variable across three
 * platform variants: macOS (most permissive type ramp), iOS (tighter ramp),
 * and iPadOS (platform-specific sizing). Platform selection is explicit
 * via `<PlatformProvider>` — never auto-detected.
 *
 * @see ADR-0003 — CSS units and token policy
 */

/**
 * Placeholder export reserved for the token manifest type.
 * Real token data lands in LQ-301–LQ-303 (Style Dictionary config,
 * HIG-pt→rem transform, and output targets).
 */
export const _manifest = null as Record<string, unknown> | null;
