"use client"

/**
 * Wheel — the internal multi-column drum picker (iOS `UIPickerView` /
 * `.wheel`-style `UIDatePicker`).
 *
 * A presentational, fully-controlled control: it renders 1–3 independent
 * spinning columns under ONE shared centre selection band (the "pill"), and
 * commits a change by calling the touched column's `onSelect`. It owns no
 * selection state — each column reflects its `selectedValue` prop and the
 * consumer decides what the next value is.
 *
 * Two consumers drive it:
 *   - `Picker variant="wheel"` — a single column (its `items` wrapped as one).
 *   - `DatePicker` — two columns (month · year) sharing one band.
 *
 * @remarks
 * Extracted from `picker.tsx` (LQ-721) into `shared/` so the drum can serve
 * multiple columns and a second component (`Picker` + `DatePicker`) as a shared
 * primitive — the same layer as `Thumb` / `Track` / `Card`. Geometry, colour,
 * and motion resolve through `var(--lq-picker-wheel-*)` tokens in `styles.css`
 * (ADR-0003); the CSS class prefix stays `lq-picker-wheel-*` so the picker's own
 * wheel baselines do not move.
 */

import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { edgeIndex, indexOf, type NavItem, resolveFocusIndex, stepIndex } from "./list-navigation"
import { type LabelProps, TextLabel } from "./text-label"

/** Window (ms) after the last scroll event before the centred row commits. */
const WHEEL_SETTLE_MS = 120
/** How long the `programmatic` guard suppresses scroll-commits after a glide. */
const WHEEL_GLIDE_GUARD_MS = 420
/** Same guard, shortened for an instant (non-animated) jump. */
const WHEEL_JUMP_GUARD_MS = 60
/** The Wheel renders at most this many columns (iOS caps the drum at three). */
const MAX_COLUMNS = 3

/**
 * One row of a {@link Wheel} column: a stable `value`, its visible `label`, and
 * an optional `disabled` flag. A structural superset (e.g. `PickerItem`) flows
 * in unchanged.
 */
export interface WheelItem extends NavItem {
  /** Visible row content: text or an element. */
  readonly label: ReactNode
}

/**
 * One spinning column of a {@link Wheel} — its own `items`, its own controlled
 * `selectedValue`, and its own `onSelect`. Selection, scroll geometry, and
 * keyboard are all scoped here, so columns never interfere.
 */
export interface WheelColumnSpec {
  /** The rows of this column. */
  readonly items: readonly WheelItem[]
  /** The controlled value centred in this column. */
  readonly selectedValue: string
  /** Fired with the row's value when this column commits a change. */
  readonly onSelect: (value: string) => void
  /** Accessible name for this column's listbox. */
  readonly ariaLabel?: string
  /** `aria-labelledby` for this column's listbox (alternative to `ariaLabel`). */
  readonly ariaLabelledby?: string
}

interface WheelColumnProps extends WheelColumnSpec {
  readonly labelProps?: LabelProps
  readonly disabled: boolean
  /**
   * Which of this column's inline faces meet the drum frame, so only those
   * outer edges get the extra row inset that clears the centre-band pill (the
   * gutter-facing edges stay tight). `both` is the lone-column case.
   */
  readonly edge: "start" | "end" | "both" | ""
}

/**
 * One drum. All the per-column machinery — live DOM geometry, programmatic
 * centring, the scroll-settle commit, and keyboard navigation — lives here so a
 * multi-column {@link Wheel} is just N of these side by side.
 */
function WheelColumn({
  items,
  selectedValue,
  onSelect,
  ariaLabel,
  ariaLabelledby,
  labelProps,
  disabled,
  edge,
}: WheelColumnProps): ReactElement {
  const selectedIndex = indexOf(items, selectedValue)
  const focusIndex = resolveFocusIndex(items, selectedValue)
  // Stable id base for the options, so the listbox can point its
  // aria-activedescendant at the enabled focus target (options are not Tab stops).
  const optionIdBase = useId()

  // The listbox IS the scroll drum. `viewportRef` drives scrollTop.
  const viewportRef = useRef<HTMLDivElement>(null)
  const programmatic = useRef(false)
  const settleTimer = useRef(0)
  const guardTimer = useRef(0)
  const seeded = useRef(false)
  const [settled, setSettled] = useState(0)
  // A delayed scroll request belongs to the committed options/selection, not
  // the render that happened to schedule its timer. Labels and callbacks may
  // change without cancelling a gesture; selection/availability changes do.
  const latest = useRef({ items, selectedValue, onSelect, disabled })
  const optionIdentity = JSON.stringify(items.map((item) => [item.value, Boolean(item.disabled)]))
  const previousIdentity = useRef(optionIdentity)

  // Live drum geometry, read from the DOM so the scroll math is correct no
  // matter how the spacers / margins lay out. `firstTop` is the first option's
  // offset within the scroller; `optH` the uniform row pitch; `viewport` the
  // visible drum height. Returns null under jsdom (zero layout) when there is no
  // measurable row, which makes the callers no-op safely.
  const geometry = useCallback((): { el: HTMLDivElement; firstTop: number; optH: number; viewport: number } | null => {
    const el = viewportRef.current
    const first = el?.querySelector<HTMLElement>(".lq-picker-wheel-option")
    if (el === null || first == null) return null
    const optH = first.offsetHeight
    if (optH === 0) return null
    return { el, firstTop: first.offsetTop, optH, viewport: el.clientHeight }
  }, [])

  // Nearest selectable index to `from` — a scroll may settle on a disabled row.
  const nearestEnabled = (options: readonly WheelItem[], from: number): number => {
    if (options[from] !== undefined && options[from]?.disabled !== true) return from
    for (let d = 1; d < options.length; d++) {
      const lo = options[from - d]
      if (lo !== undefined && lo.disabled !== true) return from - d
      const hi = options[from + d]
      if (hi !== undefined && hi.disabled !== true) return from + d
    }
    return -1
  }

  // Scroll the drum so option `index` seats under the centre band. First pass
  // after mount jumps (auto); later passes glide (smooth), honouring
  // prefers-reduced-motion. The `programmatic` guard suppresses the scroll
  // handler so our own scroll never re-commits a selection (no feedback loop).
  const centerTo = useCallback(
    (index: number, smooth: boolean): void => {
      const g = geometry()
      if (g === null) return
      // Seat option `index`'s centre on the drum's vertical centre.
      const target = g.firstTop + index * g.optH - (g.viewport - g.optH) / 2
      if (Math.abs(g.el.scrollTop - target) < 1) return
      const reduce =
        typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
      const animate = smooth && !reduce
      programmatic.current = true
      window.clearTimeout(guardTimer.current)
      guardTimer.current = window.setTimeout(
        () => {
          programmatic.current = false
        },
        animate ? WHEEL_GLIDE_GUARD_MS : WHEEL_JUMP_GUARD_MS,
      )
      if (typeof g.el.scrollTo === "function") {
        g.el.scrollTo({ top: target, behavior: animate ? "smooth" : "auto" })
      } else {
        g.el.scrollTop = target
      }
    },
    [geometry],
  )

  useLayoutEffect(() => {
    const previous = latest.current
    const interrupted = previous.disabled !== disabled || previousIdentity.current !== optionIdentity
    latest.current = { items, selectedValue, onSelect, disabled }
    previousIdentity.current = optionIdentity
    if (interrupted || previous.selectedValue !== selectedValue) {
      window.clearTimeout(settleTimer.current)
    }
    if (interrupted) {
      // Stop an in-flight gesture immediately; re-enabling cannot revive it.
      if (selectedIndex >= 0) centerTo(selectedIndex, false)
    }
  })

  // Reconcile after every settled request, even if the controlled owner keeps
  // the same value and therefore does not rerender. A synchronous acceptance
  // is processed in the same React batch; delayed acceptance follows its prop.
  // biome-ignore lint/correctness/useExhaustiveDependencies: settled is the request-completion signal; rejected values need reconciliation without a prop change.
  useEffect(() => {
    // No selection (value removed from items) → do not scroll to a -1 row.
    if (selectedIndex >= 0) centerTo(selectedIndex, seeded.current)
    seeded.current = true
  }, [selectedIndex, centerTo, settled])

  useEffect(
    () => () => {
      window.clearTimeout(settleTimer.current)
      window.clearTimeout(guardTimer.current)
    },
    [],
  )

  // Mouse-wheel / trackpad / touch scrolling: after the scroll settles, commit
  // the row nearest the centre band. Ignored while our own programmatic scroll
  // is in flight.
  const handleScroll = (): void => {
    if (disabled || programmatic.current) return
    window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(() => {
      const current = latest.current
      const g = geometry()
      if (current.disabled || g === null) return
      const viewportCenter = g.el.scrollTop + g.viewport / 2
      const raw = Math.round((viewportCenter - g.firstTop - g.optH / 2) / g.optH)
      const clamped = Math.max(0, Math.min(current.items.length - 1, raw))
      const next = nearestEnabled(current.items, clamped)
      const nextItem = current.items[next]
      if (nextItem !== undefined && !nextItem.disabled && nextItem.value !== current.selectedValue)
        current.onSelect(nextItem.value)
      setSettled((previous) => previous + 1)
    }, WHEEL_SETTLE_MS)
  }

  return (
    // The listbox IS the scroll drum — a scroll container is the one element the
    // browser already makes keyboard-focusable, so making it the listbox yields
    // a single, natural tab stop (no tabindex juggling). The mask lives here; the
    // shared band + focus ring live on the unmasked frame above.
    <div
      ref={viewportRef}
      role="listbox"
      data-variant="wheel"
      data-state="idle"
      data-edge={(edge === "both" ? "start end" : edge) || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      aria-activedescendant={disabled || focusIndex < 0 ? undefined : `${optionIdBase}-${focusIndex}`}
      tabIndex={disabled || focusIndex < 0 ? -1 : 0}
      className="lq-picker-wheel-viewport"
      onScroll={handleScroll}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        let next: number | null = null
        switch (e.key) {
          case "ArrowDown":
            next = stepIndex(items, focusIndex, 1)
            break
          case "ArrowUp":
            next = stepIndex(items, focusIndex, -1)
            break
          case "Home":
            next = edgeIndex(items, 1)
            break
          case "End":
            next = edgeIndex(items, -1)
            break
          default:
            return
        }
        e.preventDefault()
        if (next === null || next === selectedIndex) return
        const nextItem = items[next]
        if (nextItem !== undefined && !nextItem.disabled) onSelect(nextItem.value)
      }}
    >
      {/* Half-drum spacer so the first option can scroll up to the band. */}
      <div className="lq-picker-wheel-spacer" aria-hidden="true" />
      {items.map((item, i) => (
        <div
          key={item.value}
          id={`${optionIdBase}-${i}`}
          role="option"
          aria-selected={i === selectedIndex}
          aria-disabled={item.disabled || undefined}
          tabIndex={-1}
          className={["lq-picker-wheel-option", i === selectedIndex ? "lq-picker-wheel-option--selected" : ""]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            if (disabled || item.disabled) return
            onSelect(item.value)
          }}
          onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              if (!disabled && !item.disabled) onSelect(item.value)
            }
          }}
        >
          <TextLabel variant="body" weight="medium" color="inherit" {...labelProps}>
            {item.label}
          </TextLabel>
        </div>
      ))}
      {/* Half-drum spacer so the last option can scroll down to the band. */}
      <div className="lq-picker-wheel-spacer" aria-hidden="true" />
    </div>
  )
}

interface WheelProps {
  /**
   * The columns of the drum — 1 to {@link MAX_COLUMNS} (3). Extra columns are
   * dropped so the control never grows past the iOS three-wheel maximum.
   */
  readonly columns: readonly WheelColumnSpec[]
  readonly labelProps?: LabelProps
  readonly disabled?: boolean
  /** Group label for the composite (multi-column) drum. */
  readonly ariaLabel?: string
  readonly ariaLabelledby?: string
  /** Callback ref to the presentational frame (the consumer's handle). */
  readonly setRef?: (node: HTMLDivElement | null) => void
  readonly className?: string
}

/**
 * The drum frame. Lays 1–3 {@link WheelColumn}s in a row behind one shared
 * selection band, hosts the focus ring, and — when there is more than one column
 * — exposes the composite as an ARIA `group`. A single-column drum is just the
 * lone labelled listbox (no redundant group), so `Picker variant="wheel"` reads
 * exactly as it did before the split.
 */
export function Wheel({
  columns,
  labelProps,
  disabled = false,
  ariaLabel,
  ariaLabelledby,
  setRef,
  className,
}: WheelProps): ReactElement {
  const cols = columns.slice(0, MAX_COLUMNS)
  // A composite (≥2 columns) exposes itself as an ARIA group with the frame
  // label; a single column is just its lone labelled listbox, so the frame stays
  // a bare presentational div (no redundant group, no aria-* on a roleless div).
  const groupProps =
    cols.length > 1 ? { role: "group", "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby } : {}

  return (
    // Presentational frame: NOT scrollable and NOT masked, so it can host the
    // focus ring (a CSS mask clips an element's own outline / box-shadow) and the
    // one shared band that spans every column. The ring is drawn on
    // :has(viewport:focus-visible) — see styles.css.
    <div
      ref={setRef}
      {...groupProps}
      data-disabled={disabled || undefined}
      className={["lq-picker", "lq-picker--wheel", className].filter(Boolean).join(" ")}
    >
      {/* One selection pill, centred on the frame, spanning all columns
          (iOS UIPickerView). Frame-level + unmasked, so it stays crisp. */}
      <div className="lq-picker-wheel-band" aria-hidden="true" />
      {cols.map((c, i) => {
        // Only the frame-facing (outer) edges get the row inset that clears the
        // pill: the lone column insets both faces; the first/last inset their
        // outer face; any middle column stays tight on both gutter faces.
        const edge = cols.length === 1 ? "both" : i === 0 ? "start" : i === cols.length - 1 ? "end" : ""
        return (
          <WheelColumn
            // Columns occupy fixed structural slots (Picker: one; DatePicker:
            // month/year). Translating a name must not replace a focused drum.
            // biome-ignore lint/suspicious/noArrayIndexKey: private columns are fixed structural slots, not a reorderable item collection.
            key={i}
            {...c}
            labelProps={labelProps}
            disabled={disabled}
            edge={edge}
          />
        )
      })}
    </div>
  )
}
