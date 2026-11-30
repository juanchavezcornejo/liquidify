/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DatePicker } from "../components/date-picker/date-picker"
import { Picker } from "../components/picker/picker"
import { Wheel, type WheelColumnSpec, type WheelItem } from "./wheel"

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

const ITEMS: readonly [WheelItem, WheelItem, WheelItem] = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
]
const changes = vi.fn()
function drum(props: Partial<WheelColumnSpec> & { disabled?: boolean } = {}) {
  const { disabled, ...column } = props
  return (
    <Wheel
      disabled={disabled}
      columns={[{ items: ITEMS, selectedValue: "a", onSelect: changes, ariaLabel: "Choice", ...column }]}
    />
  )
}
function scrollToLast(viewport = screen.getByRole("listbox")) {
  viewport.scrollTop = 96
  fireEvent.scroll(viewport)
}
function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48)
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(96)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(240)
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: function (this: HTMLElement, options: ScrollToOptions) {
      this.scrollTop = options.top ?? 0
    },
  })
})
afterEach(() => {
  cleanup()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  Reflect.deleteProperty(HTMLElement.prototype, "scrollTo")
  changes.mockReset()
})

describe("Wheel accepted selection and pending gesture", () => {
  it("recenters a rejected controlled scroll without a parent rerender or a duplicate request", () => {
    render(drum())
    scrollToLast()
    advance(120)
    expect(changes).toHaveBeenCalledExactlyOnceWith("c")
    expect(screen.getByRole("listbox").scrollTop).toBe(0)
    fireEvent.scroll(screen.getByRole("listbox"))
    advance(1000)
    expect(changes).toHaveBeenCalledTimes(1)
  })
  it("retains an accepted scroll and follows a later controlled update", () => {
    const { rerender } = render(drum())
    scrollToLast()
    advance(120)
    rerender(drum({ selectedValue: "c" }))
    advance(500)
    expect(screen.getByRole("listbox").scrollTop).toBe(96)
    expect(changes).toHaveBeenCalledExactlyOnceWith("c")
    rerender(drum({ selectedValue: "b" }))
    advance(500)
    expect(screen.getByRole("listbox").scrollTop).toBe(48)
    expect(changes).toHaveBeenCalledTimes(1)
  })
  it("centers an immediately accepted uncontrolled Picker selection", () => {
    render(<Picker variant="wheel" items={ITEMS} defaultValue="a" aria-label="Choice" onChange={changes} />)
    scrollToLast()
    advance(120)
    expect(screen.getByRole("option", { name: "Gamma" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("listbox").scrollTop).toBe(96)
    expect(changes).toHaveBeenCalledExactlyOnceWith("c")
  })
  it("cancels when disabled and does not revive the pending request on re-enable", () => {
    const { rerender } = render(drum())
    scrollToLast()
    advance(60)
    rerender(drum({ disabled: true }))
    expect(screen.getByRole("listbox").scrollTop).toBe(0)
    rerender(drum())
    advance(1000)
    expect(changes).not.toHaveBeenCalled()
  })
  it.each(["remove", "reorder", "disable"])("cancels after a semantic item change: %s", (change) => {
    const { rerender } = render(drum())
    scrollToLast()
    advance(60)
    const items =
      change === "remove"
        ? ITEMS.slice(0, 2)
        : change === "reorder"
          ? [ITEMS[1], ITEMS[0], ITEMS[2]]
          : ITEMS.map((item) => (item.value === "c" ? { ...item, disabled: true } : item))
    rerender(drum({ items }))
    advance(1000)
    expect(changes).not.toHaveBeenCalled()
    expect(screen.getByRole("listbox").scrollTop).toBe(change === "reorder" ? 48 : 0)
  })
  it("cancels a pending request when the controlled owner changes selection", () => {
    const { rerender } = render(drum())
    scrollToLast()
    advance(60)
    rerender(drum({ selectedValue: "b" }))
    advance(1000)
    expect(changes).not.toHaveBeenCalled()
    expect(screen.getByRole("listbox").scrollTop).toBe(48)
  })
  it("uses the newest callback without cancelling a label-only update", () => {
    const replacement = vi.fn()
    const { rerender } = render(drum())
    scrollToLast()
    advance(60)
    rerender(
      drum({
        ariaLabel: "Choix",
        items: ITEMS.map((item) => ({ ...item, label: `Translated ${item.label}` })),
        onSelect: replacement,
      }),
    )
    advance(120)
    expect(changes).not.toHaveBeenCalled()
    expect(replacement).toHaveBeenCalledExactlyOnceWith("c")
    expect(screen.getByRole("listbox").scrollTop).toBe(0)
  })
  it("does not invent a selection when the accepted key is absent", () => {
    const { rerender } = render(drum())
    scrollToLast()
    advance(60)
    rerender(drum({ selectedValue: "missing", items: [] }))
    advance(1000)
    expect(changes).not.toHaveBeenCalled()
    expect(screen.queryByRole("option")).not.toBeInTheDocument()
  })
  it("cleans up a pending settle during StrictMode active unmount", () => {
    const { unmount } = render(<StrictMode>{drum()}</StrictMode>)
    scrollToLast()
    advance(60)
    unmount()
    advance(1000)
    expect(changes).not.toHaveBeenCalled()
  })
  it("snaps from a disabled row back to the already selected enabled row without requesting it again", () => {
    render(drum({ items: ITEMS.map((item) => (item.value === "b" ? { ...item, disabled: true } : item)) }))
    const viewport = screen.getByRole("listbox")
    viewport.scrollTop = 48
    fireEvent.scroll(viewport)
    advance(120)
    expect(changes).not.toHaveBeenCalled()
    expect(viewport.scrollTop).toBe(0)
  })
})

describe("Wheel label identity", () => {
  it("updates the accessible label in place while preserving focus, scroll and active descendant", () => {
    const { rerender } = render(<Picker items={ITEMS} variant="wheel" aria-label="Choice" value="b" />)
    const viewport = screen.getByRole("listbox")
    viewport.focus()
    const active = viewport.getAttribute("aria-activedescendant")
    rerender(<Picker items={ITEMS} variant="wheel" aria-label="Choix" value="b" />)
    expect(screen.getByRole("listbox", { name: "Choix" })).toBe(viewport)
    expect(viewport).toHaveFocus()
    expect(viewport.scrollTop).toBe(48)
    expect(active).not.toBeNull()
    expect(viewport).toHaveAttribute("aria-activedescendant", active ?? "")
  })
  it("updates aria-labelledby without remounting the column", () => {
    const { rerender } = render(
      <>
        <span id="first-name">Choice</span>
        <span id="second-name">Choix</span>
        <Picker items={ITEMS} variant="wheel" aria-labelledby="first-name" />
      </>,
    )
    const viewport = screen.getByRole("listbox")
    viewport.focus()
    rerender(
      <>
        <span id="first-name">Choice</span>
        <span id="second-name">Choix</span>
        <Picker items={ITEMS} variant="wheel" aria-labelledby="second-name" />
      </>,
    )
    expect(screen.getByRole("listbox", { name: "Choix" })).toBe(viewport)
    expect(viewport).toHaveFocus()
  })
  it("preserves DatePicker month/year columns when labels and locale change", () => {
    const onChange = vi.fn()
    const value = new Date(2021, 8, 15)
    const { rerender } = render(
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
        value={value}
        onChange={onChange}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: /September 2021/ }))
    const month = screen.getByRole("listbox", { name: "Month" })
    const year = screen.getByRole("listbox", { name: "Year" })
    month.focus()
    const scroll = month.scrollTop
    rerender(
      <DatePicker
        aria-label={"DatePicker"}
        formatters={consumerDateFormatters("fr-FR")}
        value={value}
        onChange={onChange}
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          ...{ month: "Mois", year: "Année", monthAndYear: "Mois et année" },
        }}
      />,
    )
    expect(screen.getByRole("listbox", { name: "Mois" })).toBe(month)
    expect(screen.getByRole("listbox", { name: "Année" })).toBe(year)
    expect(month).toHaveFocus()
    expect(month.scrollTop).toBe(scroll)
    expect(onChange).not.toHaveBeenCalled()
  })
})
