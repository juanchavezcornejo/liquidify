import type { ReactElement } from "react"
import type { GlassLayer, LayerStyle } from "../types"

/**
 * Canonical id of the shared refraction filter. Mounted once per app by
 * `GlassRoot`; referenced by every glass surface through
 * `filter: url(#lq-glass-refraction)`.
 */
export const L1_FILTER_ID = "lq-glass-refraction"

/**
 * Tunable parameters of the L1 refraction filter. All values are unitless
 * (SVG filter primitives take no CSS length), so they carry no token
 * obligation under ADR-0003.
 */
export const l1RefractionParams = {
  /** `feTurbulence` spatial frequency — higher warps at a finer scale. */
  baseFrequency: 0.008,
  /** `feTurbulence` octave count — higher adds finer noise detail. */
  numOctaves: 2,
  /** `feDisplacementMap` displacement strength in user-space units. */
  scale: 24,
} as const

/**
 * L1 — optical refraction. The deepest layer: warps the backdrop through an
 * SVG `feTurbulence` → `feDisplacementMap` chain so straight edges behind the
 * glass bend like light through a lens. This module owns the filter
 * primitives; `GlassRoot` injects them once into a hidden `<svg>`, and the
 * surface references the result by id.
 *
 * @see §04 — L1 is SSR-safe; the filter graph is static markup, not WebGL
 */
export const l1Refraction: GlassLayer = {
  id: "l1-svg-filter",
  level: 1,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    return { "--lq-glass-filter": `url(#${L1_FILTER_ID})` }
  },
}

/**
 * The L1 refraction filter as SVG markup. Renders the `feTurbulence` +
 * `feDisplacementMap` primitives inside a `<filter>` element. Mounted by
 * {@link GlassRoot}; not intended to be rendered directly by consumers.
 */
export function GlassRefractionFilter(): ReactElement {
  return (
    <filter id={L1_FILTER_ID} colorInterpolationFilters="sRGB">
      <feTurbulence
        type="fractalNoise"
        baseFrequency={l1RefractionParams.baseFrequency}
        numOctaves={l1RefractionParams.numOctaves}
        result="lq-glass-noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="lq-glass-noise"
        scale={l1RefractionParams.scale}
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  )
}
