import type { GlassShape } from "./index"

/**
 * Shape-parametric lens-map + edge-mask generation (§24.9, LQ-513).
 *
 * The era-one lens map was a fixed rectangular ramp pair: the warp band hugged
 * the bounding box no matter what silhouette the surface actually clipped to,
 * so a circle's lens bowed at the *square's* rim. These generators emit the
 * displacement map from the shape itself: a ring stroked along the shape's
 * rim, blurred into a band, masking a pair of R/G direction ramps — so
 * `feDisplacementMap` bends the backdrop exactly where the real rim is.
 *
 * Encoding (same convention as the era-one map, LQ-509):
 * - mid channel (128) = zero displacement; the `olive` keyword (mid red +
 *   mid green, zero blue) is the resting field for the screen-blend pair.
 * - the red ramp (`black → maroon | maroon → red`) displaces along x; the
 *   green ramp (`black → green | green → lime`) along y; the green layer is
 *   screen-blended over the red so the two single-channel ramps form one
 *   R+G map.
 * - colour *keywords* only — black/maroon/red/olive/green/lime — so no raw
 *   colour literal enters package source (ADR-0003).
 *
 * Everything is authored in the unit square (`viewBox='0 0 1 1'`,
 * `preserveAspectRatio='none'`) and stretched to the filter region. CPU-only
 * string building — never a shader (D2).
 */

/** Unit-square ring geometry per shape: x/y radii for the SVG `<rect rx ry>`. */
function ringRadii(shape: GlassShape): { rx: number; ry: number } {
  switch (shape) {
    case "circle":
    case "pill":
      // Fully rounded in unit space: the rect collapses to the stadium that
      // preserveAspectRatio='none' stretches into the real circle / pill.
      return { rx: 0.5, ry: 0.5 }
    case "squircle":
      // Approximate the superellipse rim with a generous arc — the band is
      // blurred, so the few-percent rim error disappears inside the falloff.
      return { rx: 0.35, ry: 0.35 }
    default:
      // Modest component-scale rounding (≈ r20 on an 84–390 box).
      return { rx: 0.1, ry: 0.1 }
  }
}

/**
 * Width of the warp band as a fraction of the half-extent. Derived from the
 * edge-attenuation token: attenuation 0.7 ⇒ the outer 30% of the surface
 * carries the bow, same band the era-one plateau produced.
 */
function bandWidth(edgeAttenuation: number): number {
  return Math.max(0.05, Math.min(0.5, (1 - edgeAttenuation) / 2 + 0.05))
}

/**
 * Build the shape-parametric displacement map as a data-URI (§24.9).
 *
 * Two full-frame direction ramps (R along x, G along y) are masked to a
 * blurred ring stroked along the shape rim, then composited over the
 * zero-displacement `olive` field. Inside the band the original outward ramp
 * values survive; everywhere else the map reads mid-channel and the backdrop
 * stays undistorted — the same encoding `feDisplacementMap` already consumes,
 * now wrapped to the silhouette instead of the bounding box.
 */
export function shapeLensMapUri(shape: GlassShape, edgeAttenuation: number): string {
  const { rx, ry } = ringRadii(shape)
  const band = bandWidth(edgeAttenuation)
  const inset = band / 2
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'>" +
    "<defs>" +
    "<linearGradient id='rx' x1='0' y1='0' x2='1' y2='0'>" +
    "<stop offset='0' stop-color='black'/>" +
    "<stop offset='0.5' stop-color='maroon'/>" +
    "<stop offset='1' stop-color='red'/>" +
    "</linearGradient>" +
    "<linearGradient id='ry' x1='0' y1='0' x2='0' y2='1'>" +
    "<stop offset='0' stop-color='black'/>" +
    "<stop offset='0.5' stop-color='green'/>" +
    "<stop offset='1' stop-color='lime'/>" +
    "</linearGradient>" +
    // The band: a ring stroked on the shape rim, blurred so displacement
    // fades smoothly from the rim toward the undistorted interior.
    "<mask id='band'>" +
    "<rect width='1' height='1' fill='black'/>" +
    `<rect x='${inset}' y='${inset}' width='${1 - band}' height='${1 - band}' rx='${rx}' ry='${ry}' ` +
    `fill='none' stroke='white' stroke-width='${band}' filter='url(#soft)'/>` +
    "</mask>" +
    `<filter id='soft'><feGaussianBlur stdDeviation='${band / 3}'/></filter>` +
    "</defs>" +
    // Resting field (mid R, mid G, zero displacement), then the masked ramps.
    "<rect width='1' height='1' fill='olive'/>" +
    "<g mask='url(#band)'>" +
    "<rect width='1' height='1' fill='url(#rx)'/>" +
    "<rect width='1' height='1' fill='url(#ry)' style='mix-blend-mode:screen'/>" +
    "</g>" +
    "</svg>"
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/**
 * Build the shape-aware edge mask (alpha ring) for the `perf=high` additive
 * rim-halo composite: opaque along the shape rim, transparent in the centre,
 * blurred for falloff. Replaces the radial-gradient mask, which was circular
 * regardless of the surface's silhouette.
 */
export function shapeEdgeMaskUri(shape: GlassShape): string {
  const { rx, ry } = ringRadii(shape)
  const band = 0.18
  const inset = band / 2
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'>" +
    "<defs>" +
    `<filter id='soft'><feGaussianBlur stdDeviation='${band / 3}'/></filter>` +
    "</defs>" +
    `<rect x='${inset}' y='${inset}' width='${1 - band}' height='${1 - band}' rx='${rx}' ry='${ry}' ` +
    `fill='none' stroke='black' stroke-width='${band}' filter='url(#soft)'/>` +
    "</svg>"
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
