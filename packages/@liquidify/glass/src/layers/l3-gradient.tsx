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
 *
 * Specular: the default/Safari highlight is the `--lq-glass-specular` inset rim
 * box-shadow (Apple's thin top edge highlight). In Chrome (LQ-524) `glass.css`
 * re-declares the box-shadow with `glass-edge-chrome` — dropping the white
 * specular — and the bright edge highlight is instead a thin inner corner light:
 * a masked `::after` gradient ring, inset so it sits inside the rounded edge,
 * bright only at the top-left + bottom-right corners and tint-inheriting (a
 * whiter, slightly opaque mix of the surface fill via `--lq-glass-specular-tint`)
 * so a blue tint glints pale blue, etc. Gated to Blink so Safari keeps the
 * box-shadow specular. The frost (CSS blur+saturate) lives on the base for both
 * engines. The earlier moving-sheen seam (`--lq-glass-light-x/y`,
 * `--lq-glass-specular-intensity`) was removed with the top sheen it
 * positioned; reintroduce it alongside a consumer if WS-E/WS-F pointer/tilt
 * lighting returns.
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
      // Outer elevation cast that grounds the pane against the backdrop
      // (dim 7 adaptive shadow). An ambient composite (soft, low-contrast) so
      // it reads on both light and dark without a hard drop line.
      "--lq-glass-elevation": "var(--lq-shadow-ambient-2)",
    }
  },
}
