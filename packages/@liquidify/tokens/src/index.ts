/**
 * Design tokens for @liquidify/react — the Style Dictionary single source
 * of truth. Every spatial, typographic, color, and motion value in the
 * library is emitted from this package as a CSS custom property
 * (`--lq-*`) and a TypeScript constant.
 *
 * ## Unit policy (ADR-0003)
 *
 * `rem`-primary. Spacing, sizing, typography, and radius tokens are
 * emitted as `rem` so they honor browser zoom and Dynamic Type. Source
 * values are declared as HIG `pt` and transformed to `rem` at build
 * time (`13pt → 0.8125rem` at the 16px root). Raw `px`, `em`, and `pt`
 * are forbidden in consumer-package `src/` — `no_raw_css_units.py`
 * enforces this at pre-commit.
 *
 * ## Categories (v0.1)
 *
 * `space`, `radius`, `font-size`, `line-height`, `letter-spacing`,
 * `font-weight`, `color`, `shadow`, `duration`, `easing`, `z`, `bp`,
 * `hit-target`. Adding a needed value resolves by adding a token, not
 * by inlining at the call site.
 *
 * @see ADR-0003 — CSS units and token policy
 * @see §07 — Repository structure (bible)
 */

export const tokens = null as Record<string, unknown> | null;
