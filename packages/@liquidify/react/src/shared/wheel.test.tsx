/**
 * Failing-first unit suite for the internal multi-column Wheel drum
 * (`components/picker/wheel.tsx`, LQ-721).
 *
 * `Wheel` is the presentational, fully-controlled drum shared by
 * `Picker variant="wheel"` (one column) and `DatePicker`'s month/year selector
 * (two columns). It does not own selection state: each column reflects its
 * `selectedValue` prop and fires its `onSelect` on click / keyboard; the parent
 * commits the change. These tests assert that controlled contract plus the
 * multi-column additions (1–3 independent columns under ONE shared band).
 *
 * jsdom note: geometry() returns null under jsdom (zero layout), so the
 * scroll-settle commit path is inert here — click + keyboard + ARIA are the
 * exercised surfaces, mirroring picker.test.tsx's wheel suite.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../test-utils/axe-unit"
import { Wheel, type WheelColumnSpec, type WheelItem } from "./wheel"

afterEach(cleanup)

const MONTHS: WheelItem[] = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
]
const YEARS: WheelItem[] = [
  { value: "2020", label: "2020" },
  { value: "2021", label: "2021" },
  { value: "2022", label: "2022" },
]
const DAYS: WheelItem[] = [
  { value: "d1", label: "1" },
  { value: "d2", label: "2" },
  { value: "d3", label: "3" },
]

const col = (over: Partial<WheelColumnSpec> & Pick<WheelColumnSpec, "items">): WheelColumnSpec => ({
  selectedValue: over.items[0]?.value ?? "",
  onSelect: vi.fn(),
  ...over,
})

// ---------------------------------------------------------------------------
// 1. Frame + column structure
// ---------------------------------------------------------------------------
describe("Wheel — frame + columns", () => {
  it("renders one listbox per column (two columns)", () => {
    render(
      <Wheel
        ariaLabel="Month and year"
        columns={[col({ items: MONTHS, ariaLabel: "Month" }), col({ items: YEARS, ariaLabel: "Year" })]}
      />,
    )
    expect(screen.getAllByRole("listbox")).toHaveLength(2)
    expect(screen.getByRole("listbox", { name: "Month" })).toBeInTheDocument()
    expect(screen.getByRole("listbox", { name: "Year" })).toBeInTheDocument()
  })

  it("renders three listboxes for three columns", () => {
    render(
      <Wheel
        ariaLabel="Time"
        columns={[
          col({ items: MONTHS, ariaLabel: "Month" }),
          col({ items: DAYS, ariaLabel: "Day" }),
          col({ items: YEARS, ariaLabel: "Year" }),
        ]}
      />,
    )
    expect(screen.getAllByRole("listbox")).toHaveLength(3)
  })

  it("wraps the columns in a role=group carrying the frame aria-label", () => {
    render(<Wheel ariaLabel="Month and year" columns={[col({ items: MONTHS }), col({ items: YEARS })]} />)
    expect(screen.getByRole("group", { name: "Month and year" })).toBeInTheDocument()
  })

  it("renders exactly ONE shared selection band across all columns", () => {
    const { container } = render(<Wheel columns={[col({ items: MONTHS }), col({ items: YEARS })]} />)
    expect(container.querySelectorAll(".lq-picker-wheel-band")).toHaveLength(1)
  })

  it("slices columns beyond three (only three drums render)", () => {
    render(
      <Wheel
        columns={[
          col({ items: MONTHS, ariaLabel: "a" }),
          col({ items: DAYS, ariaLabel: "b" }),
          col({ items: YEARS, ariaLabel: "c" }),
          col({ items: MONTHS, ariaLabel: "d" }),
        ]}
      />,
    )
    expect(screen.getAllByRole("listbox")).toHaveLength(3)
    expect(screen.queryByRole("listbox", { name: "d" })).not.toBeInTheDocument()
  })

  it("forwards setRef to the frame node and applies className", () => {
    const ref = createRef<HTMLDivElement>()
    const { container } = render(
      <Wheel className="custom" setRef={(n) => (ref.current = n)} columns={[col({ items: MONTHS })]} />,
    )
    expect(ref.current).not.toBeNull()
    expect(container.querySelector(".lq-picker--wheel")).toHaveClass("custom")
  })
})

// ---------------------------------------------------------------------------
// 2. Controlled selection — each column reflects its own selectedValue
// ---------------------------------------------------------------------------
describe("Wheel — per-column controlled selection", () => {
  it("marks each column's selected option from its own selectedValue", () => {
    render(
      <Wheel
        columns={[
          col({ items: MONTHS, selectedValue: "2", ariaLabel: "Month" }),
          col({ items: YEARS, selectedValue: "2022", ariaLabel: "Year" }),
        ]}
      />,
    )
    const month = screen.getByRole("listbox", { name: "Month" })
    const year = screen.getByRole("listbox", { name: "Year" })
    expect(within(month).getByRole("option", { name: "February" })).toHaveAttribute("aria-selected", "true")
    expect(within(year).getByRole("option", { name: "2022" })).toHaveAttribute("aria-selected", "true")
  })

  it("clicking an option fires only that column's onSelect", async () => {
    const user = userEvent.setup()
    const onMonth = vi.fn()
    const onYear = vi.fn()
    render(
      <Wheel
        columns={[
          col({ items: MONTHS, selectedValue: "1", onSelect: onMonth, ariaLabel: "Month" }),
          col({ items: YEARS, selectedValue: "2020", onSelect: onYear, ariaLabel: "Year" }),
        ]}
      />,
    )
    const year = screen.getByRole("listbox", { name: "Year" })
    await user.click(within(year).getByRole("option", { name: "2022" }))
    expect(onYear).toHaveBeenCalledWith("2022")
    expect(onMonth).not.toHaveBeenCalled()
  })

  it("scopes ArrowDown to the focused column only", async () => {
    const user = userEvent.setup()
    const onMonth = vi.fn()
    const onYear = vi.fn()
    render(
      <Wheel
        columns={[
          col({ items: MONTHS, selectedValue: "1", onSelect: onMonth, ariaLabel: "Month" }),
          col({ items: YEARS, selectedValue: "2020", onSelect: onYear, ariaLabel: "Year" }),
        ]}
      />,
    )
    screen.getByRole("listbox", { name: "Month" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(onMonth).toHaveBeenCalledWith("2")
    expect(onYear).not.toHaveBeenCalled()
  })

  it("Home / End move to the first / last option of the focused column", async () => {
    const user = userEvent.setup()
    const onMonth = vi.fn()
    render(<Wheel columns={[col({ items: MONTHS, selectedValue: "2", onSelect: onMonth, ariaLabel: "Month" })]} />)
    const month = screen.getByRole("listbox", { name: "Month" })
    month.focus()
    await user.keyboard("{End}")
    expect(onMonth).toHaveBeenCalledWith("3")
    await user.keyboard("{Home}")
    expect(onMonth).toHaveBeenCalledWith("1")
  })
})

// ---------------------------------------------------------------------------
// 3. Disabled treatment
// ---------------------------------------------------------------------------
describe("Wheel — disabled", () => {
  it("frame disabled marks every column aria-disabled and ignores clicks", async () => {
    const user = userEvent.setup()
    const onMonth = vi.fn()
    render(
      <Wheel disabled columns={[col({ items: MONTHS, selectedValue: "1", onSelect: onMonth, ariaLabel: "Month" })]} />,
    )
    const month = screen.getByRole("listbox", { name: "Month" })
    expect(month).toHaveAttribute("aria-disabled", "true")
    await user.click(within(month).getByRole("option", { name: "March" }))
    expect(onMonth).not.toHaveBeenCalled()
  })

  it("ignores a click on a per-item disabled row", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const items: WheelItem[] = [
      { value: "1", label: "January" },
      { value: "2", label: "February", disabled: true },
      { value: "3", label: "March" },
    ]
    render(<Wheel columns={[col({ items, selectedValue: "1", onSelect, ariaLabel: "Month" })]} />)
    const month = screen.getByRole("listbox", { name: "Month" })
    await user.click(within(month).getByRole("option", { name: "February" }))
    expect(onSelect).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 3b. Scroll + option-key early-return guards (coverage)
// ---------------------------------------------------------------------------
describe("Wheel — scroll + key guard coverage", () => {
  it("disabled: viewport keydown and scroll are inert (wheel.tsx:219, 186)", () => {
    const onSelect = vi.fn()
    render(<Wheel disabled columns={[col({ items: MONTHS, selectedValue: "1", onSelect, ariaLabel: "Month" })]} />)
    const vp = screen.getByRole("listbox", { name: "Month" })
    fireEvent.keyDown(vp, { key: "ArrowDown" }) // disabled → onKeyDown bails (219)
    fireEvent.scroll(vp) // disabled → handleScroll bails (186)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it("an enabled scroll settle is inert without measurable geometry (wheel.tsx:188)", () => {
    const onSelect = vi.fn()
    render(<Wheel columns={[col({ items: MONTHS, selectedValue: "1", onSelect, ariaLabel: "Month" })]} />)
    // jsdom lays nothing out, so geometry() returns null and the settle bails.
    fireEvent.scroll(screen.getByRole("listbox", { name: "Month" }))
    expect(onSelect).not.toHaveBeenCalled()
  })

  it("geometry bails when a column renders no option rows (wheel.tsx:113)", () => {
    const onSelect = vi.fn()
    render(<Wheel columns={[col({ items: [], onSelect, ariaLabel: "Empty" })]} />)
    const vp = screen.getByRole("listbox", { name: "Empty" })
    expect(() => fireEvent.scroll(vp)).not.toThrow()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it("Enter on an option selects it; a non-activation key is ignored (wheel.tsx:261)", () => {
    const onSelect = vi.fn()
    render(<Wheel columns={[col({ items: MONTHS, selectedValue: "1", onSelect, ariaLabel: "Month" })]} />)
    const march = within(screen.getByRole("listbox", { name: "Month" })).getByRole("option", { name: "March" })
    fireEvent.keyDown(march, { key: "x" }) // neither Enter nor Space → no-op
    expect(onSelect).not.toHaveBeenCalled()
    fireEvent.keyDown(march, { key: "Enter" }) // activation → select
    expect(onSelect).toHaveBeenCalledWith("3")
  })
})

// ---------------------------------------------------------------------------
// 3c. centerTo scroll-into-view geometry (coverage)
// ---------------------------------------------------------------------------
// Under real jsdom, geometry() returns null (zero layout), so the picker + wheel
// suites only reach centerTo's guard. These tests mock a full drum geometry
// (row pitch, viewport height, a spy-able scrollTo) so centerTo runs to
// completion, exercising the already-centred early return (144), the smooth
// glide arm (147/154/157), and the reduced-motion downgrade (146).
describe("Wheel — centerTo scroll geometry (coverage)", () => {
  const realMatchMedia = window.matchMedia
  let heightSpy: ReturnType<typeof vi.spyOn> | undefined
  let scrollToMock: ReturnType<typeof vi.fn> | undefined
  let clientHeightPatched = false

  // rowPitch → every element's offsetHeight (the option pitch); viewport →
  // every element's clientHeight (the drum height). scrollTo is absent in jsdom,
  // so install a spy to take the scrollTo() arm (behaviour: smooth | auto)
  // instead of the scrollTop-assignment fallback.
  const patchGeometry = (rowPitch: number, viewport: number): void => {
    heightSpy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(rowPitch)
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return viewport
      },
    })
    clientHeightPatched = true
    scrollToMock = vi.fn()
    ;(HTMLElement.prototype as unknown as { scrollTo: () => void }).scrollTo = scrollToMock as unknown as () => void
  }

  afterEach(() => {
    heightSpy?.mockRestore()
    heightSpy = undefined
    if (clientHeightPatched) {
      Reflect.deleteProperty(HTMLElement.prototype, "clientHeight")
      clientHeightPatched = false
    }
    Reflect.deleteProperty(HTMLElement.prototype, "scrollTo")
    scrollToMock = undefined
    window.matchMedia = realMatchMedia
  })

  it("no-ops when the selected row already sits on the centre band (wheel.tsx:144)", () => {
    // rowPitch === viewport → the first option's target scrollTop is 0, which
    // equals the drum's initial scrollTop, so centerTo returns before scrolling.
    patchGeometry(48, 48)
    render(<Wheel columns={[col({ items: MONTHS, selectedValue: "1", ariaLabel: "Month" })]} />)
    expect(scrollToMock).not.toHaveBeenCalled()
  })

  it("glides smoothly to the newly selected row (wheel.tsx:147/154/157)", () => {
    // viewport ≠ rowPitch → a non-zero target, so the mount jump and the
    // post-mount glide both scroll. The second pass is `seeded` → smooth glide.
    patchGeometry(48, 240)
    const { rerender } = render(<Wheel columns={[col({ items: MONTHS, selectedValue: "1", ariaLabel: "Month" })]} />)
    rerender(<Wheel columns={[col({ items: MONTHS, selectedValue: "2", ariaLabel: "Month" })]} />)
    expect(scrollToMock).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "smooth" }))
  })

  it("downgrades the glide to an instant jump under reduced motion (wheel.tsx:146)", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    patchGeometry(48, 240)
    const { rerender } = render(<Wheel columns={[col({ items: MONTHS, selectedValue: "1", ariaLabel: "Month" })]} />)
    rerender(<Wheel columns={[col({ items: MONTHS, selectedValue: "2", ariaLabel: "Month" })]} />)
    // prefers-reduced-motion → the glide collapses to behaviour "auto".
    expect(scrollToMock).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "auto" }))
  })
})

// ---------------------------------------------------------------------------
// 4. Accessibility
// ---------------------------------------------------------------------------
describe("Wheel — a11y", () => {
  it("has no axe violations with two columns", async () => {
    const { container } = render(
      <Wheel
        ariaLabel="Month and year"
        columns={[col({ items: MONTHS, ariaLabel: "Month" }), col({ items: YEARS, ariaLabel: "Year" })]}
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})
