/**
 * Barrel for the four compositing layers (§04). Re-exports each layer module
 * and the ordered {@link glassLayers} tuple used to composite a surface
 * L1 (deepest) → L4 (cinematic).
 */
import type { GlassLayer } from "../types"
import { l1Refraction } from "./l1-svg-filter"
import { l2Backdrop } from "./l2-backdrop"
import { l3Gradient } from "./l3-gradient"

export type { EngineTokenPlatform } from "./generated/engine-tokens.generated"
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
export { decideL4Render, type L4RenderDecision, type L4RenderInput } from "./l4/fallback"
export { L4Canvas, type L4CanvasProps } from "./l4/L4Canvas"
export {
  buildRefractionFragmentShader,
  buildVertexShader,
  type RefractionShaderOptions,
} from "./l4/shaders"

/**
 * The standard-tier layers in composite order, L1 (deepest) → L3. The cinematic
 * L4 refraction is not a vars-emitting {@link GlassLayer}; it renders through the
 * {@link L4Canvas} WebGL component, so it does not appear in this tuple.
 */
export const glassLayers: readonly GlassLayer[] = [l1Refraction, l2Backdrop, l3Gradient]
