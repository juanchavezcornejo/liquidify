import type { ReactElement } from "react"
import { Fragment, useEffect, useMemo, useState } from "react"
import type { GlassLayer, LayerStyle } from "../types"
import { DEFAULT_ENGINE_TOKENS, type GlassEngineTokens } from "./generated/engine-tokens.generated"

/**
 * Material tier of a glass surface. The 7-tier set is the union of iOS (5:
 * ultrathin/thin/regular/thick/chrome) and macOS (5: ultrathin/thin/medium/
 * thick/ultrathick). Not all tiers are valid on all platforms — the material
 * token CSS scopes fills/blur to the right platform — but the glass engine
 * must know all 7 so it can render any surface without TypeScript errors.
 * `regular` is the default; see ADR-0006 for per-tier multiplier rationale.
 */
export const GLASS_MATERIALS = ["regular", "thick", "chrome", "ultrathin", "thin", "medium", "ultrathick"] as const
export type GlassMaterial = (typeof GLASS_MATERIALS)[number]

/** Performance budget. `low` is the SSR-safe default; `high` adds edge-lensing. */
export const GLASS_PERF_MODES = ["low", "high"] as const
export type GlassPerf = (typeof GLASS_PERF_MODES)[number]

/**
 * Compose the SVG filter id for a material × perf combination.
 *
 * Six combinations are mounted under {@link GlassRefractionFilter}; each
 * surface picks one via `data-glass-material` × `data-glass-perf` (see
 * `glass.css`).
 */
export function filterIdFor(material: GlassMaterial, perf: GlassPerf): string {
  return `lq-glass-refraction-${material}-${perf}`
}

/**
 * Legacy filter id alias. Pre-LQ-425 surfaces referenced
 * `url(#lq-glass-refraction)` directly; the id is preserved by pointing it at
 * the cheapest material × perf combination so a consumer that bypasses the
 * data-attr selectors still gets a working warp.
 */
export const L1_FILTER_ID = filterIdFor("regular", "low")

/**
 * Tunable parameters of the L1 refraction filter (legacy entry — preserved
 * for downstream consumers that imported the constant directly). The actual
 * filter attrs now derive from `--lq-glass-engine-*` CSS custom properties
 * read at mount time; this object exposes the same numbers as the SSR
 * default ({@link DEFAULT_ENGINE_TOKENS}, which mirrors macOS) so a consumer
 * who reads the constant statically sees the canonical baseline.
 *
 * `scale` here is the displacement-scale token; field names are kept for
 * backwards compatibility with pre-LQ-425 imports.
 */
export const l1RefractionParams = {
  /** `feTurbulence` spatial frequency — higher warps at a finer scale. */
  baseFrequency: DEFAULT_ENGINE_TOKENS.baseFrequency,
  /** `feTurbulence` octave count — higher adds finer noise detail. */
  numOctaves: DEFAULT_ENGINE_TOKENS.numOctaves,
  /** `feDisplacementMap` displacement strength in user-space units. */
  scale: DEFAULT_ENGINE_TOKENS.displacementScale,
} as const

/**
 * Per-material multipliers applied to the platform's token baseline. Numbers
 * documented in ADR-0006:
 *
 * - `regular` is the identity material (multiplier 1.0).
 * - Lighter materials (ultrathin, thin) get subtler refraction (smaller scale).
 * - Heavier materials (thick, medium, ultrathick) get more distortion.
 * - `chrome` refines for window-chrome use (subtler distortion).
 * - Ordering (lightest to heaviest): ultrathin, thin, regular, thick/chrome, medium, ultrathick.
 *
 * Multipliers are pure scalars and carry no ADR-0003 unit obligation.
 */
const MATERIAL_MULTIPLIERS: Record<GlassMaterial, { readonly freq: number; readonly scale: number }> = {
  ultrathin: { freq: 0.8, scale: 0.5 },
  thin: { freq: 0.9, scale: 0.75 },
  regular: { freq: 1.0, scale: 1.0 },
  thick: { freq: 1.2, scale: 1.45 },
  chrome: { freq: 0.85, scale: 0.65 },
  medium: { freq: 1.1, scale: 1.2 },
  ultrathick: { freq: 1.35, scale: 1.7 },
}

// `EngineTokens` is sourced from the generated module so the JSON sources at
// packages/@liquidify/tokens/src/raw/<platform>/glass-engine.json stay the
// single source of truth; `scripts/codegen/glass-engine.mjs` emits both this
// interface and the per-platform constants, gated by the
// `glass_engine_generated_fresh` pre-commit checker.
//
// L1 only consumes the refraction-filter attrs. The L2/L3 fidelity keys
// (`saturate`, `specularIntensity`, `lightX`, `lightY`, LQ-502) also live on
// `GlassEngineTokens` but are read as CSS vars by those layers, never inlined
// on the SVG filter — so narrow to the refraction subset here.
type EngineTokens = Pick<
  GlassEngineTokens,
  "baseFrequency" | "numOctaves" | "displacementScale" | "edgeAttenuationRadius"
>
const DEFAULT_TOKENS: EngineTokens = DEFAULT_ENGINE_TOKENS

function readNumeric(cs: CSSStyleDeclaration, prop: string, fallback: number): number {
  const raw = cs.getPropertyValue(prop).trim()
  if (raw === "") return fallback
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) ? n : fallback
}

function readEngineTokens(): EngineTokens {
  /* v8 ignore next */ if (typeof document === "undefined") return DEFAULT_TOKENS
  const cs = getComputedStyle(document.documentElement)
  return {
    baseFrequency: readNumeric(cs, "--lq-glass-engine-base-frequency", DEFAULT_TOKENS.baseFrequency),
    numOctaves: readNumeric(cs, "--lq-glass-engine-num-octaves", DEFAULT_TOKENS.numOctaves),
    displacementScale: readNumeric(cs, "--lq-glass-engine-displacement-scale", DEFAULT_TOKENS.displacementScale),
    edgeAttenuationRadius: readNumeric(
      cs,
      "--lq-glass-engine-edge-attenuation-radius",
      DEFAULT_TOKENS.edgeAttenuationRadius,
    ),
  }
}

/**
 * Inline data-URI SVG holding a radial-gradient that masks the displacement
 * output: transparent inside the attenuation radius, opaque at the rim. Fed
 * to `feComposite operator="in"` so the warp survives only at the edges,
 * matching Apple Liquid Glass's edge-lensing.
 *
 * The gradient is authored in the unit square (`viewBox='0 0 1 1'`) so
 * `preserveAspectRatio='none'` stretches it to whatever filter region the
 * consuming surface defines. No raw colours — alpha-only stops.
 */
function edgeMaskDataUri(attenuation: number): string {
  const clamped = Math.max(0, Math.min(1, attenuation))
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'>" +
    "<defs>" +
    "<radialGradient id='m' cx='0.5' cy='0.5' r='0.5'>" +
    `<stop offset='${clamped}' stop-color='black' stop-opacity='0'/>` +
    "<stop offset='1' stop-color='black' stop-opacity='1'/>" +
    "</radialGradient>" +
    "</defs>" +
    "<rect width='1' height='1' fill='url(#m)'/>" +
    "</svg>"
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/**
 * L1 — optical refraction. The deepest layer: warps the backdrop through an
 * SVG `feTurbulence` → `feDisplacementMap` chain so straight edges behind the
 * glass bend like light through a lens. This module owns the filter
 * primitives; `GlassRoot` injects them once into a hidden `<svg>`, and the
 * surface references the result by id via `data-glass-material` /
 * `data-glass-perf` selectors in `glass.css`.
 *
 * @see §04 — L1 is SSR-safe; the filter graph is static markup, not WebGL
 * @see ADR-0006 — Engine fidelity (six material × perf filters, edge lensing)
 */
export const l1Refraction: GlassLayer = {
  id: "l1-svg-filter",
  level: 1,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    // CSS owns the per-surface filter selection (data-glass-material /
    // data-glass-perf → --lq-glass-filter). Keep the legacy fallback so
    // ADR-0004's "every var has a glass.css fallback" invariant holds.
    return { "--lq-glass-filter": `url(#${L1_FILTER_ID})` }
  },
}

interface SingleFilterProps {
  readonly material: GlassMaterial
  readonly perf: GlassPerf
  readonly tokens: EngineTokens
  readonly edgeMaskUri: string
}

function SingleFilter({ material, perf, tokens, edgeMaskUri }: SingleFilterProps): ReactElement {
  const mul = MATERIAL_MULTIPLIERS[material]
  const baseFrequency = Math.max(0.0001, tokens.baseFrequency * mul.freq)
  // perf=low clamps to 1 (cheapest single-octave noise); perf=high uses the
  // full platform token (typically 2).
  const numOctaves = perf === "low" ? 1 : Math.max(1, Math.round(tokens.numOctaves))
  const scale = Math.max(0, tokens.displacementScale * mul.scale)
  const id = filterIdFor(material, perf)
  if (perf === "low") {
    // Minimal chain: turbulence → displacement. No edge mask. The
    // displacement output is the filter's final result.
    return (
      <filter id={id} colorInterpolationFilters="sRGB">
        <feTurbulence
          type="fractalNoise"
          baseFrequency={baseFrequency}
          numOctaves={numOctaves}
          result="lq-glass-noise"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lq-glass-noise"
          scale={scale}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    )
  }
  // perf=high: add the edge-lensing subgraph. The displaced result is
  // intersected with a radial alpha mask (transparent in the centre, opaque
  // at the rim) and then merged back over the *un-masked* SourceGraphic via
  // feMerge.
  //
  // This is an **additive** composite, not a centre-vs-rim swap: the rim
  // shows the original backdrop with the warped layer painted on top, which
  // is the look Apple's Liquid Glass produces — refraction reads as a halo
  // that thickens the backdrop at the edge rather than replacing it. A
  // straight "warp at rim, plain in centre" mask (composite with the inverse
  // mask on SourceGraphic, then merge) loses the highlight and reads as
  // bevelled plastic. Keep the additive form; do not change to a centre/rim
  // swap without re-checking the LQ-424 refraction lab snapshots against the
  // SwiftUI reference.
  //
  // Chromatic-aberration stub (LQ-426): the per-channel feColorMatrix +
  // split feDisplacementMap subgraph will land between feDisplacementMap and
  // feComposite, gated by `data-chromatic`. LQ-425 deliberately ships the
  // -high filter without those primitives so the visual delta is contained.
  return (
    <filter id={id} colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency={baseFrequency} numOctaves={numOctaves} result="lq-glass-noise" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="lq-glass-noise"
        scale={scale}
        xChannelSelector="R"
        yChannelSelector="G"
        result="lq-glass-warped"
      />
      <feImage href={edgeMaskUri} preserveAspectRatio="none" result="lq-glass-edge-mask" />
      <feComposite in="lq-glass-warped" in2="lq-glass-edge-mask" operator="in" result="lq-glass-warped-edge" />
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="lq-glass-warped-edge" />
      </feMerge>
    </filter>
  )
}

/**
 * The L1 refraction filters as SVG markup. Renders one `<filter>` per
 * material × perf combination (currently {@link GLASS_MATERIALS}.length ×
 * {@link GLASS_PERF_MODES}.length = 14), with attrs derived from the active
 * platform's `--lq-glass-engine-*` tokens. Re-reads tokens whenever the
 * `<html data-platform>` attribute mutates (the playground / consumer's
 * platform selector) so a runtime platform swap repaints without remount.
 *
 * SVG filter primitives do not accept CSS `var()`; tokens are read via
 * `getComputedStyle(document.documentElement)` once on mount and inlined as
 * numeric attrs. The edge-mask data URI is memoized by attenuation radius so
 * the 14-filter render does not rebuild the SVG string on every token change.
 * Mounted by {@link GlassRoot}; not intended to be rendered directly by
 * consumers.
 */
export function GlassRefractionFilter(): ReactElement {
  const [tokens, setTokens] = useState<EngineTokens>(DEFAULT_TOKENS)
  useEffect(() => {
    setTokens(readEngineTokens())
    if (typeof MutationObserver === "undefined") return
    const observer = new MutationObserver(() => setTokens(readEngineTokens()))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-platform"],
    })
    return () => observer.disconnect()
  }, [])
  // edgeMaskDataUri only depends on the attenuation radius; memoize so the
  // same SVG string and data URI are reused across all 14 SingleFilter renders
  // and only rebuild when the token actually changes.
  const edgeMaskUri = useMemo(() => edgeMaskDataUri(tokens.edgeAttenuationRadius), [tokens.edgeAttenuationRadius])
  return (
    <>
      {GLASS_MATERIALS.flatMap((material) =>
        GLASS_PERF_MODES.map((perf) => (
          <Fragment key={`${material}-${perf}`}>
            <SingleFilter material={material} perf={perf} tokens={tokens} edgeMaskUri={edgeMaskUri} />
          </Fragment>
        )),
      )}
    </>
  )
}
