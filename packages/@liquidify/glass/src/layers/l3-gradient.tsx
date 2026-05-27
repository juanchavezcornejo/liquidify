import type { GlassLayer, LayerStyle } from "../types"

/**
 * L3 — tint and specular gradient compositor. Finishes the standard stack by
 * tinting the surface and stacking a specular edge highlight over an inset
 * rim, all from `--lq-color-*` / `--lq-shadow-*` tokens only (ADR-0003).
 * `glass.css` paints the tint as the surface background and composites the
 * specular highlight and rim via the `--lq-glass-specular` / `--lq-glass-rim`
 * properties.
 *
 * The tint is a `light-dark()` pair, not a single `-light` token: the layer
 * writes the custom property *inline*, which outranks any `glass.css` media
 * query, so light/dark must be resolved inside the value. `glass.css` sets
 * `color-scheme: light dark` on the surface so `light-dark()` follows the
 * active scheme. Both operands are `var(--lq-*)` references — ADR-0003-clean.
 */
export const l3Gradient: GlassLayer = {
  id: "l3-gradient",
  level: 3,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    return {
      "--lq-glass-tint": "light-dark(var(--lq-color-glass-tint-light), var(--lq-color-glass-tint-dark))",
      "--lq-glass-specular": "var(--lq-shadow-glass-edge)",
      "--lq-glass-rim": "var(--lq-shadow-inset-rim)",
    }
  },
}
