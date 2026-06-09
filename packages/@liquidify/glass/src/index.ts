/**
 * Four-layer Liquid Glass renderer for Apple's Liquid Glass material.
 *
 * This package composites four layers per glass surface — SVG refraction
 * (L1), backdrop blur and saturation (L2), tint and specular gradient (L3),
 * and opt-in cinematic WebGL (L4). Layers L1–L3 are SSR-safe; L4 is deferred
 * behind a v0.1 feature flag and falls back silently.
 *
 * ## Layer model (§04)
 *
 * | Layer | Responsibility             | Tech                                     |
 * |-------|----------------------------|------------------------------------------|
 * | L1    | Refraction / optical warp  | SVG lens `feImage` + `feDisplacementMap` |
 * | L2    | Blur and saturation        | CSS `backdrop-filter`                    |
 * | L3    | Tint and specular gradient | CSS gradients + inset shadows            |
 * | L4    | Live refraction (opt-in)   | WebGL fragment shader                    |
 *
 * Each layer is a pure builder returning `--lq-glass-*` custom properties
 * backed by `@liquidify/tokens` `var(--lq-*)` references; the shipped
 * `glass.css` consumes them by class. No computed inline style is ever
 * applied (ADR-0003, ADR-0004).
 *
 * ## Platform precedence (§05)
 *
 * Token values resolve per platform with macOS as the base; iOS and iPadOS
 * variants override only where the HIG differs. The engine consumes whichever
 * platform layer `@liquidify/tokens` emits — it never hard-codes a platform —
 * so a surface renders with the active platform's metrics automatically.
 *
 * ## Tier negotiation
 *
 * Standard tier composites L1–L3 and is the default for all surfaces.
 * Cinematic tier activates L4 when the device supports WebGL and the consumer
 * opts in. {@link useGlass} performs SSR-safe capability detection and
 * delegates the decision to the pure {@link negotiateTier} function.
 *
 * ## Usage
 *
 * Mount {@link GlassRoot} once near the app root, import `glass.css`, then
 * render {@link GlassPrimitive} surfaces (or call {@link useGlass} to style
 * your own element).
 *
 * @see §04 — Glass engine architecture (bible)
 * @see §05 — Platform precedence (bible)
 * @see ADR-0003 — CSS units and token policy
 * @see ADR-0004 — Glass engine styling
 */

export type { GlassPrimitiveProps } from "./GlassPrimitive"
export { GlassPrimitive } from "./GlassPrimitive"
export type { GlassContextValue, GlassRootProps } from "./GlassRoot"
export { GlassRoot, useGlassContext } from "./GlassRoot"
export type {
  EngineTokenPlatform,
  GlassMaterial,
  GlassPerf,
  L4CanvasProps,
  L4RenderDecision,
  L4RenderInput,
  RefractionShaderOptions,
} from "./layers"
export {
  buildRefractionFragmentShader,
  buildVertexShader,
  decideL4Render,
  filterIdFor,
  GLASS_MATERIALS,
  GLASS_PERF_MODES,
  GlassRefractionFilter,
  glassLayers,
  L4Canvas,
  l1Refraction,
  l2Backdrop,
  l3Gradient,
} from "./layers"
export type { TierDecisionInput } from "./tier-negotiation"
export { negotiateTier } from "./tier-negotiation"
export type { GlassCapabilities, GlassLayer, GlassTier, LayerStyle } from "./types"
export type { GlassSurfaceProps, UseGlassOptions, UseGlassResult } from "./useGlass"
export { CINEMATIC_FLAG_DEFAULT, detectCapabilities, useGlass } from "./useGlass"
export type { GlassLight, UseGlassLightOptions } from "./useGlassLight"
export { useGlassLight } from "./useGlassLight"
