/**
 * Failing-first unit suite for the DatePicker component (LQ-738).
 *
 * Tests are derived from spec.md and the W3C APG "Date Picker Dialog" grid
 * keyboard pattern. Every test is RED before the implementation lands.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace `commit(date)` with a no-op inside
 * `selectDay` (date-picker.tsx) — the "clicking a day fires onChange with
 * that exact date" test goes red. Verified red, then reverted; probe
 * trailer recorded on the implementation commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - \@testing-library/user-event (keyboard navigation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, afterEach)
 *
 * Fixed reference dates (no `new Date()` in assertions — deterministic):
 *   - September 1, 2021 is a Wednesday (leading pad cells).
 *   - September 23, 2021 is a Thursday (the reference screenshot's selection).
 *   - August 1, 2021 is a Sunday (no leading pad cells).
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import {
  addDays,
  addMonths,
  buildMonthMatrix,
  DatePicker,
  type DatePickerProps,
  daysInMonth,
  firstWeekday,
  isSameDay,
  startOfMonth,
} from "./date-picker"

const consumerDateFormatters = (locale?: string) => ({
  monthYearLabel: (year: number, month: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { month: "long", year: "numeric" }).format(new Date(year, month, 1)),
  monthName: (month: number, year: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { month: "long" }).format(new Date(year, month, 1)),
  weekdayAbbr: (day: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { weekday: "short" })
      .format(new Date(2021, 0, 3 + day))
      .toLocaleUpperCase(locale ?? "en-US"),
  weekdayLong: (day: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { weekday: "long" }).format(new Date(2021, 0, 3 + day)),
  dayLabel: (date: Date) => new Intl.NumberFormat(locale ?? "en-US", { useGrouping: false }).format(date.getDate()),
  yearLabel: (year: number) => new Intl.NumberFormat(locale ?? "en-US", { useGrouping: false }).format(year),
  fullDateLabel: (date: Date) =>
    new Intl.DateTimeFormat(locale ?? "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date),
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const SEP_1_2021 = new Date(2021, 8, 1)
const SEP_23_2021 = new Date(2021, 8, 23)

const NAME = { name: "Due date" }
const labelled = (extra?: Record<string, unknown>) => (
  <DatePicker
    labels={{
      previousMonth: "Previous month",
      nextMonth: "Next month",
      monthAndYear: "Month and year",
      month: "Month",
      year: "Year",
    }}
    formatters={consumerDateFormatters()}
    {...extra}
    aria-label="Due date"
  />
)

const dayCell = (label: string) => screen.getByRole("gridcell", { name: label })

// ---------------------------------------------------------------------------
// 1. Pure date-math helpers — independent of the component (spec Acceptance
//    criteria #2): leap Feb, a Dec→Jan boundary, timezone-safe local Y/M/D.
// ---------------------------------------------------------------------------
describe("date-picker — pure date-math helpers", () => {
  it("startOfMonth returns the 1st at local midnight", () => {
    const d = startOfMonth(2021, 8)
    expect(d.getFullYear()).toBe(2021)
    expect(d.getMonth()).toBe(8)
    expect(d.getDate()).toBe(1)
  })

  it("daysInMonth handles a leap-year February (29)", () => {
    expect(daysInMonth(2020, 1)).toBe(29)
  })

  it("daysInMonth handles a non-leap-year February (28)", () => {
    expect(daysInMonth(2021, 1)).toBe(28)
  })

  it("daysInMonth handles a 31-day month", () => {
    expect(daysInMonth(2021, 8 - 1)).toBe(31) // August
  })

  it("firstWeekday: September 2021 starts on Wednesday (3)", () => {
    expect(firstWeekday(2021, 8)).toBe(3)
  })

  it("firstWeekday: August 2021 starts on Sunday (0)", () => {
    expect(firstWeekday(2021, 7)).toBe(0)
  })

  it("buildMonthMatrix is always 6 rows × 7 columns", () => {
    const matrix = buildMonthMatrix(2021, 8)
    expect(matrix).toHaveLength(6)
    for (const row of matrix) expect(row).toHaveLength(7)
  })

  it("buildMonthMatrix pads 3 leading nulls for a Wednesday-start month (September 2021)", () => {
    const [firstWeek] = buildMonthMatrix(2021, 8)
    expect(firstWeek?.slice(0, 3)).toEqual([null, null, null])
    expect(firstWeek?.[3]?.getDate()).toBe(1)
    expect(firstWeek?.[6]?.getDate()).toBe(4)
  })

  it("buildMonthMatrix pads 0 leading nulls for a Sunday-start month (August 2021)", () => {
    const [firstWeek] = buildMonthMatrix(2021, 7)
    expect(firstWeek?.every((d) => d !== null)).toBe(true)
    expect(firstWeek?.[0]?.getDate()).toBe(1)
  })

  it("buildMonthMatrix carries every in-month day exactly once, trailing-padded with null", () => {
    const matrix = buildMonthMatrix(2021, 8) // September, 30 days
    const flat = matrix.flat()
    const realDays = flat.filter((d): d is Date => d !== null)
    expect(realDays).toHaveLength(30)
    expect(realDays.map((d) => d.getDate())).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    expect(flat.at(-1)).toBeNull() // September ends on a Thursday, so trailing cells pad
  })

  it("isSameDay compares by local Y/M/D, ignoring time-of-day", () => {
    const a = new Date(2021, 8, 23, 9, 0, 0)
    const b = new Date(2021, 8, 23, 23, 59, 59)
    expect(isSameDay(a, b)).toBe(true)
  })

  it("isSameDay is false across a day boundary", () => {
    expect(isSameDay(new Date(2021, 8, 23), new Date(2021, 8, 24))).toBe(false)
  })

  it("addDays moves forward and backward across a month boundary", () => {
    expect(addDays(new Date(2021, 8, 30), 1)).toEqual(new Date(2021, 9, 1))
    expect(addDays(new Date(2021, 8, 1), -1)).toEqual(new Date(2021, 7, 31))
  })

  it("addMonths crosses the December → January year boundary", () => {
    expect(addMonths(new Date(2021, 11, 15), 1)).toEqual(new Date(2022, 0, 15))
  })

  it("addMonths crosses January → December backward across a year boundary", () => {
    expect(addMonths(new Date(2022, 0, 15), -1)).toEqual(new Date(2021, 11, 15))
  })

  it("addMonths clamps the day-of-month when the target month is shorter (Jan 31 → Feb 28)", () => {
    expect(addMonths(new Date(2021, 0, 31), 1)).toEqual(new Date(2021, 1, 28))
  })

  it("addMonths clamps into a leap February (Jan 31 2020 → Feb 29 2020)", () => {
    expect(addMonths(new Date(2020, 0, 31), 1)).toEqual(new Date(2020, 1, 29))
  })
})

// ---------------------------------------------------------------------------
// 2. ARIA group + grid contract
// ---------------------------------------------------------------------------
describe("DatePicker — ARIA group + grid contract", () => {
  it("renders a <div> with role='group'", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    const group = screen.getByRole("group", NAME)
    expect(group.tagName).toBe("DIV")
  })

  it("uses aria-label as the accessible name", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getByRole("group", NAME)).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Anniversary</span>
        <DatePicker
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          aria-labelledby="lbl"
          defaultValue={SEP_23_2021}
        />
      </>,
    )
    expect(screen.getByRole("group", { name: "Anniversary" })).toBeInTheDocument()
  })

  it("renders a role='grid' calendar labelled with the visible month", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getByRole("grid", { name: "September 2021" })).toBeInTheDocument()
  })

  it("renders 7 role='columnheader' weekday cells, Sunday-first", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    const headers = screen.getAllByRole("columnheader")
    expect(headers).toHaveLength(7)
    expect(headers[0]).toHaveAccessibleName("Sunday")
    expect(headers[0]).toHaveTextContent("SUN")
    expect(headers[6]).toHaveAccessibleName("Saturday")
  })

  it("renders 6 role='row' elements: 1 weekday header row + 5 week rows carrying a real day", () => {
    // September 2021's 6th grid row is entirely pad (30 days end mid-row-5),
    // so it exposes no accessible row children and correctly claims no
    // role="row" at all (axe aria-required-children — a role="row" with only
    // aria-hidden children is invalid).
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getAllByRole("row")).toHaveLength(6)
  })

  it("renders exactly one role='gridcell' per in-month day (September = 30)", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getAllByRole("gridcell")).toHaveLength(30)
  })

  it("gives each day cell the full localized date as its aria-label", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(dayCell("23 September 2021")).toBeInTheDocument()
    expect(dayCell("1 September 2021")).toBeInTheDocument()
  })

  it("empty leading pad cells are aria-hidden and excluded from the gridcell role query", () => {
    // September 2021 has 3 leading pad slots (Sun/Mon/Tue before Wed the 1st)
    // in its FIRST week row; a plain DOM query still finds them, but the
    // a11y-tree role query does not.
    const { container } = render(labelled({ defaultValue: SEP_23_2021 }))
    const firstWeek = container.querySelectorAll(".lq-date-picker-week")[0]
    const leadingPads = firstWeek?.querySelectorAll(".lq-date-picker-pad") ?? []
    expect(leadingPads).toHaveLength(3)
    for (const pad of leadingPads) expect(pad).toHaveAttribute("aria-hidden", "true")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled({ defaultValue: SEP_23_2021 }))
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. Selection — aria-selected (ADR-0019 color-only guard), never colour-only
// ---------------------------------------------------------------------------
describe("DatePicker — selection via aria-selected", () => {
  it("marks the selected day aria-selected='true' and every other day 'false'", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "true")
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "false")
  })

  it("stamps data-selected only on the selected day", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(dayCell("23 September 2021")).toHaveAttribute("data-selected")
    expect(dayCell("1 September 2021")).not.toHaveAttribute("data-selected")
  })
})

// ---------------------------------------------------------------------------
// 4. Roving tabindex — exactly one day cell is tabbable
// ---------------------------------------------------------------------------
describe("DatePicker — roving tabindex", () => {
  it("the selected day is the sole tabindex=0 stop when it lies in the visible month", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(dayCell("23 September 2021")).toHaveAttribute("tabindex", "0")
    expect(dayCell("1 September 2021")).toHaveAttribute("tabindex", "-1")
  })

  it("defaults to today's date (real Date, seeded) when neither value nor defaultValue is given", () => {
    render(labelled())
    // Some day cell in the CURRENT month carries the roving stop — assert
    // exactly one gridcell is tabbable without pinning the literal date.
    const { container } = render(labelled())
    const tabbable = container.querySelectorAll('.lq-date-picker-day[tabindex="0"]')
    expect(tabbable).toHaveLength(1)
  })

  it("pad cells never carry a tabindex at all", () => {
    const { container } = render(labelled({ defaultValue: SEP_23_2021 }))
    for (const pad of container.querySelectorAll(".lq-date-picker-pad")) {
      expect(pad).not.toHaveAttribute("tabindex")
    }
  })
})

// ---------------------------------------------------------------------------
// 5. States (spec ## States): idle, focused, disabled
// ---------------------------------------------------------------------------
describe("DatePicker — states", () => {
  it("idle: data-state='idle' at rest", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getByRole("group", NAME)).toHaveAttribute("data-state", "idle")
  })

  it("focused: a day cell holding keyboard focus sets data-state='focused' on the root", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    const group = screen.getByRole("group", NAME)
    const day = dayCell("23 September 2021")
    fireEvent.focus(day)
    expect(group).toHaveAttribute("data-state", "focused")
    fireEvent.blur(day)
    expect(group).toHaveAttribute("data-state", "idle")
  })

  it("disabled: aria-disabled + data-disabled on the root", () => {
    render(labelled({ defaultValue: SEP_23_2021, disabled: true }))
    const group = screen.getByRole("group", NAME)
    expect(group).toHaveAttribute("aria-disabled", "true")
    expect(group).toHaveAttribute("data-disabled")
  })

  it("disabled: every day cell is tabindex=-1 and both chevrons are disabled", () => {
    render(labelled({ defaultValue: SEP_23_2021, disabled: true }))
    for (const cell of screen.getAllByRole("gridcell")) {
      expect(cell).toHaveAttribute("tabindex", "-1")
    }
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled()
  })

  it("disabled: clicking a day cell does nothing (a <div> carries no native disabled, so the JS guard is the real defense)", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange, disabled: true }))
    fireEvent.click(dayCell("23 September 2021"))
    expect(onChange).not.toHaveBeenCalled()
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "true")
  })
})

// ---------------------------------------------------------------------------
// 6. Uncontrolled — defaultValue seeds; click / Enter / Space select
// ---------------------------------------------------------------------------
describe("DatePicker — uncontrolled", () => {
  it("seeds the selection from defaultValue", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "true")
  })

  it("clicking a day fires onChange with that exact date and moves the selection", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange }))
    fireEvent.click(dayCell("23 September 2021"))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]?.getTime()).toBe(SEP_23_2021.getTime())
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "true")
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "false")
  })

  it("clicking a day moves the roving-tabindex stop to that cell", () => {
    render(labelled({ defaultValue: SEP_1_2021 }))
    fireEvent.click(dayCell("23 September 2021"))
    expect(dayCell("23 September 2021")).toHaveAttribute("tabindex", "0")
    expect(dayCell("1 September 2021")).toHaveAttribute("tabindex", "-1")
  })

  it("Enter on the focused day selects it and fires onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: "Enter" })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]?.getTime()).toBe(SEP_1_2021.getTime())
    expect(day1).toHaveAttribute("aria-selected", "true")
  })

  it("Space on the focused day selects it and fires onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: " " })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]?.getTime()).toBe(SEP_1_2021.getTime())
  })
})

// ---------------------------------------------------------------------------
// 7. Controlled — value owns the selection; onChange fires but the render
//    does not move until the parent supplies a new value
// ---------------------------------------------------------------------------
describe("DatePicker — controlled", () => {
  it("ignores internal state: a click fires onChange but aria-selected stays put", () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
        onChange={onChange}
      />,
    )
    fireEvent.click(dayCell("23 September 2021"))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "true")
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "false")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
      />,
    )
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "true")
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_23_2021}
      />,
    )
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "true")
  })

  it("syncs visibleMonth when a parent-driven value moves to a different month", () => {
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_23_2021}
      />,
    )
    expect(screen.getByRole("grid", { name: "September 2021" })).toBeInTheDocument()
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={new Date(2021, 9, 5)}
      />,
    )
    expect(screen.getByRole("grid", { name: "October 2021" })).toBeInTheDocument()
    expect(dayCell("5 October 2021")).toHaveAttribute("aria-selected", "true")
  })
})

// ---------------------------------------------------------------------------
// 8. Chevron / PageUp / PageDown — move visibleMonth only, never value
// ---------------------------------------------------------------------------
describe("DatePicker — visibleMonth navigation does not touch value", () => {
  it("clicking Next month moves visibleMonth and fires no onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange }))
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expect(screen.getByRole("grid", { name: "October 2021" })).toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
    // The value is still September 23rd — assert by returning to September.
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }))
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "true")
  })

  it("clicking Previous month moves visibleMonth backward and fires no onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange }))
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }))
    expect(screen.getByRole("grid", { name: "August 2021" })).toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it("PageDown moves visibleMonth forward one month, keeping the day-of-month, and fires no onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange }))
    const day = dayCell("23 September 2021")
    day.focus()
    fireEvent.keyDown(day, { key: "PageDown" })
    expect(screen.getByRole("grid", { name: "October 2021" })).toBeInTheDocument()
    expect(dayCell("23 October 2021")).toHaveAttribute("tabindex", "0")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("PageUp moves visibleMonth backward across a December → January boundary and clamps the day", () => {
    render(labelled({ defaultValue: new Date(2022, 0, 31) }))
    const day = dayCell("31 January 2022")
    day.focus()
    fireEvent.keyDown(day, { key: "PageUp" })
    // December 2021 has 31 days, so 31 survives unclamped.
    expect(screen.getByRole("grid", { name: "December 2021" })).toBeInTheDocument()
    expect(dayCell("31 December 2021")).toHaveAttribute("tabindex", "0")
  })

  it("PageDown clamps the day-of-month into a shorter month", () => {
    render(labelled({ defaultValue: new Date(2021, 2, 31) })) // March 31
    const day = dayCell("31 March 2021")
    day.focus()
    fireEvent.keyDown(day, { key: "PageDown" })
    expect(screen.getByRole("grid", { name: "April 2021" })).toBeInTheDocument()
    expect(dayCell("30 April 2021")).toHaveAttribute("tabindex", "0")
  })

  it("disabled: chevrons do nothing", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange, disabled: true }))
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expect(screen.getByRole("grid", { name: "September 2021" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 8b. Month/year disclosure (spec ## Anatomy — DisclosureGroup + Picker
//     wheel composition). Selecting a month/year row navigates visibleMonth
//     exactly like the nav chevrons: no value change, no onChange.
// ---------------------------------------------------------------------------
// 15s budget: these tests wait out real disclosure/wheel animation frames
// (~0.6-1.3s each in isolation) and exceed vitest's 5s default only under
// full-suite coverage instrumentation load — headroom, not slack.
describe("DatePicker — month/year disclosure", { timeout: 15_000 }, () => {
  // The disclosure header button's accessible name IS the live month/year
  // label, so it changes as visibleMonth moves — query it by its stable
  // class hook instead of a name that may already be stale by the time a
  // test expands it (e.g. after a prior chevron click).
  const toggleDisclosure = (): void => {
    const header = document.querySelector<HTMLButtonElement>(".lq-disclosure-group-header")
    if (header === null) throw new Error("expected a .lq-disclosure-group-header button")
    fireEvent.click(header)
  }

  const expandDisclosure = toggleDisclosure
  // Expanding SWAPS the card's body: the wheel takes the day grid's place and
  // the grid + nav unmount (spec ## Anatomy — "mounted only while collapsed").
  // So any assertion about the GRID after a wheel selection has to come back to
  // the month view first, exactly as a user does.
  const collapseDisclosure = toggleDisclosure

  it("collapsed by default: no month/year wheel is in the document", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.queryByRole("listbox", { name: "Month" })).not.toBeInTheDocument()
    expect(screen.queryByRole("listbox", { name: "Year" })).not.toBeInTheDocument()
  })

  it("expanding the header reveals the month and year wheels", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expandDisclosure()
    expect(screen.getByRole("listbox", { name: "Month" })).toBeInTheDocument()
    expect(screen.getByRole("listbox", { name: "Year" })).toBeInTheDocument()
    expect(screen.getByRole("option", { name: "September" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("option", { name: "2021" })).toHaveAttribute("aria-selected", "true")
  })

  it("choosing a different month navigates visibleMonth without changing value or firing onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange }))
    expandDisclosure()
    fireEvent.click(screen.getByRole("option", { name: "October" }))
    expect(onChange).not.toHaveBeenCalled()
    collapseDisclosure()
    expect(screen.getByRole("grid", { name: "October 2021" })).toBeInTheDocument()
    // The day-grid re-renders for the new month; the underlying selection is
    // still September 23rd — assert by returning there via the wheel.
    expandDisclosure()
    fireEvent.click(screen.getByRole("option", { name: "September" }))
    collapseDisclosure()
    expect(dayCell("23 September 2021")).toHaveAttribute("aria-selected", "true")
  })

  it("choosing a different year navigates visibleMonth without changing value or firing onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange }))
    expandDisclosure()
    fireEvent.click(screen.getByRole("option", { name: "2022" }))
    expect(onChange).not.toHaveBeenCalled()
    collapseDisclosure()
    expect(screen.getByRole("grid", { name: "September 2022" })).toBeInTheDocument()
  })

  it("the wheels reflect a nav-chevron month change", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expandDisclosure()
    expect(screen.getByRole("option", { name: "October" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("option", { name: "September" })).toHaveAttribute("aria-selected", "false")
  })

  it("the wheels reflect a PageDown month change", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    const day23 = dayCell("23 September 2021")
    day23.focus()
    fireEvent.keyDown(day23, { key: "PageDown" })
    expandDisclosure()
    expect(screen.getByRole("option", { name: "October" })).toHaveAttribute("aria-selected", "true")
  })

  it("disabled: the disclosure header button is disabled", () => {
    render(labelled({ defaultValue: SEP_23_2021, disabled: true }))
    expect(screen.getByRole("button", { name: "September 2021" })).toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// 9. Keyboard grid navigation (W3C APG date-picker grid pattern)
// ---------------------------------------------------------------------------
describe("DatePicker — keyboard grid navigation", () => {
  it.each(["previousMonth", "nextMonth", "monthAndYear", "month", "year"])("identifies a blank %s label", (key) => {
    const labels = {
      previousMonth: "Previous month",
      nextMonth: "Next month",
      monthAndYear: "Month and year",
      month: "Month",
      year: "Year",
      [key]: " ",
    }
    expect(() => render(labelled({ labels }))).toThrow(
      `DatePicker.labels.${key}: supply a nonblank consumer-owned string.`,
    )
  })

  it("ArrowRight moves the roving stop one day forward without selecting", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    expect(screen.getByRole("group", NAME)).not.toHaveAttribute("aria-disabled")
    expect(fireEvent.keyDown(screen.getByRole("grid"), { key: "ArrowRight" })).toBe(true)
    expect(fireEvent.keyDown(day1, { key: "ArrowRight" })).toBe(false)
    expect(dayCell("2 September 2021")).toHaveAttribute("tabindex", "0")
    expect(day1).toHaveAttribute("tabindex", "-1")
    expect(onChange).not.toHaveBeenCalled()
    // Selection is unaffected by focus movement — day1 is still the
    // defaultValue-seeded selection even though the roving stop moved off it.
    expect(day1).toHaveAttribute("aria-selected", "true")
  })

  it("ArrowLeft moves the roving stop one day backward, crossing a month boundary", () => {
    render(labelled({ defaultValue: SEP_1_2021 }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: "ArrowLeft" })
    expect(screen.getByRole("grid", { name: "August 2021" })).toBeInTheDocument()
    expect(dayCell("31 August 2021")).toHaveAttribute("tabindex", "0")
  })

  it("ArrowDown moves the roving stop one week forward", () => {
    render(labelled({ defaultValue: SEP_1_2021 }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: "ArrowDown" })
    expect(dayCell("8 September 2021")).toHaveAttribute("tabindex", "0")
  })

  it("ArrowUp moves the roving stop one week backward, crossing a month boundary", () => {
    render(labelled({ defaultValue: SEP_1_2021 }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: "ArrowUp" })
    expect(screen.getByRole("grid", { name: "August 2021" })).toBeInTheDocument()
    expect(dayCell("25 August 2021")).toHaveAttribute("tabindex", "0")
  })

  it("Home moves focus to the first day of the focused week", () => {
    render(labelled({ defaultValue: new Date(2021, 8, 10) })) // Friday, week Sep5–Sep11
    const day10 = dayCell("10 September 2021")
    day10.focus()
    fireEvent.keyDown(day10, { key: "Home" })
    expect(dayCell("5 September 2021")).toHaveAttribute("tabindex", "0")
  })

  it("End moves focus to the last day of the focused week", () => {
    render(labelled({ defaultValue: new Date(2021, 8, 10) })) // Friday, week Sep5–Sep11
    const day10 = dayCell("10 September 2021")
    day10.focus()
    fireEvent.keyDown(day10, { key: "End" })
    expect(dayCell("11 September 2021")).toHaveAttribute("tabindex", "0")
  })

  it("Home crosses a month boundary when the focused week starts in the prior month", () => {
    render(labelled({ defaultValue: SEP_1_2021 })) // Wednesday: week Sun Aug29 … Sat Sep4
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: "Home" })
    expect(screen.getByRole("grid", { name: "August 2021" })).toBeInTheDocument()
    expect(dayCell("29 August 2021")).toHaveAttribute("tabindex", "0")
  })

  it("ignores an unhandled key (no state change)", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange }))
    const day1 = dayCell("1 September 2021")
    day1.focus()
    fireEvent.keyDown(day1, { key: "a" })
    expect(day1).toHaveAttribute("tabindex", "0")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("disabled: keyboard navigation does nothing", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_1_2021, onChange, disabled: true }))
    const grid = screen.getByRole("grid", { name: "September 2021" })
    fireEvent.keyDown(grid, { key: "ArrowRight" })
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole("grid", { name: "September 2021" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. Variant / defaults
// ---------------------------------------------------------------------------
describe("DatePicker — variant", () => {
  it('defaults data-variant to "graphical"', () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getByRole("group", NAME)).toHaveAttribute("data-variant", "graphical")
  })
})

// ---------------------------------------------------------------------------
// 11. Glass surface + className composition (ADR-0007)
// ---------------------------------------------------------------------------
describe("DatePicker — glass surface + className", () => {
  it("applies the lq-date-picker class and no literal 'undefined'", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    const group = screen.getByRole("group", NAME)
    expect(group.className).toContain("lq-date-picker")
    expect(group.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(labelled({ defaultValue: SEP_23_2021, className: "custom-x" }))
    const classes = screen.getByRole("group", NAME).className.split(/\s+/)
    expect(classes).toContain("lq-date-picker")
    expect(classes).toContain("custom-x")
  })

  it("stamps the regular glass surface (a provider fallback, not a prop)", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getByRole("group", NAME)).toHaveAttribute("data-glass-material", "regular")
  })
})

// ---------------------------------------------------------------------------
// 12. ref forwarding
// ---------------------------------------------------------------------------
describe("DatePicker — ref", () => {
  it("forwards a ref to the rendered <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        defaultValue={SEP_23_2021}
        ref={ref}
      />,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "group")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        defaultValue={SEP_23_2021}
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })

  it("attaches the ref to the role='group' root (charter §4)", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        defaultValue={SEP_23_2021}
        ref={ref}
      />,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "group")
  })

  it("type: ref is narrowed to Ref<HTMLDivElement>, not Ref<HTMLElement> (charter §4)", () => {
    // Compile-time (enforced by the typecheck gate): a widened HTMLElement ref
    // must NOT satisfy the narrowed prop; the concrete HTMLDivElement ref must.
    // @ts-expect-error charter §4 — DatePickerProps["ref"] is Ref<HTMLDivElement>; HTMLElement is too wide.
    const _tooWide: DatePickerProps["ref"] = createRef<HTMLElement>()
    void _tooWide
    const concrete: DatePickerProps["ref"] = createRef<HTMLDivElement>()
    expect(concrete).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 13. Same-month controlled value sync — the roving stop re-resolves on ANY
//     external value change, not only a month-boundary crossing (audit §6.10).
// ---------------------------------------------------------------------------
describe("DatePicker — controlled value sync (roving stop)", () => {
  it("a same-month controlled value A→B moves the roving tabindex to B (APG grid)", () => {
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
      />,
    )
    expect(dayCell("1 September 2021")).toHaveAttribute("tabindex", "0")
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_23_2021}
      />,
    )
    expect(dayCell("23 September 2021")).toHaveAttribute("tabindex", "0")
    expect(dayCell("1 September 2021")).toHaveAttribute("tabindex", "-1")
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "false")
  })

  it("keeps exactly one tabbable stop across a controlled value change and a chevron nav", () => {
    const { container, rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
      />,
    )
    const count = (): number => container.querySelectorAll('.lq-date-picker-day[tabindex="0"]').length
    expect(count()).toBe(1)
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_23_2021}
      />,
    )
    expect(count()).toBe(1)
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expect(count()).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// 14. labelProps — the header month/year DisclosureGroup label typography seam
//     (fixes the spec phantom; charter §2).
// ---------------------------------------------------------------------------
describe("DatePicker — labelProps", () => {
  const headerText = (container: HTMLElement): Element | null =>
    container.querySelector(".lq-disclosure-group-header .lq-text")

  it("threads labelProps into the header DisclosureGroup label", () => {
    const { container } = render(labelled({ defaultValue: SEP_23_2021, labelProps: { weight: "regular" } }))
    expect(headerText(container)).toHaveAttribute("data-weight", "regular")
  })

  it("omitting labelProps leaves DisclosureGroup's bold default", () => {
    const { container } = render(labelled({ defaultValue: SEP_23_2021 }))
    expect(headerText(container)).toHaveAttribute("data-weight", "bold")
  })

  it("type: labelProps is on DatePickerProps", () => {
    const props: DatePickerProps = {
      labels: {
        previousMonth: "Previous month",
        nextMonth: "Next month",
        monthAndYear: "Month and year",
        month: "Month",
        year: "Year",
      },
      formatters: consumerDateFormatters(),
      "aria-label": "x",
      labelProps: { color: "secondary" },
    }
    expect(props.labelProps?.color).toBe("secondary")
  })
})

// ---------------------------------------------------------------------------
// 15. Deterministic default (SSR contract) — "today" resolved once at mount;
//     supply defaultValue for a deterministic server render.
// ---------------------------------------------------------------------------
describe("DatePicker — deterministic default", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("resolves 'today' once at mount — a later clock tick does not move data-today", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2021, 8, 15, 12))
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
      />,
    )
    expect(dayCell("15 September 2021")).toHaveAttribute("data-today")
    vi.setSystemTime(new Date(2021, 8, 20, 12))
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
      />,
    )
    expect(dayCell("15 September 2021")).toHaveAttribute("data-today")
    expect(dayCell("20 September 2021")).not.toHaveAttribute("data-today")
  })

  it("SSR: renderToString is deterministic and selects the supplied defaultValue", () => {
    const markup = (
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        defaultValue={SEP_23_2021}
      />
    )
    const a = renderToString(markup)
    const b = renderToString(markup)
    expect(a).toBe(b)
    expect(a).toContain("23 September 2021")
    expect(a).toContain('aria-selected="true"')
  })
})

// ---------------------------------------------------------------------------
// 16. Invalid Date sanitization — malformed input never corrupts the grid.
// ---------------------------------------------------------------------------
describe("DatePicker — invalid Date sanitization", () => {
  it("rejects an invalid value: renders a valid default grid and dev-warns", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={new Date("nonsense")}
      />,
    )
    for (const cell of screen.getAllByRole("gridcell")) {
      expect(cell.getAttribute("aria-label") ?? "").not.toMatch(/NaN|Invalid/)
    }
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("invalid Date"))
  })

  it("rejects an invalid defaultValue and dev-warns", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        defaultValue={new Date("bad")}
      />,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("`defaultValue`"))
  })

  it("skips the invalid-Date diagnostic in production (date-picker.tsx:283)", () => {
    // The dev-only warn effect early-returns under NODE_ENV=production, so a
    // malformed value renders the fallback grid silently.
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubEnv("NODE_ENV", "production")
    try {
      render(
        <DatePicker
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          aria-label="Due date"
          value={new Date("nonsense")}
        />,
      )
      expect(spy).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
      spy.mockRestore()
    }
  })

  it("rejects an invalid min/max: every day stays enabled and dev-warns", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(labelled({ defaultValue: SEP_23_2021, min: new Date("bad"), max: new Date("worse") }))
    expect(dayCell("1 September 2021")).not.toHaveAttribute("data-disabled")
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("`min`"))
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("`max`"))
  })
})

// ---------------------------------------------------------------------------
// 17. min / max bounded range — out-of-range days disabled; wheel range derived.
// ---------------------------------------------------------------------------
describe("DatePicker — min/max bounded range", { timeout: 15_000 }, () => {
  const RANGE = { min: new Date(2021, 8, 10), max: new Date(2021, 8, 20) }

  it("disables days outside [min,max]: aria-disabled, data-disabled, non-tabbable, non-selectable", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: new Date(2021, 8, 15), onChange, ...RANGE }))
    for (const outside of ["5 September 2021", "25 September 2021"]) {
      expect(dayCell(outside)).toHaveAttribute("aria-disabled", "true")
      expect(dayCell(outside)).toHaveAttribute("data-disabled")
      expect(dayCell(outside)).toHaveAttribute("tabindex", "-1")
    }
    fireEvent.click(dayCell("5 September 2021"))
    expect(onChange).not.toHaveBeenCalled()
    // Boundary days (inclusive) and interior days stay enabled + selectable.
    expect(dayCell("10 September 2021")).not.toHaveAttribute("data-disabled")
    expect(dayCell("20 September 2021")).not.toHaveAttribute("data-disabled")
    fireEvent.click(dayCell("12 September 2021"))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("a selected day below min is not the roving stop; the first in-range day is", () => {
    render(labelled({ defaultValue: new Date(2021, 8, 5), min: new Date(2021, 8, 10) }))
    expect(dayCell("10 September 2021")).toHaveAttribute("tabindex", "0")
    expect(dayCell("5 September 2021")).toHaveAttribute("tabindex", "-1")
  })

  it("an entirely out-of-range month leaves no day tabbable", () => {
    const { container } = render(labelled({ defaultValue: new Date(2021, 8, 15), ...RANGE }))
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expect(screen.getByRole("grid", { name: "October 2021" })).toBeInTheDocument()
    expect(container.querySelectorAll('.lq-date-picker-day[tabindex="0"]')).toHaveLength(0)
  })

  it("derives the year wheel range from [min,max]", () => {
    render(labelled({ defaultValue: new Date(2021, 8, 15), min: new Date(2019, 0, 1), max: new Date(2023, 11, 31) }))
    const header = document.querySelector<HTMLButtonElement>(".lq-disclosure-group-header")
    if (header === null) throw new Error("expected a disclosure header")
    fireEvent.click(header)
    expect(screen.getByRole("option", { name: "2019" })).toBeInTheDocument()
    expect(screen.getByRole("option", { name: "2023" })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "2018" })).not.toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "1900" })).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 18. Localization — locale / firstDayOfWeek / calendar (Intl-driven), with the
//     default (all omitted) reproducing the historic English/Sunday-first grid.
// ---------------------------------------------------------------------------
describe("DatePicker — localization", () => {
  it("consumer formatting and explicit week order render French month/weekday names and a Monday-first header", () => {
    render(labelled({ defaultValue: SEP_23_2021, firstDayOfWeek: 1, formatters: consumerDateFormatters("fr-FR") }))
    expect(screen.getByRole("grid", { name: "septembre 2021" })).toBeInTheDocument()
    expect(screen.getByRole("gridcell", { name: "23 septembre 2021" })).toBeInTheDocument()
    const headers = screen.getAllByRole("columnheader")
    expect(headers[0]).toHaveAccessibleName("lundi") // fr-FR derives Monday-first
    expect(headers.map((h) => h.getAttribute("aria-label"))).toContain("dimanche")
  })

  it("firstDayOfWeek=1 (Monday) reorders headers and reduces the leading pad count", () => {
    const { container } = render(labelled({ defaultValue: SEP_23_2021, firstDayOfWeek: 1 }))
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday")
    // September 2021 starts Wednesday; Monday-first → 2 leading pads (Sunday-first was 3).
    const firstWeek = container.querySelectorAll(".lq-date-picker-week")[0]
    expect(firstWeek?.querySelectorAll(".lq-date-picker-pad")).toHaveLength(2)
  })

  it("uses caller English text and the default Sunday-first order", () => {
    render(labelled({ defaultValue: SEP_23_2021 }))
    expect(screen.getByRole("grid", { name: "September 2021" })).toBeInTheDocument()
    const headers = screen.getAllByRole("columnheader")
    expect(headers[0]).toHaveAccessibleName("Sunday")
    expect(headers[0]).toHaveTextContent("SUN")
    expect(headers[6]).toHaveAccessibleName("Saturday")
  })
})

// ---------------------------------------------------------------------------
// 19. §8 controlled contracts — mode switch, later defaultValue, same-value,
//     at-most-once, StrictMode.
// ---------------------------------------------------------------------------
describe("DatePicker — §8 controlled contracts", () => {
  it("ignores a later defaultValue once controlled", () => {
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
      />,
    )
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
        defaultValue={SEP_23_2021}
      />,
    )
    expect(dayCell("1 September 2021")).toHaveAttribute("aria-selected", "true")
  })

  it("a parent re-render with an equal value emits no onChange", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_23_2021}
        onChange={onChange}
      />,
    )
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={new Date(2021, 8, 23)}
        onChange={onChange}
      />,
    )
    expect(onChange).not.toHaveBeenCalled()
  })

  it("dev-warns on a controlled↔uncontrolled mode switch", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
        value={SEP_1_2021}
      />,
    )
    rerender(
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Due date"
      />,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("controlled"))
  })

  it("clicking the already-selected day fires onChange exactly once (at most once)", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: SEP_23_2021, onChange }))
    fireEvent.click(dayCell("23 September 2021"))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]).toBeInstanceOf(Date)
  })

  it("mounts cleanly under StrictMode with exactly one tabbable stop", () => {
    const { container } = render(
      <StrictMode>
        <DatePicker
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          aria-label="Due date"
          defaultValue={SEP_23_2021}
        />
      </StrictMode>,
    )
    expect(container.querySelectorAll('.lq-date-picker-day[tabindex="0"]')).toHaveLength(1)
  })
})

describe("P2 DatePicker dynamic bounds", () => {
  it.each([false, true])(
    "repairs a newly disabled roving target without changing selection (controlled=%s)",
    (controlled) => {
      const selected = new Date(2021, 8, 15)
      const change = vi.fn()
      const binding = controlled ? { value: selected } : { defaultValue: selected }
      const view = render(
        <DatePicker
          aria-label={"DatePicker"}
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          {...binding}
          onChange={change}
        />,
      )
      view.rerender(
        <DatePicker
          aria-label={"DatePicker"}
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          {...binding}
          min={new Date(2021, 8, 20)}
          onChange={change}
        />,
      )
      expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1)
      expect(document.querySelector('[role="gridcell"][tabindex="0"]')).toHaveAttribute("data-date", "2021-09-20")
      expect(change).not.toHaveBeenCalled()
      view.rerender(
        <DatePicker
          aria-label={"DatePicker"}
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          {...binding}
          onChange={change}
        />,
      )
      expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1)
      expect(change).not.toHaveBeenCalled()
    },
  )
  it("hands focus from a newly disabled day to an enabled fallback only while the grid owns focus", () => {
    const view = render(
      <DatePicker
        aria-label={"DatePicker"}
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        defaultValue={new Date(2021, 8, 15)}
      />,
    )
    const current = document.querySelector<HTMLElement>('[data-date="2021-09-15"]')
    if (current === null) throw new Error("Selected day is missing")
    current.focus()
    view.rerender(
      <DatePicker
        aria-label={"DatePicker"}
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        defaultValue={new Date(2021, 8, 15)}
        max={new Date(2021, 8, 10)}
      />,
    )
    expect(document.activeElement).toHaveAttribute("data-date", "2021-09-01")
  })
  it("leaves external focus and selection alone when the whole visible month is disabled", () => {
    const change = vi.fn()
    const view = render(
      <>
        <button type="button">Outside</button>
        <DatePicker
          aria-label={"DatePicker"}
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          value={new Date(2021, 8, 15)}
          onChange={change}
        />
      </>,
    )
    screen.getByRole("button", { name: "Outside" }).focus()
    view.rerender(
      <>
        <button type="button">Outside</button>
        <DatePicker
          aria-label={"DatePicker"}
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          value={new Date(2021, 8, 15)}
          min={new Date(2021, 9, 1)}
          onChange={change}
        />
      </>,
    )
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(0)
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus()
    fireEvent.click(screen.getByRole("button", { name: "Next month" }))
    expect(document.querySelector('[role="gridcell"][tabindex="0"]')).toHaveAttribute("data-date", "2021-10-01")
    expect(change).not.toHaveBeenCalled()
  })
})

it.each(["buddhist", "islamic"])(
  "P2 complete %s spoken date preserves Gregorian cells and visible header formatting",
  (calendar) => {
    const date = new Date(2021, 8, 23)
    render(
      <DatePicker
        aria-label={"DatePicker"}
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={{
          ...consumerDateFormatters("en-US"),
          fullDateLabel: (day) =>
            new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", calendar }).format(day),
          monthYearLabel: (year, month) =>
            new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", calendar }).format(
              new Date(year, month, 1),
            ),
        }}
        defaultValue={date}
      />,
    )
    const cell = document.querySelector('[data-date="2021-09-23"]')
    if (cell === null) throw new Error("Selected day is missing")
    expect(cell).toHaveAttribute(
      "aria-label",
      new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", calendar }).format(date),
    )
    expect(cell).toHaveTextContent("23")
    const header = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", calendar }).format(
      new Date(2021, 8, 1),
    )
    expect(screen.getByRole("grid")).toHaveAttribute("aria-label", header)
  },
)

describe("P3 DatePicker caller-owned action labels", () => {
  it("uses caller labels for every navigation and month/year control", () => {
    render(
      <DatePicker
        aria-label={"DatePicker"}
        formatters={consumerDateFormatters()}
        defaultValue={new Date(2021, 8, 23)}
        labels={{
          ...{
            previousMonth: "Mois précédent",
            nextMonth: "Mois suivant",
            monthAndYear: "Mois et année",
            month: "Mois",
            year: "Année",
          },
        }}
      />,
    )
    expect(screen.getByRole("button", { name: "Mois précédent" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Mois suivant" })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "September 2021" }))
    expect(screen.getByRole("group", { name: "Mois et année" })).toBeInTheDocument()
    expect(screen.getByRole("listbox", { name: /^Mois$/ })).toBeInTheDocument()
    expect(screen.getByRole("listbox", { name: /^Année$/ })).toBeInTheDocument()
  })
  it("allows the consumer to compose action text before passing complete labels", () => {
    render(
      <DatePicker
        aria-label={"DatePicker"}
        formatters={consumerDateFormatters()}
        defaultValue={new Date(2021, 8, 23)}
        labels={{
          previousMonth: "Previous month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
          ...{ nextMonth: "Suivant" },
        }}
      />,
    )
    expect(screen.getByRole("button", { name: "Previous month" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Suivant" })).toBeInTheDocument()
  })
})
