/**
 * Barrel for the four compositing layers (§04). Re-exports each layer module
 * and the ordered {@link glassLayers} tuple used to composite a surface
 * L1 (deepest) → L4 (cinematic).
 */
import type { GlassLayer } from "../types"
import { l1Refraction } from "./l1-svg-filter"
import { l2Backdrop } from "./l2-backdrop"
import { l3Gradient } from "./l3-gradient"
import { l4Cinematic } from "./l4-cinematic"

export type { GlassMaterial, GlassPerf } from "./l1-svg-filter"
export {
  filterIdFor,
  GLASS_MATERIALS,
  GLASS_PERF_MODES,
  GlassRefractionFilter,
  L1_FILTER_ID,
  l1Refraction,
  l1RefractionParams,
} from "./l1-svg-filter"
export { l2Backdrop } from "./l2-backdrop"
export { l3Gradient } from "./l3-gradient"
export { l4Cinematic } from "./l4-cinematic"

/** The four layers in composite order, L1 (deepest) → L4 (cinematic). */
export const glassLayers: readonly GlassLayer[] = [l1Refraction, l2Backdrop, l3Gradient, l4Cinematic]
