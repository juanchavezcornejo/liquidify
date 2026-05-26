import type { GlassLayer, LayerStyle } from "../types"

/**
 * L3 — tint and specular gradient compositor. Finishes the standard stack by
 * tinting the surface and stacking a specular edge highlight over an inset
 * rim, all from `--lq-color-*` / `--lq-shadow-*` tokens only (ADR-0003).
 * `glass.css` paints the tint as the surface background and composites the
 * specular highlight and rim via the `--lq-glass-specular` / `--lq-glass-rim`
 * properties.
 */
export const l3Gradient: GlassLayer = {
  id: "l3-gradient",
  level: 3,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    return {
      "--lq-glass-tint": "var(--lq-color-glass-tint-light)",
      "--lq-glass-specular": "var(--lq-shadow-glass-edge)",
      "--lq-glass-rim": "var(--lq-shadow-inset-rim)",
    }
  },
}
