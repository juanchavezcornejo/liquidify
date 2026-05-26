import type { GlassLayer } from "../types"

/**
 * L2 — blur and saturation. Tints the surface with the glass token and
 * boosts backdrop saturation. The blur radius is wired by the
 * `backdrop-filter` wrapper (LQ-405), so this stub emits only the
 * token-backed tint and the unitless saturation boost.
 */
export const l2Blur: GlassLayer = {
  id: "l2-blur",
  level: 2,
  tier: "standard",
  ssrSafe: true,
  build: () => ({
    backgroundColor: "var(--lq-color-glass-tint-light)",
    backdropFilter: "saturate(1.8)",
  }),
}
