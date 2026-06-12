import type { GlassShape } from "./index"

/**
 * Map a surface's measured geometry to the shape preset whose lens map and
 * filter match (§24.9). This is the wiring that makes the previously-inert
 * `--lq-glass-corner-radius` measurement drive the warp: `GlassPrimitive`
 * already observes the box and its computed border-radius; classifying that
 * measurement picks the `data-glass-shape` the cascade keys the per-shape
 * filter off.
 *
 * Heuristic: a corner radius at (or beyond) half the smaller box dimension is
 * "fully rounded" — a square box is a circle, an oblong is a pill. Anything
 * less rounded renders through the rounded-rect map (the common case, free).
 * `squircle` is never *inferred* — iOS continuous corners are visually a
 * rounded rect at lens-band resolution — it is chosen explicitly via the
 * `shape` prop.
 */
export function classifyShape(width: number, height: number, cornerRadius: number): GlassShape {
  if (width <= 0 || height <= 0 || !Number.isFinite(cornerRadius)) return "rect"
  const minHalf = Math.min(width, height) / 2
  // 0.98: computed radii land a hair under the true half-extent (subpixel
  // rounding); treat near-half as fully rounded rather than demanding equality.
  if (cornerRadius >= minHalf * 0.98) {
    const aspect = width / height
    return aspect > 1.15 || aspect < 0.87 ? "pill" : "circle"
  }
  return "rect"
}
