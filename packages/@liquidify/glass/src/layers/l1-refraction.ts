import type { GlassLayer } from "../types"

/**
 * L1 — optical refraction. Warps the backdrop through an SVG
 * `feTurbulence` + `feDisplacementMap` filter mounted by `GlassRoot`
 * (LQ-402). This stub only references the filter; the filter graph itself
 * lands with the mount.
 */
export const l1Refraction: GlassLayer = {
  id: "l1-refraction",
  level: 1,
  tier: "standard",
  ssrSafe: true,
  build: () => ({ filter: "url(#lq-glass-refraction)" }),
}
