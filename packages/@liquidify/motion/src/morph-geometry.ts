/** Measured CSS-pixel geometry, not design-token dimensions. */
export interface MorphRect {
  x: number
  y: number
  width: number
  height: number
  radius?: number
  topRightRadius?: number
  bottomRightRadius?: number
  bottomLeftRadius?: number
}

export function collapseRect(rect: MorphRect): MorphRect {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, width: 0, height: 0 }
}

export function nearestRect(rect: MorphRect, candidates: MorphRect[]): MorphRect {
  const center = collapseRect(rect)
  return candidates.reduce((best, candidate) => {
    const distance = (r: MorphRect) => {
      const c = collapseRect(r)
      return Math.hypot(c.x - center.x, c.y - center.y)
    }
    return distance(candidate) < distance(best) ? candidate : best
  }, candidates[0] ?? rect)
}

/** Rounded surfaces plus short bezier necks. Connections persist through overlap to avoid a seam at contact. */
export function morphPath(rects: MorphRect[], spacing: number): string {
  const visible = rects.filter((r) => r.width > 0.1 && r.height > 0.1)
  const parts = visible.map(
    ({ x, y, width: w, height: h, radius, topRightRadius, bottomRightRadius, bottomLeftRadius }) => {
      const clamp = (r: number | undefined) => Math.max(0, Math.min(w / 2, h / 2, r ?? radius ?? Infinity))
      const tl = clamp(radius),
        tr = clamp(topRightRadius),
        br = clamp(bottomRightRadius),
        bl = clamp(bottomLeftRadius)
      return `M${x + tl},${y}h${w - tl - tr}a${tr},${tr} 0 0 1 ${tr},${tr}v${h - tr - br}a${br},${br} 0 0 1 ${-br},${br}h${bl + br - w}a${bl},${bl} 0 0 1 ${-bl},${-bl}v${tl + bl - h}a${tl},${tl} 0 0 1 ${tl},${-tl}Z`
    },
  )
  for (const [i, a] of visible.entries()) {
    for (const b of visible.slice(i + 1)) {
      // Rotate vertical pairs into the same local coordinate system.
      const vertical =
        Math.abs(a.y + a.height / 2 - b.y - b.height / 2) > Math.abs(a.x + a.width / 2 - b.x - b.width / 2)
      const map = (r: MorphRect): MorphRect => (vertical ? { x: r.y, y: r.x, width: r.height, height: r.width } : r)
      const [left, right] = [map(a), map(b)].sort((p, q) => p.x - q.x) as [MorphRect, MorphRect]
      const gap = right.x - (left.x + left.width)
      const cy1 = left.y + left.height / 2
      const cy2 = right.y + right.height / 2
      const radius = Math.min(left.height, right.height, left.width, right.width) / 2
      if (spacing <= 0 || gap >= spacing || Math.abs(cy1 - cy2) > radius) continue
      // Zero slope at contact and separation prevents the neck from snapping
      // as an overlapping pair becomes tangent (or the reverse).
      const proximity = Math.min(1, Math.max(0, 1 - gap / spacing))
      const reach = radius * proximity * proximity * (3 - 2 * proximity) * (vertical ? -1 : 1)
      const inset = radius - Math.sqrt(Math.max(0, radius * radius - reach * reach))
      const x1 = left.x + left.width - inset
      const x2 = right.x + inset
      if (x2 <= x1) continue // Contained surfaces need no extra connector.
      // Shorten both tangent handles smoothly as the neck narrows. Keeping
      // their length below |reach| prevents the two cubics from crossing.
      const halfSpan = (x2 - x1) / 2
      const handle = (halfSpan * Math.abs(reach)) / Math.hypot(halfSpan, reach)
      const hx = (handle * Math.abs(reach)) / radius
      const hy = ((handle * (radius - inset)) / radius) * (vertical ? -1 : 1)
      const point = (x: number, y: number) => (vertical ? `${y},${x}` : `${x},${y}`)
      // Same winding as the rounded rectangles, including rotated pairs.
      const top = `M${point(x1, cy1 - reach)}C${point(x1 + hx, cy1 - reach + hy)} ${point(x2 - hx, cy2 - reach + hy)} ${point(x2, cy2 - reach)}L${point(x2, cy2 + reach)}C${point(x2 - hx, cy2 + reach - hy)} ${point(x1 + hx, cy1 + reach - hy)} ${point(x1, cy1 + reach)}Z`
      parts.push(top)
    }
  }
  return parts.join(" ")
}
