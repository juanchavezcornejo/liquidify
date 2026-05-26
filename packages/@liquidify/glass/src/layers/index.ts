/**
 * Barrel for the four compositing layers (§04). Re-exports each module and
 * the ordered {@link glassLayers} tuple used to composite a surface L1→L4.
 */
import type { GlassLayer } from "../types"
import { l1Refraction } from "./l1-refraction"
import { l2Blur } from "./l2-blur"
import { l3Specular } from "./l3-specular"
import { l4Cinematic } from "./l4-cinematic"

export { l1Refraction } from "./l1-refraction"
export { l2Blur } from "./l2-blur"
export { l3Specular } from "./l3-specular"
export { l4Cinematic } from "./l4-cinematic"

/** The four layers in composite order, L1 (deepest) → L4 (cinematic). */
export const glassLayers: readonly GlassLayer[] = [l1Refraction, l2Blur, l3Specular, l4Cinematic]
