// Mutation-Probe: restoring unbounded pending focus or ignoring firstDayOfWeek breaks the focused-date and callback assertions.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DatePicker } from "../components/date-picker/date-picker"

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

afterEach(cleanup)
const date = (day: number) => new Date(2021, 8, day)
const cell = (day: number) => {
  const target = document.querySelector<HTMLElement>(`[data-date="2021-09-${String(day).padStart(2, "0")}"]`)
  if (!target) throw new Error(`Missing day cell: ${day}`)
  return target
}

describe("DatePicker bounded keyboard selection", () => {
  it.each([false, true])("keeps DOM focus and commitment at the lower bound (controlled=%s)", (controlled) => {
    const change = vi.fn()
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
        aria-label="Date"
        {...(controlled ? { value: date(23) } : { defaultValue: date(23) })}
        min={date(20)}
        max={date(25)}
        onChange={change}
      />,
    )
    cell(23).focus()
    for (let i = 0; i < 6; i++) fireEvent.keyDown(document.activeElement ?? document.body, { key: "ArrowLeft" })
    expect(cell(20)).toHaveFocus()
    expect(cell(20)).toHaveAttribute("tabindex", "0")
    expect(change).not.toHaveBeenCalled()
    fireEvent.keyDown(cell(20), { key: "Enter" })
    expect(change).toHaveBeenCalledTimes(1)
    expect(change.mock.calls[0]?.[0].getDate()).toBe(20)
  })
  it.each(["ArrowRight", "ArrowDown", "PageDown", "End"])("clamps %s at the upper limit", (key) => {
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
        formatters={consumerDateFormatters()}
        defaultValue={date(25)}
        min={date(20)}
        max={date(25)}
      />,
    )
    cell(25).focus()
    fireEvent.keyDown(cell(25), { key })
    expect(cell(25)).toHaveFocus()
    expect(cell(25)).toHaveAttribute("tabindex", "0")
  })
  it.each(["ArrowLeft", "ArrowUp", "PageUp", "Home"])("clamps %s at the lower limit", (key) => {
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
        formatters={consumerDateFormatters()}
        defaultValue={date(20)}
        min={date(20)}
        max={date(25)}
      />,
    )
    cell(20).focus()
    fireEvent.keyDown(cell(20), { key })
    expect(cell(20)).toHaveFocus()
    expect(cell(20)).toHaveAttribute("tabindex", "0")
  })
  it("does not steal external focus or select a value for an empty range", () => {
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
          value={date(23)}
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
          value={date(23)}
          min={date(25)}
          max={date(20)}
          onChange={change}
        />
      </>,
    )
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus()
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(0)
    expect(change).not.toHaveBeenCalled()
  })
  it("never commits a programmatically focused disabled cell", () => {
    const change = vi.fn()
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
        formatters={consumerDateFormatters()}
        defaultValue={date(23)}
        min={date(20)}
        onChange={change}
      />,
    )
    cell(19).focus()
    fireEvent.keyDown(cell(19), { key: "Enter" })
    fireEvent.keyDown(cell(19), { key: " " })
    expect(change).not.toHaveBeenCalled()
  })
  it("returns grid-owned focus to the header if new bounds disable the entire month", () => {
    const change = vi.fn()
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
        defaultValue={date(23)}
        onChange={change}
      />,
    )
    cell(23).focus()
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
        defaultValue={date(23)}
        min={new Date(2021, 9, 1)}
        onChange={change}
      />,
    )
    expect(screen.getByRole("button", { name: "September 2021" })).toHaveFocus()
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(0)
    expect(change).not.toHaveBeenCalled()
  })
  it.each([0, 1, 2, 3, 4, 5, 6] as const)("uses rendered week start %s for Home/End", (firstDayOfWeek) => {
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
        formatters={consumerDateFormatters()}
        defaultValue={date(23)}
        firstDayOfWeek={firstDayOfWeek}
      />,
    )
    const offset = (date(23).getDay() - firstDayOfWeek + 7) % 7
    cell(23).focus()
    fireEvent.keyDown(cell(23), { key: "Home" })
    expect(cell(23 - offset)).toHaveFocus()
    cell(23).focus()
    fireEvent.keyDown(cell(23), { key: "End" })
    expect(cell(29 - offset)).toHaveFocus()
  })
})

describe("DatePicker caller date text", () => {
  it("overrides every date-text slot without changing ISO identity or selection", () => {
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
        defaultValue={date(23)}
        formatters={{
          ...consumerDateFormatters(),
          ...{
            monthYearLabel: (year, month) => `heading ${year}/${month}`,
            weekdayAbbr: (day) => `short ${day}`,
            weekdayLong: (day) => `weekday ${day}`,
            dayLabel: (day) => `day ${day.getDate()}`,
            fullDateLabel: (day) => `spoken ${day.getDate()}`,
            monthName: (month, year) => `month ${month}/${year}`,
            yearLabel: (year) => `year ${year}`,
          },
        }}
      />,
    )
    expect(cell(23)).toHaveTextContent("day 23")
    expect(cell(23)).toHaveAttribute("aria-label", "spoken 23")
    expect(cell(23)).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("columnheader", { name: "weekday 0" })).toHaveTextContent("short 0")
    expect(screen.getByRole("columnheader", { name: "weekday 0" }).querySelector(".lq-text")).not.toHaveAttribute(
      "data-transform",
    )
    fireEvent.click(screen.getByRole("button", { name: "heading 2021/8" }))
    expect(screen.getByRole("option", { name: "month 8/2021" })).toBeInTheDocument()
    expect(screen.getByRole("option", { name: "year 2021" })).toBeInTheDocument()
  })
  it("keeps omitted Intl defaults, refreshes callbacks, and protects date arguments", () => {
    const seed = date(23)
    const stamp = seed.getTime()
    const mutate = (d: Date) => {
      const day = d.getDate()
      d.setFullYear(2000)
      return `first ${day}`
    }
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
        value={seed}
        formatters={{ ...consumerDateFormatters(), ...{ dayLabel: mutate } }}
      />,
    )
    expect(seed.getTime()).toBe(stamp)
    expect(cell(23)).toHaveAttribute("aria-label", "23 September 2021")
    expect(cell(23)).toHaveTextContent("first 23")
    act(() =>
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
          value={seed}
          formatters={{ ...consumerDateFormatters(), ...{ dayLabel: (d) => `next ${d.getDate()}` } }}
        />,
      ),
    )
    expect(cell(23)).toHaveTextContent("next 23")
    expect(seed.getTime()).toBe(stamp)
  })
})
