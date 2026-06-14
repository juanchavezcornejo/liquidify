"use client"

import type { ReactElement } from "react"
import { Fragment, useEffect, useState } from "react"
import { GLASS_SHAPES, type GlassShape, shapeEdgeMaskUri, shapeLensMapUri } from "../shape"
import type { GlassLayer, LayerStyle } from "../types"
import { DEFAULT_ENGINE_TOKENS, type GlassEngineTokens } from "./generated/engine-tokens.generated"

/**
 * Material of a glass surface — the accessibility-graded clarity scale
 * (§06, D6, ADR-0010): `frosted` (heavy blur, most readable — the
 * accessible tier), `regular` (default), `clear` (near-frostless showpiece).
 * Each is independently tintable. The era-one `interactive` value is gone,
 * folded into this clarity scale by D6 (ADR-0010).
 */
export const GLASS_MATERIALS = ["frosted", "regular", "clear"] as const
export type GlassMaterial = (typeof GLASS_MATERIALS)[number]

/** Performance budget. `low` is the SSR-safe default; `high` adds edge-lensing. */
export const GLASS_PERF_MODES = ["low", "high"] as const
export type GlassPerf = (typeof GLASS_PERF_MODES)[number]

/**
 * Compose the SVG filter id for a shape × perf combination (§04, LQ-513).
 *
 * Distortion is material-agnostic (LQ-523: every material shares one lens; the
 * material delta is frost, applied as CSS) — so the filter axis is the shape.
 * {@link GLASS_SHAPES}.length × {@link GLASS_PERF_MODES}.length filters are
 * mounted under {@link GlassRefractionFilter}; each surface picks one via
 * `data-glass-shape` × `data-glass-perf` (see `glass.css`).
 */
export function filterIdFor(shape: GlassShape, perf: GlassPerf): string {
  return `lq-glass-refraction-${shape}-${perf}`
}

/**
 * Distortion is a SINGLE source of truth (LQ-523). The L1 SVG filter drives
 * the refraction from the engine tokens (`displacementScale` warp strength +
 * `edgeAttenuationRadius` lens-ramp geometry); there is no per-material lensing
 * delta. The base materials differ ONLY in their **frost** — backdrop blur +
 * tint veil — which lives in the material tokens (`raw/ios/material.json`) and
 * is applied as CSS, not in the filter graph. LQ-522's clear-only "convex
 * magnifier" (a wider lens ramp + a full-frame displacement path) was removed:
 * clear now bends the backdrop exactly like regular and reads as glass purely
 * through its faint frost + rim.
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
// the rim). The L2 fidelity key (`saturate`) is read as a CSS var by that
// layer, never inlined on the SVG filter — so narrow to the displacement
// subset here.
type EngineTokens = Pick<GlassEngineTokens, "displacementScale" | "edgeAttenuationRadius">
const DEFAULT_TOKENS: EngineTokens = DEFAULT_ENGINE_TOKENS

function readNumeric(cs: CSSStyleDeclaration, prop: string, fallback: number): number {
  const raw = cs.getPropertyValue(prop).trim()
  if (raw === "") return fallback
  const n = Number.parseFloat(raw)
  /* v8 ignore next -- defensive NaN guard; the empty-string case already returned above, so a non-empty custom-property value parsed by tests is always finite — the fallback branch is unreachable under test */
  return Number.isFinite(n) ? n : fallback
}

function readEngineTokens(): EngineTokens {
  /* v8 ignore next -- SSR guard returning default engine tokens when no document exists; jsdom always defines document, so this early return is unreachable under test */
  if (typeof document === "undefined") return DEFAULT_TOKENS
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
 * L1 — optical refraction. The deepest layer: warps the backdrop through an
 * SVG structured-lens `feImage` → `feDisplacementMap` chain (LQ-509) so
 * straight edges behind the glass bow like light through a lens. This module
 * owns the filter primitives; `Material` (or the zero-config auto-mount) injects them once into a hidden
 * `<svg>`, and the surface references the result by id via
 * `data-glass-shape` / `data-glass-perf` selectors in `glass.css`.
 *
 * @see §04 — L1 is SSR-safe; the filter graph is static SVG markup
 * @see §04 — shape-parametric lens (shape × perf filters, edge lensing)
 * @see ADR-0006 — Engine fidelity (edge lensing)
 */
export const l1Refraction: GlassLayer = {
  id: "l1-svg-filter",
  level: 1,
  ssrSafe: true,
  vars(): LayerStyle {
    // CSS owns the per-surface filter selection (data-glass-shape /
    // data-glass-perf → --lq-glass-filter). Emit the default (rect × low)
    // filter id as the fallback so ADR-0004's "every var has a glass.css
    // fallback" invariant holds.
    return { "--lq-glass-filter": `url(#${filterIdFor("rect", "low")})` }
  },
}

interface SingleFilterProps {
  readonly shape: GlassShape
  readonly perf: GlassPerf
  readonly tokens: EngineTokens
  readonly lensMapUri: string
  readonly edgeMaskUri: string
}

function SingleFilter({ shape, perf, tokens, lensMapUri, edgeMaskUri }: SingleFilterProps): ReactElement {
  const scale = Math.max(0, tokens.displacementScale)
  const id = filterIdFor(shape, perf)
  if (perf === "low") {
    // Full-frame displacement: shape-parametric lens map → displacement, no
    // edge mask. The map's warp band hugs the shape rim (§04), so the cheap
    // path still reads as edge lensing. Identical for every material —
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
 * shape × perf combination ({@link GLASS_SHAPES}.length ×
 * {@link GLASS_PERF_MODES}.length), with attrs derived from the
 * `--lq-glass-engine-*` tokens — the single iOS baseline (ADR-0014).
 *
 * SVG filter primitives do not accept CSS `var()`; tokens are read via
 * `getComputedStyle(document.documentElement)` once on mount and inlined as
 * numeric attrs. The per-shape lens map / edge mask are generated by the
 * `shape/` module (§04) from the edge-attenuation token. Mounted by the
 * shared filter host (Material / zero-config); not rendered directly by
 * consumers.
 */
export function GlassRefractionFilter(): ReactElement {
  const [tokens, setTokens] = useState<EngineTokens>(DEFAULT_TOKENS)
  useEffect(() => {
    // Single iOS baseline (ADR-0014) — read the engine tokens once on mount.
    // There is no platform switch to observe.
    setTokens(readEngineTokens())
  }, [])
  return (
    <>
      {GLASS_SHAPES.flatMap((shape) =>
        GLASS_PERF_MODES.map((perf) => (
          <Fragment key={`${shape}-${perf}`}>
            <SingleFilter
              shape={shape}
              perf={perf}
              tokens={tokens}
              lensMapUri={shapeLensMapUri(shape, tokens.edgeAttenuationRadius)}
              edgeMaskUri={shapeEdgeMaskUri(shape)}
            />
          </Fragment>
        )),
      )}
    </>
  )
}
