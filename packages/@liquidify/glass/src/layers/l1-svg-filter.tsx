import type { ReactElement } from "react"
import { Fragment, useEffect, useMemo, useState } from "react"
import type { GlassLayer, LayerStyle } from "../types"
import { DEFAULT_ENGINE_TOKENS, type GlassEngineTokens } from "./generated/engine-tokens.generated"

/**
 * Base material of a glass surface (LQ-513). Apple's actual Liquid Glass has
 * exactly three base materials — `regular`, `interactive`, `clear` — each
 * independently tintable. This replaced the old 7-tier thickness union
 * (ultrathin…ultrathick/chrome), which real iOS captures (__screenshots__/)
 * showed was not how the material is structured. `regular` is the default;
 * `interactive` looks identical when static (its delta is live pointer
 * specular); `clear` is near-frostless with bold edge lensing.
 */
export const GLASS_MATERIALS = ["regular", "interactive", "clear"] as const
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
 * Distortion is a SINGLE source of truth (LQ-523). Every engine component — the
 * L1 SVG filter here and the L4 WebGL shader (`l4/L4Canvas.tsx`) — drives the
 * refraction from the same platform tokens (`displacementScale` warp strength +
 * `edgeAttenuationRadius` lens-ramp geometry); there is no per-material lensing
 * delta. The three base materials (`regular`, `interactive`, `clear`) differ
 * ONLY in their **frost** — backdrop blur + tint veil — which lives in the
 * material tokens (`raw/<platform>/material.json`) and is applied as CSS, not in
 * the filter graph. LQ-522's clear-only "convex magnifier" (a wider lens ramp +
 * a full-frame displacement path) was removed: clear now bends the backdrop
 * exactly like regular and reads as glass purely through its faint frost + rim.
 */

// `EngineTokens` is sourced from the generated module so the JSON sources at
// packages/@liquidify/tokens/src/raw/<platform>/glass-engine.json stay the
// single source of truth; `scripts/codegen/glass-engine.mjs` emits both this
// interface and the per-platform constants, gated by the
// `glass_engine_generated_fresh` pre-commit checker.
//
// L1 consumes only the two refraction attrs the structured lens needs
// (LQ-509): `displacementScale` (warp strength) and `edgeAttenuationRadius`
// (the undistorted-centre radius — where the lens ramp begins bowing toward
// the rim). The L2/L3 fidelity keys (`saturate`, `specularIntensity`, `lightX`,
// `lightY`) are read as CSS vars by those layers, never inlined on the SVG
// filter — so narrow to the displacement subset here.
type EngineTokens = Pick<GlassEngineTokens, "displacementScale" | "edgeAttenuationRadius">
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
 * Inline data-URI SVG holding a **structured displacement map** for the lens
 * warp (LQ-509). Two screen-blended ramps encode the lens surface normal: the
 * red channel ramps left→right and the green channel top→bottom, so
 * `feDisplacementMap` (xChannelSelector="R", yChannelSelector="G") pushes
 * backdrop pixels *outward* near the rim — straight lines bow like light
 * through real glass, instead of the random "dissolve" the old `feTurbulence`
 * fractalNoise produced.
 *
 * Each ramp holds a flat mid-channel plateau across the centre so the middle
 * of the surface stays undistorted; the plateau half-width is the
 * `attenuation` (edge-attenuation radius) token, concentrating the bow in the
 * outer band. Mid-channel 0.5 maps to zero displacement
 * (`displacement = scale × (channel − 0.5)`); the dark/bright extremes at the
 * edges push in opposite directions.
 *
 * Authored in the unit square (`viewBox='0 0 1 1'`) with
 * `preserveAspectRatio='none'` so it stretches to any filter region. Channel
 * values are expressed with CSS colour *keywords* only — `black` (0), `maroon`
 * / `green` (mid 128), `red` / `lime` (255) — so no raw colour literal enters
 * package source (ADR-0003). The green ramp is screen-blended over the red so
 * the two single-channel ramps combine into one R+G map without interfering.
 */
function lensMapDataUri(attenuation: number): string {
  const half = Math.max(0, Math.min(1, attenuation)) / 2
  const lo = 0.5 - half
  const hi = 0.5 + half
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'>" +
    "<defs>" +
    "<linearGradient id='rx' x1='0' y1='0' x2='1' y2='0'>" +
    "<stop offset='0' stop-color='black'/>" +
    `<stop offset='${lo}' stop-color='maroon'/>` +
    `<stop offset='${hi}' stop-color='maroon'/>` +
    "<stop offset='1' stop-color='red'/>" +
    "</linearGradient>" +
    "<linearGradient id='ry' x1='0' y1='0' x2='0' y2='1'>" +
    "<stop offset='0' stop-color='black'/>" +
    `<stop offset='${lo}' stop-color='green'/>` +
    `<stop offset='${hi}' stop-color='green'/>` +
    "<stop offset='1' stop-color='lime'/>" +
    "</linearGradient>" +
    "</defs>" +
    "<rect width='1' height='1' fill='url(#rx)'/>" +
    "<rect width='1' height='1' fill='url(#ry)' style='mix-blend-mode:screen'/>" +
    "</svg>"
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/**
 * L1 — optical refraction. The deepest layer: warps the backdrop through an
 * SVG structured-lens `feImage` → `feDisplacementMap` chain (LQ-509) so
 * straight edges behind the glass bow like light through a lens. This module
 * owns the filter primitives; `GlassRoot` injects them once into a hidden
 * `<svg>`, and the surface references the result by id via
 * `data-glass-material` / `data-glass-perf` selectors in `glass.css`.
 *
 * @see §04 — L1 is SSR-safe; the filter graph is static markup, not WebGL
 * @see ADR-0006 — Engine fidelity (6 material × perf filters, edge lensing)
 */
export const l1Refraction: GlassLayer = {
  id: "l1-svg-filter",
  level: 1,
  tier: "standard",
  ssrSafe: true,
  vars(): LayerStyle {
    // CSS owns the per-surface filter selection (data-glass-material /
    // data-glass-perf → --lq-glass-filter). Emit the default (regular × low)
    // filter id as the fallback so ADR-0004's "every var has a glass.css
    // fallback" invariant holds.
    return { "--lq-glass-filter": `url(#${filterIdFor("regular", "low")})` }
  },
}

interface SingleFilterProps {
  readonly material: GlassMaterial
  readonly perf: GlassPerf
  readonly tokens: EngineTokens
  readonly lensMapUri: string
  readonly edgeMaskUri: string
}

function SingleFilter({ material, perf, tokens, lensMapUri, edgeMaskUri }: SingleFilterProps): ReactElement {
  const scale = Math.max(0, tokens.displacementScale)
  const id = filterIdFor(material, perf)
  if (perf === "low") {
    // Full-frame displacement: structured lens map → displacement, no edge mask.
    // The narrow-plateau lens map concentrates the bow in the outer band, so the
    // cheap path still reads as edge lensing. Identical for every material —
    // distortion is a single source of truth (LQ-523). The frost (blur+saturate)
    // is CSS on the base, not in the filter.
    return (
      <filter id={id} colorInterpolationFilters="sRGB">
        <feImage href={lensMapUri} preserveAspectRatio="none" result="lq-glass-lens" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lq-glass-lens"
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
  // The frost (blur+saturate) is CSS on the base, and the edge highlight is a
  // CSS ::after corner light (LQ-524) — neither lives in this filter, so the
  // graph is lens + additive edge halo only.
  //
  // Chromatic-aberration stub (LQ-426): the per-channel feColorMatrix +
  // split feDisplacementMap subgraph will land between feDisplacementMap and
  // feComposite, gated by `data-chromatic`. LQ-425 deliberately ships the
  // -high filter without those primitives so the visual delta is contained.
  return (
    <filter id={id} colorInterpolationFilters="sRGB">
      <feImage href={lensMapUri} preserveAspectRatio="none" result="lq-glass-lens" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="lq-glass-lens"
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
  // Lens map + edge mask depend only on the edge-attenuation token and are
  // shared by every filter — distortion is a single source of truth (LQ-523), so
  // the same lens map feeds all materials; only `perf` selects the graph (low =
  // full-frame, high = rim-halo edge mask).
  const lensMapUri = useMemo(() => lensMapDataUri(tokens.edgeAttenuationRadius), [tokens.edgeAttenuationRadius])
  const edgeMaskUri = useMemo(() => edgeMaskDataUri(tokens.edgeAttenuationRadius), [tokens.edgeAttenuationRadius])
  return (
    <>
      {GLASS_MATERIALS.flatMap((material) =>
        GLASS_PERF_MODES.map((perf) => (
          <Fragment key={`${material}-${perf}`}>
            <SingleFilter
              material={material}
              perf={perf}
              tokens={tokens}
              lensMapUri={lensMapUri}
              edgeMaskUri={edgeMaskUri}
            />
          </Fragment>
        )),
      )}
    </>
  )
}
