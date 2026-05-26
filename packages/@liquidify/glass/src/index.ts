/**
 * Four-layer Liquid Glass renderer for Apple's Liquid Glass material.
 *
 * This package composites four layers per glass surface — SVG refraction
 * (L1), backdrop blur and saturation (L2), specular gradient and rim
 * shadow (L3), and opt-in cinematic WebGL (L4). Layers L1–L3 are SSR-safe;
 * L4 is deferred behind a v0.1 feature flag and falls back silently.
 *
 * ## Layer model (§04)
 *
 * | Layer | Responsibility             | Tech                          |
 * |-------|----------------------------|-------------------------------|
 * | L1    | Refraction / optical warp  | SVG `feTurbulence` + `feDisplacementMap` |
 * | L2    | Blur and saturation        | CSS `backdrop-filter`          |
 * | L3    | Specular highlight and rim | CSS gradients + inset shadows  |
 * | L4    | Live refraction (opt-in)   | WebGL fragment shader          |
 *
 * ## Tier negotiation
 *
 * Standard tier composites L1–L3 and is the default for all surfaces.
 * Cinematic tier activates L4 via a WebGL fragment shader when the device
 * supports it and the consumer opts in. The `useGlass` hook performs
 * capability detection and returns the negotiated tier as a string union
 * (`"standard" | "cinematic"`).
 *
 * ## Unit policy (ADR-0003)
 *
 * All spatial, typographic, and radius values come from `--lq-*` tokens
 * emitted by `@liquidify/tokens`. Raw `px`, `em`, and `pt` are forbidden
 * in this package's source — enforced by `no_raw_css_units.py` at
 * pre-commit.
 *
 * @see ADR-0003 — CSS units and token policy
 * @see §04 — Glass engine architecture (bible)
 */

export {
  glassLayers,
  l1Refraction,
  l2Blur,
  l3Specular,
  l4Cinematic,
} from "./layers"
export type { GlassLayer, GlassTier, LayerStyle } from "./types"
export type { GlassCapabilities, UseGlassOptions } from "./use-glass"
export { useGlass } from "./use-glass"
