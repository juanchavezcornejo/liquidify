/**
 * list-navigation — the pure index helpers shared by the row-based controls
 * (Picker's `menu` / `segmented` styles and the {@link Wheel} drum).
 *
 * They operate on the minimal {@link NavItem} shape (a stable `value` plus an
 * optional `disabled` flag), so any richer item model — `PickerItem`,
 * `WheelItem` — flows in structurally. Keeping them in a leaf module (no React,
 * no component imports) lets both `components/picker` and `shared/wheel` depend
 * on them without an import cycle.
 */

/** The minimal row shape the navigation helpers read. */
export interface NavItem {
  /** Stable key of the row. */
  readonly value: string
  /** When `true`, the row is skipped during keyboard navigation. */
  readonly disabled?: boolean
}

/**
 * Index of the row whose `value` matches, or -1 when absent — the control then
 * renders an empty selection rather than snapping to `items[0]` and mutating the
 * apparent value. Native `<select>` semantics.
 */
export const indexOf = (items: readonly NavItem[], value: string): number => items.findIndex((it) => it.value === value)

/**
 * Step from `from` toward `dir` (±1), skipping disabled rows, clamping at the
 * ends. Returns the next selectable index, or `from` when none lies ahead.
 */
export const stepIndex = (items: readonly NavItem[], from: number, dir: 1 | -1): number => {
  let i = from + dir
  while (i >= 0 && i < items.length) {
    if (!items[i]?.disabled) return i
    i += dir
  }
  return from
}

/**
 * First / last selectable index in a direction (for Home / End). Falls back to
 * -1 — the same not-found sentinel `indexOf` returns — when the collection is
 * empty or every item is disabled, rather than `0`: there is no selectable
 * item, so nothing should be reported as "selected". Callers that need a safe
 * render index (e.g. clamping to the first segment) apply that fallback
 * themselves at the call site, where they can see the rest of the resolution
 * (a controlled value, a seed index, …) instead of this leaf module silently
 * picking `items[0]`.
 */
export const edgeIndex = (items: readonly NavItem[], dir: 1 | -1): number => {
  const start = dir === 1 ? 0 : items.length - 1
  for (let i = start; i >= 0 && i < items.length; i += dir) {
    if (!items[i]?.disabled) return i
  }
  return -1
}

/**
 * Enabled keyboard entry point, independent of selection ownership. Preserve a
 * valid enabled selection; otherwise use the first enabled item, or -1 when
 * none exists. This never changes the selected value or emits a change.
 */
export const resolveFocusIndex = (items: readonly NavItem[], selectedValue: string): number => {
  const selectedIndex = indexOf(items, selectedValue)
  return selectedIndex >= 0 && items[selectedIndex]?.disabled !== true ? selectedIndex : edgeIndex(items, 1)
}

/**
 * The index a horizontal roving-focus `key` moves to from `from`: the arrows
 * step by one selectable item, `Home` / `End` jump to the selectable ends.
 *
 * Any other key returns `from` unchanged — the "no move" answer — so a host can
 * treat `next === from` as "not a navigation key, let it through" in one guard
 * instead of branching per key. `-1` still means "nothing selectable".
 */
export const indexForNavKey = (items: readonly NavItem[], from: number, key: string): number => {
  if (key === "ArrowRight") return stepIndex(items, from, 1)
  if (key === "ArrowLeft") return stepIndex(items, from, -1)
  if (key === "Home") return edgeIndex(items, 1)
  if (key === "End") return edgeIndex(items, -1)
  return from
}
