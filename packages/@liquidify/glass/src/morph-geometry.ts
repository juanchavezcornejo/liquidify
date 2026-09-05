/** Measured CSS-pixel geometry, not design-token dimensions. */
export interface MorphRect {
  x: number
  y: number
  width: number
  height: number
  radius?: number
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

/** Rounded surfaces plus short bezier necks. Only nearby, non-overlapping peers connect. */
export function morphPath(rects: MorphRect[], spacing: number): string {
  const visible = rects.filter((r) => r.width > 0.1 && r.height > 0.1)
  const parts = visible.map(({ x, y, width: w, height: h, radius }) => {
    const r = Math.max(0.01, Math.min(w / 2, h / 2, radius ?? Infinity))
    return `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${2 * r - w}a${r},${r} 0 0 1 ${-r},${-r}v${2 * r - h}a${r},${r} 0 0 1 ${r},${-r}Z`
  })
  for (const [i, a] of visible.entries()) {
    for (const b of visible.slice(i + 1)) {
      // Rotate vertical pairs into the same local coordinate system.
      const vertical = Math.abs(a.y - b.y) > Math.abs(a.x - b.x)
      const map = (r: MorphRect): MorphRect => (vertical ? { x: r.y, y: r.x, width: r.height, height: r.width } : r)
      const [left, right] = [map(a), map(b)].sort((p, q) => p.x - q.x) as [MorphRect, MorphRect]
      const gap = right.x - (left.x + left.width)
      const cy1 = left.y + left.height / 2
      const cy2 = right.y + right.height / 2
      const radius = Math.min(left.height, right.height, left.width, right.width) / 2
      if (gap < 0 || spacing <= 0 || gap >= spacing || Math.abs(cy1 - cy2) > radius) continue
      const reach = radius * (1 - gap / spacing) * (vertical ? -1 : 1)
      const inset = radius - Math.sqrt(Math.max(0, radius * radius - reach * reach))
      const x1 = left.x + left.width - inset
      const x2 = right.x + inset
      const handle = (x2 - x1) / 2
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
