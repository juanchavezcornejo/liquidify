/**
 * Barrel for the three compositing layers (§24.3). Re-exports each layer
 * module and the ordered {@link glassLayers} tuple used to composite a
 * surface L1 (deepest) → L3.
 */
import type { GlassLayer } from "../types"
import { l1Refraction } from "./l1-svg-filter"
import { l2Backdrop } from "./l2-backdrop"
import { l3Gradient } from "./l3-gradient"

export type { GlassMaterial, GlassPerf } from "./l1-svg-filter"
export {
  filterIdFor,
  GLASS_MATERIALS,
  GLASS_PERF_MODES,
  GlassRefractionFilter,
  l1Refraction,
} from "./l1-svg-filter"
export { l2Backdrop } from "./l2-backdrop"
export { l3Gradient } from "./l3-gradient"

/**
 * The layers in composite order, L1 (deepest) → L3. Every layer is CSS/SVG
 * and SSR-safe (ADR-0011) — there is no GPU pass in the stack.
 */
export const glassLayers: readonly GlassLayer[] = [l1Refraction, l2Backdrop, l3Gradient]
