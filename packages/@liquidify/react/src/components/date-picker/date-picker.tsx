"use client"

/**
 * DatePicker — the month-grid calendar of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `DatePicker(_:selection:)` with
 * `.datePickerStyle(.graphical)`: a header naming the visible month, a row of
 * weekday initials, and a 7-column grid of day cells, one of which may be
 * selected. Renders Apple's Liquid Glass on its own frosted card via the
 * CSS/SVG engine (ADR-0009) — a fixed engine detail (no `material`/`perf`).
 *
 * It extends {@link ControlProps}`<HTMLDivElement>` (ADR-0023; charter §4 — the
 * root is a `<div role="group">`, so `ref` is the concrete `HTMLDivElement`)
 * and routes the controlled triad `value` / `defaultValue` / `onChange`
 * (ADR-0015) through the shared {@link useControllableState} machine, typed
 * `Date` rather than the catalog's usual `string` (a documented narrowing).
 * `visibleMonth` is separate internal state (never a prop): chevrons and
 * `PageUp`/`PageDown` move it without touching `value`; any external
 * `value`/`defaultValue` change syncs it and the roving-tabindex stop.
 *
 * The header's month/year disclosure is the calendar body's **mode switch**, as
 * in iOS `.graphical`: collapsed (the default) the card shows the month view —
 * the weekday row, the day grid, and the prev/next chevrons; expanded it shows
 * the full-width month · year wheel INSTEAD, with the grid and chevrons
 * unmounted. That swap is why `monthYearExpanded` is DatePicker's own state
 * driving a controlled `DisclosureGroup`, not state the disclosure keeps private.
 *
 * Follows the W3C APG "Date Picker Dialog" grid keyboard pattern, reusing the
 * roving-tabindex + `onKeyDown` idiom from `segmented-control.tsx`: one day
 * cell is `tabindex="0"` at a time, arrows move the stop, `Home`/`End` jump
 * within the week, `PageUp`/`PageDown` page months, `Enter`/`Space` commits. No
 * `useLiquidLens` — the moving part is focus, not a glass element.
 *
 * @remarks
 * Spec: LQ-738 (Phase 3 migration: LQ-747). Design-driven build; tokens-only
 * (ADR-0003). Month/weekday names and day numerals localize through `Intl`
 * (`locale` / `firstDayOfWeek` / `calendar`); with all three omitted the output
 * is the historic `en-US` / Sunday-first calendar.
 */
import { useGlass } from "@liquidify/glass"
import { type AriaAttributes, type KeyboardEvent, type ReactElement, useEffect, useMemo, useRef, useState } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { calendarFocus, isoDate } from "../../shared/calendar-focus"
import { type DatePickerFormatters, resolveCalendarFormat } from "../../shared/calendar-format"
import { resolveCalendarKey } from "../../shared/calendar-keys"
import { addMonths, buildMonthMatrix, daysInMonth, isSameDay, isValidDate } from "../../shared/date-math"
import { useForwardedRef } from "../../shared/merge-refs"
import type { LabelProps } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Wheel } from "../../shared/wheel"
import { DisclosureGroup } from "../disclosure-group/disclosure-group"
import type { PickerItem } from "../picker/picker"
import { Text } from "../text/text"

export type { ControlProps } from "../../liquid-component-props"
export type { DatePickerFormatters } from "../../shared/calendar-format"

// Pure date-math helpers are re-exported from shared/date-math.ts for public use and independent tests.
export {
  addDays,
  addMonths,
  buildMonthMatrix,
  daysInMonth,
  firstWeekday,
  isSameDay,
  startOfMonth,
} from "../../shared/date-math"

// Deterministic year-wheel bounds avoid deriving an SSR-sensitive range from today's date.
const YEAR_RANGE_START = 1900
const YEAR_RANGE_END = 2100

const monthOf = (d: Date): { year: number; month: number } => ({ year: d.getFullYear(), month: d.getMonth() })

// Invalid dates fall back to the default without corrupting calendar arithmetic.
const sanitize = (d: Date | undefined): Date | undefined => (d !== undefined && isValidDate(d) ? d : undefined)

/** Caller-owned action names; omitted fields retain the existing English text. */
export interface DatePickerLabels {
  readonly previousMonth?: string
  readonly nextMonth?: string
  readonly monthAndYear?: string
  readonly month?: string
  readonly year?: string
}

/**
 * Props for the {@link DatePicker} component.
 *
 * Extends {@link ControlProps}`<HTMLDivElement>` (ADR-0023; charter §4) — the
 * plain, tint-free, non-sized control base, narrowed to the concrete
 * `role="group"` root: no `tint`, no `size`, no `material`/`perf` (the frosted
 * card material is a fixed engine detail).
 *
 * @remarks
 * `.graphical` renders no visible title, so an accessible name **must** be
 * supplied via `aria-label` / `aria-labelledby`.
 */
export interface DatePickerProps
  extends ControlProps<HTMLDivElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Controlled selection. Passing this switches DatePicker to controlled mode
   * (consumer owns it via {@link DatePickerProps.onChange}). Continuous-domain
   * `Date`, not the catalog's usual `string` — a documented narrowing of the
   * ADR-0015 shape. An Invalid Date is rejected (dev warning) and the control
   * falls back to its deterministic default.
   */
  readonly value?: Date

  /**
   * Uncontrolled seed (ignored once {@link DatePickerProps.value} is supplied).
   * For deterministic SSR, supply this; otherwise the seed resolves to the
   * client's "today" at mount.
   *
   * @defaultValue today's date, resolved once at mount
   */
  readonly defaultValue?: Date

  /**
   * Fires with the next selected `Date` whenever a day is committed
   * (`Enter`/`Space` or tap/click), in both modes. Never fires for
   * `visibleMonth` navigation, nor for a disabled or out-of-`[min,max]` day.
   */
  readonly onChange?: (next: Date) => void

  /**
   * Earliest selectable day (inclusive). Days before `min` are `aria-disabled`
   * + `data-disabled`, non-selectable, and excluded from the roving tabindex;
   * `min`'s year lowers the year wheel's range. Invalid → ignored (dev warning).
   * The web analogue of `DatePicker(_:in:)`'s lower bound.
   */
  readonly min?: Date

  /**
   * Latest selectable day (inclusive) — the upper-bound counterpart of
   * {@link DatePickerProps.min}; `max`'s year raises the year wheel's range.
   */
  readonly max?: Date

  /**
   * BCP-47 locale for `Intl` month/weekday names and day numerals. Omitting it
   * reproduces the historic `en-US` output exactly.
   *
   * @defaultValue `"en-US"`
   */
  readonly locale?: string

  /**
   * First weekday column, `0` (Sunday) … `6` (Saturday) — reorders the weekday
   * headers and the leading-pad offset. When omitted, derived from `locale`
   * (`Intl.Locale#getWeekInfo`), else `0`. The analogue of `Calendar.firstWeekday`.
   *
   * @defaultValue derived from `locale`, else `0` (Sunday)
   */
  readonly firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6

  /**
   * `Intl` calendar id for name/numeral formatting only (the grid stays
   * Gregorian in v1; alternate-calendar arithmetic is out of scope). Complete
   * accessible day labels use the requested Intl calendar. Visible cells and
   * month/year wheel navigation retain Gregorian dates; this does not provide
   * alternate-calendar navigation. When
   * omitted, derived from `locale`, else `"gregory"`.
   *
   * @defaultValue derived from `locale`, else `"gregory"`
   */
  readonly calendar?: string

  /**
   * Per-instance typography overrides for the header's month-year label,
   * threaded verbatim into the internal `DisclosureGroup`'s own `labelProps`
   * (ADR-0028). Omitted → DisclosureGroup's headline/bold/primary defaults.
   */
  readonly labelProps?: LabelProps

  /**
   * Caller-owned navigation and month/year action names. Date names and numerals
   * still follow locale/calendar; omitted action names retain English defaults.
   */
  readonly labels?: DatePickerLabels

  /** Optional date-text callbacks. Omitted slots use locale/calendar. Date arguments are defensive copies; callbacks do not change Gregorian navigation or selection. */
  readonly formatters?: DatePickerFormatters

  /**
   * When `true`, dims the control, sets `aria-disabled`/`data-disabled` on the
   * root, removes every day cell from the tab order, and natively disables both
   * chevron `<button>`s.
   */
  readonly disabled?: boolean

  /**
   * Visual style — a single-member, forward-compatible axis. `"graphical"` is
   * the default and only member in v1; `.compact`/`.wheel` are Out of scope.
   *
   * @defaultValue `"graphical"`
   */
  readonly variant?: "graphical"
}

/**
 * DatePicker — the glass month-grid calendar of `\@liquidify/react`.
 *
 * Renders a `<div role="group">` (the frosted `useGlass` card) with a
 * `DisclosureGroup`-driven month-year header (disclosing two `Picker wheel`
 * selectors) + prev/next chevron `<button>`s, a `role="row"` of seven
 * `role="columnheader"` weekday cells, and a `role="grid"` of `role="gridcell"`
 * day cells from the pure {@link buildMonthMatrix} helper.
 *
 * @param props - See {@link DatePickerProps}.
 *
 * @example
 * ```tsx
 * <DatePicker aria-label="Due date" value={due} onChange={setDue} />
 * ```
 */
export const DatePicker = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const DatePicker = ({
    value,
    defaultValue,
    onChange,
    min: minProp,
    max: maxProp,
    locale,
    firstDayOfWeek,
    calendar,
    labelProps,
    labels,
    formatters,
    disabled = false,
    variant = "graphical",
    className,
    ref: forwardedRef,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
  }: DatePickerProps): ReactElement => {
    const safeValue = sanitize(value)
    const safeDefault = sanitize(defaultValue)
    const min = sanitize(minProp)
    const max = sanitize(maxProp)

    // "today" is resolved ONCE per mount (stable seed + data-today marker), never
    // recomputed per render — so an uncontrolled default never drifts and SSR is
    // deterministic with a supplied `defaultValue`.
    const todayRef = useRef<Date | null>(null)
    if (todayRef.current === null) todayRef.current = new Date()
    const today = todayRef.current

    // Re-selecting a day is an intentional commitment, so equality never suppresses callbacks.
    const [selected, requestSelect] = useControllableState<Date>({
      value: safeValue,
      defaultValue: safeDefault ?? today,
      onChange,
      shouldNotify: () => true,
      componentName: "DatePicker",
      propName: "value",
    })
    const isControlled = safeValue !== undefined

    const { outOfRange, rovingDay, clampDay } = calendarFocus(min, max)

    const [visible, setVisible] = useState(() => monthOf(selected))
    const [focusedDay, setFocusedDay] = useState<Date>(() => rovingDay(monthOf(selected), selected))
    const [gridFocused, setGridFocused] = useState(false)
    // The month/year disclosure is MODAL over the calendar body (iOS
    // `.graphical`): while expanded, the wheel REPLACES the day grid and the
    // prev/next nav, so DatePicker owns the flag rather than letting
    // DisclosureGroup keep it private.
    const [monthYearExpanded, setMonthYearExpanded] = useState(false)

    const [rootRef, setRootRef] = useForwardedRef<HTMLDivElement>(forwardedRef)
    const gridRef = useRef<HTMLDivElement>(null)
    const pendingFocusRef = useRef<string | null>(null)

    const format = useMemo(
      () => resolveCalendarFormat({ locale, firstDayOfWeek, calendar, formatters }),
      [locale, firstDayOfWeek, calendar, formatters],
    )

    // The frosted card material is a fixed engine detail, never a consumer prop.
    const {
      props: { className: glassClassName, ...glassAttrs },
    } = useGlass({ className, material: "frosted" })

    // Dev-only: warn on an Invalid Date so the silent fall-back is a diagnosed
    // choice. `error` read off `console` at call time keeps test spies observable.
    useEffect(() => {
      if (process.env.NODE_ENV === "production") return
      for (const [name, raw] of [
        ["value", value],
        ["defaultValue", defaultValue],
        ["min", minProp],
        ["max", maxProp],
      ] as const) {
        if (raw !== undefined && !isValidDate(raw)) {
          const { error: reportInvalid } = console
          reportInvalid(`DatePicker: the \`${name}\` prop is an invalid Date and was ignored.`)
        }
      }
    }, [value, defaultValue, minProp, maxProp])

    // External controlled changes repair the visible month and roving stop; browsing stays independent.
    const selectedKey = `${selected.getFullYear()}-${selected.getMonth()}-${selected.getDate()}`
    const prevSelectedKeyRef = useRef(selectedKey)
    useEffect(() => {
      if (!isControlled) {
        prevSelectedKeyRef.current = selectedKey
        return
      }
      if (prevSelectedKeyRef.current === selectedKey) return
      prevSelectedKeyRef.current = selectedKey
      const vm = monthOf(selected)
      setVisible((cur) => (cur.year === vm.year && cur.month === vm.month ? cur : vm))
      setFocusedDay(selected)
    }, [isControlled, selectedKey, selected])

    const visibleFocus =
      focusedDay.getFullYear() === visible.year && focusedDay.getMonth() === visible.month && !outOfRange(focusedDay)
        ? focusedDay
        : rovingDay(visible, selected)
    const focusKey = isoDate(visibleFocus)
    const focusUnavailable = outOfRange(visibleFocus)
    // One effect owns DOM focus. Repair and queued navigation can never race to
    // focus different cells; only an enabled roving target is eligible.
    useEffect(() => {
      const pending = pendingFocusRef.current
      pendingFocusRef.current = null
      if (disabled) return
      const grid = gridRef.current
      const ownsFocus = grid?.contains(document.activeElement) ?? false
      if (!isSameDay(visibleFocus, focusedDay)) setFocusedDay(visibleFocus)
      if (!ownsFocus && pending === null) return
      if (focusUnavailable) {
        if (ownsFocus) rootRef.current?.querySelector<HTMLElement>(".lq-disclosure-group-header")?.focus()
        return
      }
      const target = grid?.querySelector<HTMLElement>(`[data-date="${focusKey}"]:not([aria-disabled="true"])`)
      target?.focus()
      target?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
    }, [focusKey, focusedDay, visibleFocus, disabled, focusUnavailable, rootRef])

    const selectDay = (date: Date): void => {
      if (disabled || outOfRange(date)) return
      requestSelect(date)
      setFocusedDay(date)
      pendingFocusRef.current = isoDate(date)
    }

    const moveFocusTo = (next: Date): void => {
      const bounded = clampDay(next)
      if (bounded === null) return
      const vm = monthOf(bounded)
      if (vm.year !== visible.year || vm.month !== visible.month) setVisible(vm)
      setFocusedDay(bounded)
      pendingFocusRef.current = isoDate(bounded)
    }

    // The shared "move visibleMonth only" primitive — every navigation surface
    // (chevrons, the month/year wheels, PageUp/PageDown) funnels through this so
    // `value`/`onChange` stay untouched and the roving stop lands on a day that
    // exists (and is in range) in the new `vm` (spec ## Interaction).
    const navigateToMonth = (vm: { year: number; month: number }): void => {
      setVisible(vm)
      setFocusedDay(rovingDay(vm, selected))
    }

    // No internal `disabled` guard: both call sites are chevron `<button
    // disabled={disabled}>`s whose native disabled attribute already suppresses
    // the click (mirrors Toggle/DisclosureGroup).
    const goToAdjacentMonth = (dir: 1 | -1): void => {
      navigateToMonth(monthOf(addMonths(new Date(visible.year, visible.month, 1), dir)))
    }

    // The disclosed month/year wheels navigate `visibleMonth` like the chevrons —
    // no `value`/`onChange`. Each Picker is controlled off `visible`, so it stays
    // in sync when the chevrons or PageUp/PageDown move the month elsewhere.
    const handleMonthChange = (next: string): void => {
      navigateToMonth({ year: visible.year, month: Number(next) })
    }

    const handleYearChange = (next: string): void => {
      navigateToMonth({ year: Number(next), month: visible.month })
    }

    const pageMonth = (dir: 1 | -1, current: Date): void => {
      const day = current.getDate()
      const vm = monthOf(addMonths(new Date(visible.year, visible.month, 1), dir))
      const landed = new Date(vm.year, vm.month, Math.min(day, daysInMonth(vm.year, vm.month)))
      moveFocusTo(landed)
    }

    // The key map itself is pure data (shared/calendar-keys); this handler owns
    // only the stateful half — an unmapped key is never consumed, so it stays the
    // platform's (spec ## Interaction).
    const handleGridKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
      if (disabled) return
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-date]")
      if (!target || !e.currentTarget.contains(target) || target.getAttribute("aria-disabled") === "true") return
      const current = matrix.flat().find((day) => day !== null && isoDate(day) === target.dataset.date)
      if (!current || outOfRange(current)) return
      const action = resolveCalendarKey(e.key, current, format.firstDayOfWeek)
      if (action === null) return
      e.preventDefault()
      if (action.kind === "move") moveFocusTo(action.date)
      else if (action.kind === "page") pageMonth(action.direction, current)
      else if (document.activeElement === target) selectDay(current)
    }

    const monthItems = useMemo<readonly PickerItem[]>(
      () => Array.from({ length: 12 }, (_, i) => ({ value: String(i), label: format.monthName(i, visible.year) })),
      [format, visible.year],
    )
    const yearItems = useMemo<readonly PickerItem[]>(() => {
      const start = min !== undefined ? min.getFullYear() : YEAR_RANGE_START
      const end = max !== undefined ? max.getFullYear() : YEAR_RANGE_END
      return Array.from({ length: Math.max(0, end - start) + 1 }, (_, i) => {
        const year = start + i
        return { value: String(year), label: format.yearLabel(year) }
      })
    }, [format, min, max])

    const weekdayOrder = Array.from({ length: 7 }, (_, i) => (format.firstDayOfWeek + i) % 7)
    const matrix = buildMonthMatrix(visible.year, visible.month, format.firstDayOfWeek)
    const headerLabel = format.monthYearLabel(visible.year, visible.month)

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
        data-expanded={monthYearExpanded || undefined}
        data-state={gridFocused ? "focused" : "idle"}
        className={["lq-date-picker", glassClassName].filter(Boolean).join(" ")}
      >
        <div className="lq-date-picker-content">
          <div className="lq-date-picker-header">
            {/* Month/year disclosure: a real DisclosureGroup, controlled off this
            component's `monthYearExpanded` (the wheel REPLACES the calendar body,
            so DatePicker has to know the flag rather than leaving it private).
            `labelProps` threads consumer header typography into its own seam. */}
            <DisclosureGroup
              label={headerLabel}
              labelProps={labelProps}
              expanded={monthYearExpanded}
              onExpandedChange={setMonthYearExpanded}
              disabled={disabled}
              animated={false}
            >
              {/* Two-column wheel (month · year), controlled off `visible`. Selecting
              a row navigates visibleMonth only. Year range derives from [min,max]. */}
              <div className="lq-date-picker-monthyear">
                <Wheel
                  ariaLabel={labels?.monthAndYear ?? "Month and year"}
                  disabled={disabled}
                  columns={[
                    {
                      ariaLabel: labels?.month ?? "Month",
                      items: monthItems,
                      selectedValue: String(visible.month),
                      onSelect: handleMonthChange,
                    },
                    {
                      ariaLabel: labels?.year ?? "Year",
                      items: yearItems,
                      selectedValue: String(visible.year),
                      onSelect: handleYearChange,
                    },
                  ]}
                />
              </div>
            </DisclosureGroup>
            {/* Prev/next chevrons page the day grid — they belong to the day grid, so
            they unmount with it while the month/year wheel is showing (and the
            disclosure then owns the header's full width). */}
            {monthYearExpanded ? null : (
              <div className="lq-date-picker-nav">
                <button
                  type="button"
                  className="lq-date-picker-chevron"
                  aria-label={labels?.previousMonth ?? "Previous month"}
                  disabled={disabled}
                  onClick={() => goToAdjacentMonth(-1)}
                >
                  <Icon name="chevron-left" />
                </button>
                <button
                  type="button"
                  className="lq-date-picker-chevron"
                  aria-label={labels?.nextMonth ?? "Next month"}
                  disabled={disabled}
                  onClick={() => goToAdjacentMonth(1)}
                >
                  <Icon name="chevron-right" />
                </button>
              </div>
            )}
          </div>

          {monthYearExpanded ? null : (
            /* biome-ignore lint/a11y/useSemanticElements: the calendar is a CSS-grid layout, not tabular data — role="grid" on a plain <div> is the WAI-ARIA APG date-picker grid pattern (spec ## Accessibility), not a native <table> (mirrors Card/Form/Gauge's role-on-<div> precedent). */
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
                {weekdayOrder.map((weekday) => (
                  // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements: a column-header LABEL is never a roving-tabindex stop (only day gridcells are, spec ## Accessibility) — role="columnheader" on a plain <div>, not a native <th>.
                  <div
                    key={weekday}
                    role="columnheader"
                    aria-label={format.weekdayLong(weekday)}
                    className="lq-date-picker-weekday"
                  >
                    <Text variant="caption" color="primary">
                      {format.weekdayAbbr(weekday)}
                    </Text>
                  </div>
                ))}
              </div>
              {matrix.map((week, wi) => {
                // An all-pad week (the 6th row of a short month) exposes no accessible
                // row children, so it must not claim role="row" either (axe
                // aria-required-children): a row-less div holds only the geometry.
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
                      const isRoving = isSameDay(date, visibleFocus)
                      const isOutOfRange = outOfRange(date)
                      return (
                        // biome-ignore lint/a11y/useKeyWithClickEvents: Enter/Space activation is handled by the GRID's delegated onKeyDown (the roving-tabindex + onKeyDown idiom from segmented-control.tsx), not a per-cell handler.
                        // biome-ignore lint/a11y/useSemanticElements: role="gridcell" on a plain <div>, not a native <td> — mirrors the grid/row/columnheader div+role choices above.
                        <div
                          key={isoDate(date)}
                          role="gridcell"
                          tabIndex={disabled || isOutOfRange ? -1 : isRoving ? 0 : -1}
                          aria-selected={isSelected}
                          aria-disabled={isOutOfRange || undefined}
                          aria-label={format.fullDateLabel(date)}
                          data-date={isoDate(date)}
                          data-selected={isSelected || undefined}
                          data-disabled={isOutOfRange || undefined}
                          data-today={isSameDay(date, today) || undefined}
                          className="lq-date-picker-day"
                          onClick={() => selectDay(date)}
                        >
                          <Text variant="body" color={isOutOfRange ? "tertiary" : "primary"}>
                            {format.dayLabel(date)}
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
      </div>
    )
  }
  return Object.assign(DatePicker, { displayName: "DatePicker" })
})()
