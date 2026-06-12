/**
 * Shape system barrel (§24.9, LQ-513). Surfaces are not only rounded
 * rectangles: the lens map is generated from the silhouette (SDF → SVG
 * data-URI, CPU only — D2), the common shapes are analytic and free, and the
 * squircle ships a `clip-path` path. The measured `--lq-glass-corner-radius`
 * drives {@link classifyShape}, so the warp follows the real shape with no
 * consumer opt-in.
 */

/** The shape presets a surface can render through (§24.9). */
export const GLASS_SHAPES = ["rect", "pill", "circle", "squircle"] as const
export type GlassShape = (typeof GLASS_SHAPES)[number]

export { classifyShape } from "./classify"
export { shapeEdgeMaskUri, shapeLensMapUri } from "./lens-map"
export { circleSdf, pillSdf, roundedRectSdf, squircleSdf, type Vec2 } from "./sdf"

/**
 * Closed superellipse (n = 4) path in the unit square for
 * `clip-path: path(…)` / `<clipPath clipPathUnits="objectBoundingBox">` —
 * the iOS continuous-corner silhouette. Sampled analytically at build of the
 * string (32 segments is visually exact at component scale); coordinates are
 * clamped to [0,1] so the path is valid for objectBoundingBox units.
 */
export function squirclePathD(segments = 32): string {
  const pts: string[] = []
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2
    const c = Math.cos(t)
    const s = Math.sin(t)
    // Superellipse |x|^4 + |y|^4 = 1 → x = sign(c)·|c|^(1/2), scaled to [0,1].
    const x = 0.5 + 0.5 * Math.sign(c) * Math.abs(c) ** 0.5
    const y = 0.5 + 0.5 * Math.sign(s) * Math.abs(s) ** 0.5
    const cl = (n: number): number => Math.min(1, Math.max(0, Number(n.toFixed(4))))
    pts.push(`${cl(x)} ${cl(y)}`)
  }
  return `M${pts.join(" L")} Z`
}
