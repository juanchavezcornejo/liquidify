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
 * Import `glass.css` and render {@link GlassPrimitive} surfaces (or call
 * {@link useGlass} to style your own element) — zero-config, the shared SVG
 * filter host auto-mounts (§24.4). Optionally scope defaults with
 * {@link Material} (glass clarity + explicit host mount) and {@link Backdrop}
 * (volatility/perf); the scheme provider `<Theme>` lives in
 * `@liquidify/react`.
 *
 * @see §24 — Glass component library · the v2 engine model (bible)
 * @see ADR-0003 — CSS units and token policy
 * @see ADR-0004 — Glass engine styling
 * @see ADR-0011 — CSS/SVG only, no capture
 */

// Re-exported so a warp consumer needs one import: the controller requires a
// scheduler and this is the process-wide one (ADR-0008 §3 — one rAF loop).
export { getSharedScheduler } from "@liquidify/motion"
export type { BackdropContextValue, BackdropProps, BackdropType } from "./Backdrop"
export { BACKDROP_TYPES, Backdrop, useBackdropContext } from "./Backdrop"
export type { GlassPrimitiveProps } from "./GlassPrimitive"
export { GlassPrimitive } from "./GlassPrimitive"
export type { ContrastLevel, IncreaseContrastContextValue, IncreaseContrastProps } from "./IncreaseContrast"
export { CONTRAST_LEVELS, IncreaseContrast, useIncreaseContrastContext } from "./IncreaseContrast"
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
export type { LiquidLens, LiquidLensOptions } from "./liquid-lens"
export { createLiquidLens } from "./liquid-lens"
export type { MaterialContextValue, MaterialProps } from "./Material"
export { Material, useMaterialContext } from "./Material"
export type { GovernorSignals, RenderMode } from "./perf-governor"
export { RENDER_LADDER, readGovernorSignals, resolveRenderMode } from "./perf-governor"
export type { SurfaceRenderMode } from "./render-mode"
export { deriveRenderMode } from "./render-mode"
export type { GlassShape, Vec2 } from "./shape"
export { classifyShape, GLASS_SHAPES, shapeEdgeMaskUri, shapeLensMapUri, squirclePathD } from "./shape"
export type { GlassLayer, LayerStyle } from "./types"
export type { GlassSurfaceProps, UseGlassOptions, UseGlassResult } from "./useGlass"
export { useGlass } from "./useGlass"
export type { GlassLight, UseGlassLightOptions } from "./useGlassLight"
export { useGlassLight } from "./useGlassLight"
export type { UseLiquidLensOptions } from "./useLiquidLens"
export { useLiquidLens } from "./useLiquidLens"
export type { UseSurfaceLightOptions } from "./useSurfaceLight"
export { useSurfaceLight } from "./useSurfaceLight"
export type { WarpController, WarpControllerOptions } from "./warp-controller"
export { createWarpController } from "./warp-controller"
