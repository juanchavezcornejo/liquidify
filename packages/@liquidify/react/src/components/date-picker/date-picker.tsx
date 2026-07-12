"use client"

/**
 * DatePicker — the month-grid calendar of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `DatePicker(_:selection:)` with
 * `.datePickerStyle(.graphical)`: a header naming the visible month, a row of
 * weekday initials, and a 7-column grid of day cells, one of which may be
 * selected. Renders Apple's Liquid Glass material on its own frosted card
 * surface via the CSS/SVG glass engine (ADR-0009) — the card material is a
 * fixed engine detail the component owns, mirroring Picker's popover panel
 * and Segmented's track; there is no `material` / `perf` prop.
 *
 * DatePicker is a real interactive, controlled control (unlike
 * `Label`/`LabeledContent`/`Divider`/`Gauge`): it extends {@link ControlProps}
 * (ADR-0023) — tint-free, non-sized — and adds the value-bearing controlled
 * triad `value` / `defaultValue` / `onChange` (ADR-0015), typed `Date` rather
 * than the catalog's usual `string` (a deliberate, documented narrowing: a
 * calendar date is a continuous domain, not an enumerable option set like
 * Picker/Segmented). The displayed month (`visibleMonth`) is separate
 * internal state, never exposed as a prop: the prev/next chevrons and
 * `PageUp`/`PageDown` move it without touching `value`; selecting a day sets
 * `value`, fires `onChange`, and — only when reachable from an external
 * `value`/`defaultValue` change — syncs `visibleMonth` to match.
 *
 * Follows the W3C APG "Date Picker Dialog" grid keyboard pattern (the bare
 * calendar grid, not the popover/dialog chrome around a date field), reusing
 * the roving-tabindex + `onKeyDown` idiom from `segmented-control.tsx`: one
 * day cell carries `tabindex="0"` at a time (the selected day if visible,
 * else the first day of `visibleMonth`), arrow keys move the stop (crossing a
 * month boundary re-navigates `visibleMonth`), `Home`/`End` jump within the
 * focused week, `PageUp`/`PageDown` change month, and `Enter`/`Space` commits
 * the focused day as `value`.
 *
 * Unlike Toggle/Slider/Segmented, DatePicker binds no `useLiquidLens` — there
 * is no glass thumb/pill/band that glides. Selecting a day or moving
 * `visibleMonth` re-renders the grid's content directly; the thing that
 * repositions per interaction is the roving-tabindex focus, not a moving
 * glass element.
 *
 * @remarks
 * Spec: LQ-738. Design-driven build (the simulator-reference pipeline was
 * skipped per explicit human instruction, the same posture as Label/
 * ContextMenu) — the authoritative visual reference is a single SwiftUI
 * `.graphical` screenshot documented in `tmp/refs/date-picker/understand.md`.
 * Geometry and colour resolve entirely through `var(--lq-*)` tokens via
 * class/`data-*` selectors in `styles.css`; no raw units live in source
 * (ADR-0003). Sunday-first week order and English month/weekday names are
 * hardcoded in v1 (no locale/`firstDayOfWeek` configuration).
 *
 * @example
 * ```tsx
 * <DatePicker aria-label="Due date" value={due} onChange={setDue} />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { type AriaAttributes, type KeyboardEvent, type ReactElement, useEffect, useRef, useState } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { addDays, addMonths, buildMonthMatrix, daysInMonth, isSameDay } from "../../shared/date-math"
import { useForwardedRef } from "../../shared/merge-refs"
import "../../styles.css"
import { Wheel } from "../../shared/wheel"
import { DisclosureGroup } from "../disclosure-group/disclosure-group"
import type { PickerItem } from "../picker/picker"
import { Text } from "../text/text"

export type { ControlProps } from "../../liquid-component-props"

// Pure date-math helpers live in shared/date-math.ts (component_loc L26) and
// are re-exported here for the public/test surface (spec Acceptance criteria
// #2: "Exported for independent unit testing").
export {
  addDays,
  addMonths,
  buildMonthMatrix,
  daysInMonth,
  firstWeekday,
  isSameDay,
  startOfMonth,
} from "../../shared/date-math"

// ---------------------------------------------------------------------------
// Internal formatting — Sunday-first, English, hardcoded (spec: no
// localization in v1). Not exported: presentation detail, not date-math.
// ---------------------------------------------------------------------------

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const
const WEEKDAY_ABBR = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const

// The header's disclosed month/year wheel selectors (spec ## Anatomy). `value`
// is the month INDEX as a string ("0".."11", the `Date#getMonth()` convention)
// so it round-trips through `visible.month` via a plain `Number(next)`.
const MONTH_ITEMS: readonly PickerItem[] = MONTH_NAMES.map((name, i) => ({ value: String(i), label: name }))

// A fixed, deterministic year range for the year wheel — NOT `new Date()`-
// derived (would make the wheel depend on the run date, breaking deterministic
// snapshots). 1900–2100 (201 rows) generously brackets any realistic
// birthday/anniversary/due-date use case.
const YEAR_RANGE_START = 1900
const YEAR_RANGE_END = 2100
const YEAR_ITEMS: readonly PickerItem[] = Array.from({ length: YEAR_RANGE_END - YEAR_RANGE_START + 1 }, (_, i) => {
  const year = YEAR_RANGE_START + i
  return { value: String(year), label: String(year) }
})

const monthYearLabel = (year: number, month: number): string => `${MONTH_NAMES[month]} ${year}`
const fullDateLabel = (d: Date): string => `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`
const pad2 = (n: number): string => String(n).padStart(2, "0")
const isoDate = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
const monthOf = (d: Date): { year: number; month: number } => ({ year: d.getFullYear(), month: d.getMonth() })

/** The roving-tabindex stop: `selected` if it lies in `vm`, else `vm`'s first day. */
const rovingDay = (vm: { year: number; month: number }, selected: Date): Date =>
  vm.year === selected.getFullYear() && vm.month === selected.getMonth() ? selected : new Date(vm.year, vm.month, 1)

/**
 * Props for the {@link DatePicker} component.
 *
 * Extends {@link ControlProps} (ADR-0023) — the plain, tint-free, non-sized
 * control base (the same base Picker itself extends): no `tint` (the accent
 * is always `--lq-color-accent`), no `size` (geometry is fixed — no
 * `.controlSize` reference exercises `.graphical`), and no `material`/`perf`
 * (the frosted card material is a fixed engine detail, never a consumer
 * knob).
 *
 * @remarks
 * DatePicker renders no visible title of its own (SwiftUI hides the label in
 * `.graphical`), so an accessible name **must** be supplied via `aria-label`
 * / `aria-labelledby`.
 */
export interface DatePickerProps extends ControlProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Controlled selection. Passing this switches DatePicker to controlled
   * mode: the rendered selection always reflects this `Date` and the
   * consumer owns it via {@link DatePickerProps.onChange}. Continuous-domain
   * `Date`, not the catalog's usual `string` — a deliberate narrowing of the
   * ADR-0015 shape (see spec `## Variants`).
   */
  readonly value?: Date

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link DatePickerProps.value} is supplied).
   *
   * @defaultValue today's date at runtime
   */
  readonly defaultValue?: Date

  /**
   * Fires with the next selected `Date` whenever a day is committed —
   * `Enter`/`Space` on the focused day, or a pointer tap/click on any day
   * cell. Always called, in both controlled and uncontrolled modes. Never
   * fires for `visibleMonth` navigation (chevrons / `PageUp`/`PageDown`
   * alone).
   */
  readonly onChange?: (next: Date) => void

  /**
   * When `true`, the whole control is dimmed, `aria-disabled`/`data-disabled`
   * are set on the root, `pointer-events: none` suppresses interaction, every
   * day cell is removed from the tab order (`tabindex="-1"`), and both
   * chevron `<button>`s carry the native `disabled` attribute.
   */
  readonly disabled?: boolean

  /**
   * Visual style — a single-member, forward-compatible axis (mirrors how
   * Picker tables its multi-member `variant`). `"graphical"` (the month-grid
   * calendar) is the default and the ONLY member in v1; SwiftUI's `.compact`
   * and `.wheel` `datePickerStyle`s are Out of scope.
   *
   * @defaultValue `"graphical"`
   */
  readonly variant?: "graphical"
}

/**
 * DatePicker — the glass month-grid calendar of `\@liquidify/react`.
 *
 * Renders a `<div role="group">` (the frosted `useGlass` card surface)
 * containing a header (a `DisclosureGroup`-driven month-year label that
 * discloses two `Picker variant="wheel"` selectors for month/year + real
 * prev/next chevron `<button>`s), a `role="row"` of seven `role="columnheader"`
 * weekday cells, and a `role="grid"` of `role="row"`/`role="gridcell"` day
 * cells built from the pure {@link buildMonthMatrix} helper. No glass thumb —
 * selection and month navigation re-render the grid directly; the moving part
 * is the roving-tabindex focus.
 *
 * @param props - See {@link DatePickerProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR-0016, biome).
 * - Styling tokens-only (ADR-0003).
 * - Glass surface via `useGlass({ material: "frosted" })` — a fixed engine
 *   detail, never a consumer knob.
 *
 * @example
 * ```tsx
 * <DatePicker aria-label="Due date" value={due} onChange={setDue} />
 * ```
 */
export const DatePicker = ({
  value,
  defaultValue,
  onChange,
  disabled = false,
  variant = "graphical",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: DatePickerProps): ReactElement => {
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState<Date>(() => defaultValue ?? new Date())
  const selected = isControlled ? (value as Date) : internalValue

  const [visible, setVisible] = useState(() => monthOf(selected))
  const [focusedDay, setFocusedDay] = useState<Date>(() => rovingDay(monthOf(selected), selected))
  const [gridFocused, setGridFocused] = useState(false)

  // The month/year disclosure's open state, lifted here so the nav chevrons
  // and the day grid can UNMOUNT while it is expanded — expanded shows the
  // wheel selectors ALONE (spec ## Anatomy), with no competing prev/next
  // chevrons or calendar beneath.
  const [monthYearExpanded, setMonthYearExpanded] = useState(false)

  const [, setRootRef] = useForwardedRef<HTMLElement>(forwardedRef)
  const gridRef = useRef<HTMLDivElement>(null)
  const pendingFocusRef = useRef<string | null>(null)

  // The frosted card material is a fixed engine detail (spec ## Anatomy) —
  // never a consumer prop, mirroring Picker's popover panel.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "frosted" })

  // Sync `visibleMonth` (+ the roving stop) when a CONTROLLED `value` moves
  // outside the currently visible month from OUTSIDE the grid (spec ##
  // Interaction "visibleMonth: M → M' (sync)"). In-grid keyboard/pointer
  // selection always targets a day already inside `visible`, so this effect
  // is the only path that can desync the two.
  useEffect(() => {
    if (value === undefined) return
    const vm = monthOf(value)
    if (vm.year !== visible.year || vm.month !== visible.month) {
      setVisible(vm)
      setFocusedDay(value)
    }
  }, [value, visible.year, visible.month])

  // Move real DOM focus to the roving-tabindex cell after a keyboard-driven
  // navigation re-renders the grid (a month-boundary crossing swaps every day
  // cell's underlying Date, so the target element does not exist yet at
  // handler time) — deferred via the pending-focus ref so only an EXPLICIT
  // navigation request steals focus, never an external prop sync.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `focusedDay` is not read in the body — it is the intentional RE-RUN TRIGGER (a ref alone would not re-fire the effect when a new focus request is queued).
  useEffect(() => {
    const iso = pendingFocusRef.current
    if (iso === null) return
    pendingFocusRef.current = null
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${iso}"]`)?.focus()
  }, [focusedDay])

  const commit = (next: Date): void => {
    if (!isControlled) setInternalValue(next)
    onChange?.(next)
  }

  const selectDay = (date: Date): void => {
    if (disabled) return
    commit(date)
    setFocusedDay(date)
    pendingFocusRef.current = isoDate(date)
  }

  const moveFocusTo = (next: Date): void => {
    const vm = monthOf(next)
    if (vm.year !== visible.year || vm.month !== visible.month) setVisible(vm)
    setFocusedDay(next)
    pendingFocusRef.current = isoDate(next)
  }

  // The shared "move visibleMonth only" primitive — every navigation surface
  // (nav chevrons, the disclosed month/year wheels, and indirectly PageUp/
  // PageDown via pageMonth below) funnels through this so `value`/`onChange`
  // stay untouched and the roving-tabindex stop always lands on a day that
  // actually exists in the new `vm` (spec ## Interaction).
  const navigateToMonth = (vm: { year: number; month: number }): void => {
    setVisible(vm)
    setFocusedDay(rovingDay(vm, selected))
  }

  // No internal `disabled` guard here: both call sites are the chevron
  // `<button disabled={disabled}>`s, whose NATIVE disabled attribute already
  // fully suppresses the click (no onClick fires) in both real browsers and
  // jsdom — mirrors Toggle/DisclosureGroup, which likewise rely on the native
  // attribute rather than duplicating the check in the handler.
  const goToAdjacentMonth = (dir: 1 | -1): void => {
    navigateToMonth(monthOf(addMonths(new Date(visible.year, visible.month, 1), dir)))
  }

  // The disclosed month/year wheels (spec ## Anatomy): selecting a row
  // navigates `visibleMonth` exactly like the nav chevrons — no `value`
  // change, no `onChange` (spec ## Interaction). Each Picker is fully
  // controlled off `visible`, so it also stays in sync when the chevrons or
  // PageUp/PageDown move the month from elsewhere.
  const handleMonthChange = (next: string): void => {
    navigateToMonth({ year: visible.year, month: Number(next) })
  }

  const handleYearChange = (next: string): void => {
    navigateToMonth({ year: Number(next), month: visible.month })
  }

  const pageMonth = (dir: 1 | -1): void => {
    const day = focusedDay.getDate()
    const vm = monthOf(addMonths(new Date(visible.year, visible.month, 1), dir))
    const landed = new Date(vm.year, vm.month, Math.min(day, daysInMonth(vm.year, vm.month)))
    setVisible(vm)
    setFocusedDay(landed)
    pendingFocusRef.current = isoDate(landed)
  }

  const handleGridKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (disabled) return
    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault()
        moveFocusTo(addDays(focusedDay, -1))
        return
      case "ArrowRight":
        e.preventDefault()
        moveFocusTo(addDays(focusedDay, 1))
        return
      case "ArrowUp":
        e.preventDefault()
        moveFocusTo(addDays(focusedDay, -7))
        return
      case "ArrowDown":
        e.preventDefault()
        moveFocusTo(addDays(focusedDay, 7))
        return
      case "Home":
        e.preventDefault()
        moveFocusTo(addDays(focusedDay, -focusedDay.getDay()))
        return
      case "End":
        e.preventDefault()
        moveFocusTo(addDays(focusedDay, 6 - focusedDay.getDay()))
        return
      case "PageUp":
        e.preventDefault()
        pageMonth(-1)
        return
      case "PageDown":
        e.preventDefault()
        pageMonth(1)
        return
      case "Enter":
      case " ":
        e.preventDefault()
        selectDay(focusedDay)
        return
      default:
        return
    }
  }

  const matrix = buildMonthMatrix(visible.year, visible.month)
  const today = new Date()
  const headerLabel = monthYearLabel(visible.year, visible.month)

  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled calendar card is a WAI-ARIA group, not a native landmark/form element.
    <div
      {...glassAttrs}
      ref={setRootRef}
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      data-variant={variant}
      data-state={gridFocused ? "focused" : "idle"}
      className={["lq-date-picker", glassClassName].filter(Boolean).join(" ")}
    >
      <div className="lq-date-picker-header">
        {/* Month/year disclosure (spec ## Anatomy): a real DisclosureGroup, not
            a glyph. Controlled off `monthYearExpanded` (lifted here so the nav
            chevrons + grid can unmount while it is open). DisclosureGroup's own
            defaults already give the label headline/bold/primary and the
            chevron an accent tint — no per-instance overrides needed. */}
        <DisclosureGroup
          label={headerLabel}
          expanded={monthYearExpanded}
          onExpandedChange={setMonthYearExpanded}
          disabled={disabled}
          animated={false}
        >
          {/* One two-column wheel (month · year) under a single shared band,
              controlled off `visible` (stays in sync with nav-chevron /
              PageUp/PageDown moves too). Selecting a row navigates visibleMonth
              only (spec ## Interaction) — never value/onChange. */}
          <div className="lq-date-picker-monthyear">
            <Wheel
              ariaLabel="Month and year"
              disabled={disabled}
              columns={[
                {
                  ariaLabel: "Month",
                  items: MONTH_ITEMS,
                  selectedValue: String(visible.month),
                  onSelect: handleMonthChange,
                },
                {
                  ariaLabel: "Year",
                  items: YEAR_ITEMS,
                  selectedValue: String(visible.year),
                  onSelect: handleYearChange,
                },
              ]}
            />
          </div>
        </DisclosureGroup>
        {/* Prev/next chevrons only page the day grid — they belong to the grid
            view, so they unmount alongside it when the month/year wheel is
            disclosed (spec ## Anatomy: expanded shows the wheel alone). */}
        {monthYearExpanded ? null : (
          <div className="lq-date-picker-nav">
            <button
              type="button"
              className="lq-date-picker-chevron"
              aria-label="Previous month"
              disabled={disabled}
              onClick={() => goToAdjacentMonth(-1)}
            >
              <Icon name="chevron-left" />
            </button>
            <button
              type="button"
              className="lq-date-picker-chevron"
              aria-label="Next month"
              disabled={disabled}
              onClick={() => goToAdjacentMonth(1)}
            >
              <Icon name="chevron-right" />
            </button>
          </div>
        )}
      </div>

      {/* The calendar grid unmounts while the month/year wheel is disclosed —
          expanded shows the wheel ALONE (spec ## Anatomy). */}
      {monthYearExpanded ? null : (
        // biome-ignore lint/a11y/useSemanticElements: the calendar is a CSS-grid layout, not tabular data — role="grid" on a plain <div> is the WAI-ARIA APG date-picker grid pattern (spec ## Accessibility), not a native <table> (mirrors Card/Form/Gauge's role-on-<div> precedent).
        <div
          ref={gridRef}
          role="grid"
          aria-label={headerLabel}
          className="lq-date-picker-grid"
          onKeyDown={handleGridKeyDown}
          onFocus={() => setGridFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGridFocused(false)
          }}
        >
          {/* biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements: the weekday LABEL row is intentionally never focusable (it names columns, it is not a data row) — role="row" on a plain <div>, not a native <tr>, matching the grid root's own div+role choice. */}
          <div role="row" className="lq-date-picker-weekdays">
            {WEEKDAY_ABBR.map((abbr, i) => (
              // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements: a column-header LABEL is never a roving-tabindex stop (only day gridcells are, spec ## Accessibility) — role="columnheader" on a plain <div>, not a native <th>.
              <div key={abbr} role="columnheader" aria-label={WEEKDAY_NAMES[i]} className="lq-date-picker-weekday">
                <Text variant="caption" color="secondary" transform="uppercase">
                  {abbr}
                </Text>
              </div>
            ))}
          </div>
          {matrix.map((week, wi) => {
            // A week with no in-month day at all (the 6th row pads out short
            // months, e.g. September 2021) exposes NO accessible row children —
            // every cell is aria-hidden — so it must not claim role="row"
            // either (axe aria-required-children): a row-less div still holds
            // the geometry, but carries no ARIA row semantics. `role` is a
            // dynamic ternary here (never a literal "row"), which is also why
            // biome's useSemanticElements/useFocusableInteractive do not fire
            // on this element the way they do on the literal-role rows above.
            const hasRealDay = week.some((d) => d !== null)
            return (
              <div
                role={hasRealDay ? "row" : undefined}
                aria-hidden={hasRealDay ? undefined : true}
                // biome-ignore lint/suspicious/noArrayIndexKey: the fixed 6-row grid never reorders — a row's position IS its identity for the lifetime of one visibleMonth render.
                key={wi}
                className="lq-date-picker-week"
              >
                {week.map((date, di) => {
                  if (date === null) {
                    return (
                      // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements lint/suspicious/noArrayIndexKey: an empty pad cell carries NO tabindex at all — never a roving-tabindex stop (spec ## Accessibility) — role="gridcell" on a plain <div>, not a native <td>; its position in the fixed 6×7 grid is its stable identity.
                      <div key={di} role="gridcell" aria-hidden="true" className="lq-date-picker-pad" />
                    )
                  }
                  const isSelected = isSameDay(date, selected)
                  const isRoving = isSameDay(date, focusedDay)
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter/Space activation is handled by the GRID's delegated onKeyDown (the roving-tabindex + onKeyDown idiom from segmented-control.tsx), not a per-cell handler.
                    // biome-ignore lint/a11y/useSemanticElements: role="gridcell" on a plain <div>, not a native <td> — mirrors the grid/row/columnheader div+role choices above.
                    <div
                      key={isoDate(date)}
                      role="gridcell"
                      tabIndex={disabled ? -1 : isRoving ? 0 : -1}
                      aria-selected={isSelected}
                      aria-label={fullDateLabel(date)}
                      data-date={isoDate(date)}
                      data-selected={isSelected || undefined}
                      data-today={isSameDay(date, today) || undefined}
                      className="lq-date-picker-day"
                      onClick={() => selectDay(date)}
                    >
                      <Text variant="body" color="primary">
                        {date.getDate()}
                      </Text>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

DatePicker.displayName = "DatePicker"
