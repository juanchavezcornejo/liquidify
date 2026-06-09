import type { GlassLayer, LayerStyle } from "../types"

/**
 * L2 — backdrop blur and saturation. Composited beneath surface content, it
 * blurs and lightly saturates the backdrop so the glass reads as a translucent
 * pane. Both values are sourced from `var(--lq-*)` tokens only (ADR-0003):
 * the blur radius from `--lq-glass-material-blur` (set per-material by the
 * generated material-tokens CSS; macOS regular fallback at `:root`) and
 * saturation as a unitless multiplier (near-neutral — LQ-513: the real material
 * does not over-saturate the backdrop). `glass.css` reads the
 * `--lq-glass-blur` and `--lq-glass-saturate` custom properties into its
 * `backdrop-filter`.
 */
export const l2Backdrop: GlassLayer = {
  id: "l2-backdrop",
  level: 2,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    return {
      "--lq-glass-blur": "var(--lq-glass-material-blur)",
      "--lq-glass-saturate": "var(--lq-glass-engine-saturate, 1.1)",
    }
  },
}
