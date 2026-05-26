import type { GlassLayer } from "../types"

/**
 * L3 — specular highlight and rim. Rounds the surface and stacks the glass
 * edge highlight over the inset rim shadow, all from `--lq-*` tokens. The
 * gradient compositor (LQ-406) layers the specular sheen on top later.
 */
export const l3Specular: GlassLayer = {
  id: "l3-specular",
  level: 3,
  tier: "standard",
  ssrSafe: true,
  build: () => ({
    borderRadius: "var(--lq-radius-14)",
    boxShadow: "var(--lq-shadow-glass-edge), var(--lq-shadow-inset-rim)",
  }),
}
