/**
 * strip-geometry — the measured-layout helpers shared by the horizontal
 * "strip" controls: a row of equal-role cells with one gliding glass chip
 * riding a track behind them (Tabs today; SegmentedControl and Picker's
 * segmented presentation are the tracked follow-ups named in
 * `scripts/checks/component_loc.py`).
 *
 * Every offset here is read off the LIVE layout rather than derived from an
 * even `width / N` split, so the chip honours the bar's real padding and
 * inter-cell gaps and no length is re-encoded in JS (ADR-0003 / ADR-0025):
 * the CSS tokens stay the single source of geometry.
 *
 * A leaf module — no React, no component imports. {@link measureStrip} is the
 * only DOM-reading entry point; the other three are pure functions of the
 * {@link StripMetrics} it returns, so a host measures once per event and then
 * asks as many questions as the gesture needs.
 */

/**
 * One snapshot of a strip's live layout: the track's left edge in viewport
 * coordinates plus every cell's box, in DOM order.
 *
 * Chip offsets are expressed relative to `trackLeft` because the chip is
 * positioned inside the track, not the bar.
 */
export interface StripMetrics {
  /** Viewport x of the chip track's left edge — the offset origin. */
  readonly trackLeft: number
  /** Each cell's measured box, in DOM order. Never empty. */
  readonly rects: readonly DOMRect[]
}

/**
 * Measure a strip: the track named by `trackSelector` and every cell matching
 * `cellSelector`, both looked up inside `bar`.
 *
 * Returns `null` when the layout is unmeasurable — a detached or missing bar,
 * a missing track, no cells, or zero-width boxes (jsdom measures every element
 * as a 0×0 rect). Hosts treat `null` as "disarm the gesture": dragging is
 * skipped while tap and keyboard selection continue to work, which is what
 * keeps the unit tests meaningful without a real layout engine.
 */
export const measureStrip = (
  bar: HTMLElement | null,
  trackSelector: string,
  cellSelector: string,
): StripMetrics | null => {
  const track = bar?.querySelector<HTMLElement>(trackSelector)
  if (bar == null || track == null) return null
  const rects = Array.from(bar.querySelectorAll<HTMLElement>(cellSelector)).map((cell) => cell.getBoundingClientRect())
  const first = rects[0]
  if (first === undefined || first.width === 0) return null
  return { trackLeft: track.getBoundingClientRect().left, rects }
}

/**
 * The index of the cell under viewport x `clientX`, always a real cell: an x
 * left of the first cell falls in front of every right edge and so resolves to
 * `0`, and an x past the last matches none and resolves to the final index. A
 * finger dragged beyond either end of the bar therefore keeps selecting the end
 * cell instead of falling off the collection.
 */
export const indexAtX = (clientX: number, m: StripMetrics): number => {
  const hit = m.rects.findIndex((rect) => clientX < rect.right)
  return hit === -1 ? m.rects.length - 1 : hit
}

/**
 * The chip's resting offset for the cell at `index` — its measured left edge,
 * track-relative. An out-of-range `index` falls back to the track origin (`0`),
 * so a stale index from a mid-gesture collection change parks the chip at the
 * start rather than producing a NaN transform.
 */
export const offsetOf = (index: number, m: StripMetrics): number => (m.rects[index]?.left ?? m.trackLeft) - m.trackLeft

/**
 * The chip offset for a drag at viewport x `clientX`: the finger centred on the
 * chip, clamped so the chip never travels left of the first cell or right of
 * the last. `fallback` is returned when the metrics carry no usable end cells.
 */
export const clampDragX = (clientX: number, m: StripMetrics, fallback: number): number => {
  const first = m.rects[0]
  const last = m.rects[m.rects.length - 1]
  if (first === undefined || last === undefined) return fallback
  return Math.max(0, Math.min(last.left - m.trackLeft, clientX - m.trackLeft - first.width / 2))
}
