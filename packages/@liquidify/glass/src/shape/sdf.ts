/**
 * Signed-distance functions for the shape system (§24.9, LQ-513).
 *
 * The SDF is the analytic description of a surface's silhouette in the unit
 * square: negative inside, zero on the rim, positive outside. It is a
 * *generator input* — the lens-map builder derives the warp band from it —
 * and never a GPU shader (D2, ADR-0011). All functions are pure math, so the
 * generator contract is unit-testable without a DOM.
 */

/** A point in map space (the unit square, `[0,1] × [0,1]`). */
export type Vec2 = readonly [number, number]

/** Distance from `p` to a circle of radius `r` centred in the unit square. */
export function circleSdf(p: Vec2, r: number): number {
  const dx = p[0] - 0.5
  const dy = p[1] - 0.5
  return Math.hypot(dx, dy) - r
}

/**
 * Distance from `p` to a rounded rectangle centred in the unit square with
 * half-extents `half` and corner radius `r` (the classic 2D rounded-box SDF:
 * shrink the box by `r`, take the box distance, then inflate by `r`).
 */
export function roundedRectSdf(p: Vec2, half: Vec2, r: number): number {
  const qx = Math.abs(p[0] - 0.5) - (half[0] - r)
  const qy = Math.abs(p[1] - 0.5) - (half[1] - r)
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  const inside = Math.min(Math.max(qx, qy), 0)
  return outside + inside - r
}

/**
 * Distance to a pill (stadium): a rounded rectangle whose corner radius is
 * pinned to the smaller half-extent, so the short ends are full semicircular
 * caps.
 */
export function pillSdf(p: Vec2, half: Vec2): number {
  return roundedRectSdf(p, half, Math.min(half[0], half[1]))
}

/**
 * Approximate distance to an iOS-style squircle — the superellipse
 * `|x/a|⁴ + |y/b|⁴ = 1`. A superellipse has no closed-form SDF; the implicit
 * field `f⁰·²⁵ − 1` scaled by the mean half-extent is a monotone distance
 * proxy with the correct sign and a near-zero rim, which is all the
 * generator and its tests need.
 */
export function squircleSdf(p: Vec2, half: Vec2): number {
  const x = (p[0] - 0.5) / half[0]
  const y = (p[1] - 0.5) / half[1]
  const f = x ** 4 + y ** 4
  const mean = (half[0] + half[1]) / 2
  return (f ** 0.25 - 1) * mean
}
