/**
 * CSS/SVG renderer for Apple's Liquid Glass material.
 *
 * This package composites three layers per glass surface — SVG refraction
 * (L1), backdrop blur and saturation (L2), and tint and specular gradient
 * (L3). Every layer is SSR-safe; there is no GPU pass and the engine never
 * captures the backdrop (ADR-0011): refraction rides CSS `backdrop-filter`,
 * which samples the live page for free.
 *
 * ## Layer model (§24.3)
 *
 * | Layer | Responsibility             | Tech                                     |
 * |-------|----------------------------|------------------------------------------|
 * | L1    | Refraction / optical warp  | SVG lens `feImage` + `feDisplacementMap` |
 * | L2    | Blur and saturation        | CSS `backdrop-filter`                    |
 * | L3    | Tint and specular gradient | CSS gradients + inset shadows            |
 *
 * Each layer is a pure builder returning `--lq-glass-*` custom properties
 * backed by `@liquidify/tokens` `var(--lq-*)` references; the shipped
 * `glass.css` consumes them by class. No computed inline style is ever
 * applied (ADR-0003, ADR-0004).
 *
 * ## Per-browser truth (§24.3)
 *
 * Chrome/Blink renders the full stack including the L1 backdrop warp.
 * Safari and Firefox no-op `url()` filters inside `backdrop-filter`, so they
 * deliver frost (L2) + surface light (L3) with no warp — an accepted trade,
 * not a bug.
 *
 * ## Usage
 *
 * Mount {@link GlassRoot} once near the app root, import `glass.css`, then
 * render {@link GlassPrimitive} surfaces (or call {@link useGlass} to style
 * your own element).
 *
 * @see §24 — Glass component library · the v2 engine model (bible)
 * @see ADR-0003 — CSS units and token policy
 * @see ADR-0004 — Glass engine styling
 * @see ADR-0011 — CSS/SVG only, no capture
 */

export type { GlassPrimitiveProps } from "./GlassPrimitive"
export { GlassPrimitive } from "./GlassPrimitive"
export type { GlassContextValue, GlassRootProps } from "./GlassRoot"
export { GlassRoot, useGlassContext } from "./GlassRoot"
export type { GlassMaterial, GlassPerf } from "./layers"
export {
  filterIdFor,
  GLASS_MATERIALS,
  GLASS_PERF_MODES,
  GlassRefractionFilter,
  glassLayers,
  l1Refraction,
  l2Backdrop,
  l3Gradient,
} from "./layers"
export type { GlassLayer, LayerStyle } from "./types"
export type { GlassSurfaceProps, UseGlassOptions, UseGlassResult } from "./useGlass"
export { useGlass } from "./useGlass"
export type { GlassLight, UseGlassLightOptions } from "./useGlassLight"
export { useGlassLight } from "./useGlassLight"
