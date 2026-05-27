import type { GlassLayer, LayerStyle } from "../types"

/**
 * L2 — backdrop blur and saturation. Composited beneath surface content, it
 * blurs and over-saturates the backdrop so the glass reads as a translucent
 * pane. Both values are sourced from `var(--lq-*)` tokens only (ADR-0003):
 * the blur radius from the `space` scale (no dedicated `--lq-blur-*`
 * category exists at v0.1 — see ADR-0004) and saturation as a unitless
 * multiplier. `glass.css` reads the `--lq-glass-blur` and
 * `--lq-glass-saturate` custom properties into its `backdrop-filter`.
 */
export const l2Backdrop: GlassLayer = {
  id: "l2-backdrop",
  level: 2,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    return {
      "--lq-glass-blur": "var(--lq-space-20)",
      "--lq-glass-saturate": "1.8",
    }
  },
}
