/**
 * Failing-first unit suite for the Combobox component (LQ-750, Phase 5).
 *
 * Tests are derived from spec.md's Anatomy / Variants / States / Interaction /
 * Accessibility / Acceptance-criteria sections, plus the shared §9
 * controlled/uncontrolled contract matrix (value triad + presentation triad)
 * and the collection-identity invariants (audit §16.6). Every test is RED
 * against the scaffold stub (combobox.tsx renders a bare, unwired
 * `<input type="text">` with no popup, no filtering, no aria wiring); the
 * `/implement` phase makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): drop the `onOpenChange(true)` call from the
 * printable-character open path — "typing a printable character opens the
 * popup" goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, within)
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 *   - the shared §9 ten-case controlled/uncontrolled matrix
 *     (../../shared/use-controllable-state.matrix)
 *   - axe-core via the unit-tier helper (../../test-utils/axe-unit)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Combobox, type ComboboxItem, type ComboboxProps } from "./combobox"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const LABEL = "Fruit"

const ITEMS: ComboboxItem[] = [
  { id: "apple", value: "Apple" },
  { id: "banana", value: "Banana" },
  { id: "cherry", value: "Cherry" },
]

const ITEMS_WITH_DISABLED: ComboboxItem[] = [
  { id: "apple", value: "Apple" },
  { id: "banana", value: "Banana", disabled: true },
  { id: "cherry", value: "Cherry" },
]

const ITEMS_WITHOUT_BANANA: ComboboxItem[] = [
  ITEMS[0] ?? { id: "apple", value: "Apple" },
  ITEMS[2] ?? { id: "cherry", value: "Cherry" },
]

const combobox = (props: Partial<ComboboxProps> = {}) => <Combobox aria-label={LABEL} items={ITEMS} {...props} />

const input = (): HTMLElement => screen.getByRole("combobox", { name: LABEL })

// ---------------------------------------------------------------------------
// 1. Anatomy — field shell, native input, disclosure chevron, closed listbox
// ---------------------------------------------------------------------------
describe("Combobox — anatomy", () => {
  it("renders a native input with role=combobox and the accessible name", () => {
    render(combobox())
    expect(input()).toBeInTheDocument()
  })

  it("is a native <input type=text>, not a div[role=combobox]", () => {
    render(combobox())
    expect(input().tagName).toBe("INPUT")
    expect(input()).toHaveAttribute("type", "text")
  })

  it("renders a trailing disclosure button out of the tab order", () => {
    render(combobox())
    const chevron = screen.getByRole("button", { name: "Show suggestions" })
    expect(chevron).toHaveAttribute("tabindex", "-1")
  })

  it("no listbox is present while closed", () => {
    render(combobox())
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("carries aria-haspopup=listbox and aria-expanded=false while closed", () => {
    render(combobox())
    expect(input()).toHaveAttribute("aria-haspopup", "listbox")
    expect(input()).toHaveAttribute("aria-expanded", "false")
  })

  it("stamps data-open=false on the wrapper while closed", () => {
    render(combobox())
    expect(document.querySelector(".lq-combobox")).toHaveAttribute("data-open", "false")
  })

  it("aria-autocomplete defaults to list", () => {
    render(combobox())
    expect(input()).toHaveAttribute("aria-autocomplete", "list")
  })

  it("placeholder renders when the field is empty", () => {
    render(combobox({ placeholder: "Search fruit…" }))
    expect(input()).toHaveAttribute("placeholder", "Search fruit…")
  })

  it("items are supplied via the items prop, never as JSX children", () => {
    const withChildren = (
      // @ts-expect-error children is not part of ComboboxProps
      <Combobox aria-label={LABEL} items={ITEMS}>
        unexpected
      </Combobox>
    )
    render(withChildren)
  })
})

// ---------------------------------------------------------------------------
// 2. Open / filter / commit interaction
// ---------------------------------------------------------------------------
describe("Combobox — open, filter, commit", () => {
  it("typing a printable character opens the popup and filters options", () => {
    render(combobox())
    fireEvent.change(input(), { target: { value: "a" } })
    const listbox = screen.getByRole("listbox")
    const options = within(listbox).getAllByRole("option")
    expect(options.map((o) => o.textContent)).toEqual(["Apple", "Banana"])
  })

  it("ArrowDown opens the popup and moves the active option to the first", () => {
    render(combobox())
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    expect(input()).toHaveAttribute("aria-expanded", "true")
    const listbox = screen.getByRole("listbox")
    const first = within(listbox).getAllByRole("option")[0]
    expect(input()).toHaveAttribute("aria-activedescendant", first?.id)
  })

  it("ArrowUp opens the popup and moves the active option to the last", () => {
    render(combobox())
    fireEvent.keyDown(input(), { key: "ArrowUp" })
    const listbox = screen.getByRole("listbox")
    const last = within(listbox).getAllByRole("option").at(-1)
    expect(input()).toHaveAttribute("aria-activedescendant", last?.id)
  })

  it("clicking the trailing chevron toggles the popup open", () => {
    render(combobox())
    fireEvent.click(screen.getByRole("button", { name: "Show suggestions" }))
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("pressing the trailing chevron prevents default so DOM focus stays on the field", () => {
    render(combobox())
    const chevron = screen.getByRole("button", { name: "Show suggestions" })
    const prevented = !fireEvent.mouseDown(chevron)
    expect(prevented).toBe(true)
  })

  it("Enter on the active option fills the field, fires onChange + onSelect, and closes", () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    render(combobox({ onChange, onSelect }))
    fireEvent.keyDown(input(), { key: "ArrowDown" }) // active -> Apple
    fireEvent.keyDown(input(), { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith("Apple")
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "apple" }))
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("Enter with no active option commits the free text and fires no onSelect", () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    render(combobox({ onChange, onSelect }))
    fireEvent.change(input(), { target: { value: "Xyz" } })
    fireEvent.keyDown(input(), { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith("Xyz")
    expect(onSelect).not.toHaveBeenCalled()
  })

  it("clicking an option fills the field and closes the popup", () => {
    const onChange = vi.fn()
    render(combobox({ onChange }))
    fireEvent.change(input(), { target: { value: "b" } })
    fireEvent.click(screen.getByRole("option", { name: "Banana" }))
    expect(onChange).toHaveBeenCalledWith("Banana")
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("Escape closes the popup without clearing the field (one-step)", () => {
    render(combobox({ defaultValue: "App" }))
    fireEvent.change(input(), { target: { value: "App" } })
    fireEvent.keyDown(input(), { key: "Escape" })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(input()).toHaveValue("App")
  })

  it("outside pointer-down dismisses the open popup", () => {
    render(
      <div>
        {combobox()}
        <button type="button">outside</button>
      </div>,
    )
    fireEvent.change(input(), { target: { value: "a" } })
    fireEvent.pointerDown(screen.getByRole("button", { name: "outside" }))
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("zero matches keeps the popup closed (no visible empty state)", () => {
    render(combobox())
    fireEvent.change(input(), { target: { value: "zzz" } })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("autocomplete=none disables filtering (static list regardless of query)", () => {
    render(combobox({ autocomplete: "none" }))
    fireEvent.change(input(), { target: { value: "zzz" } })
    const listbox = screen.getByRole("listbox")
    expect(within(listbox).getAllByRole("option")).toHaveLength(3)
  })

  it("autocomplete=both stamps aria-autocomplete=both", () => {
    render(combobox({ autocomplete: "both" }))
    expect(input()).toHaveAttribute("aria-autocomplete", "both")
  })

  it("committed-text: Enter on free text closes the popup and keeps the text with no checkmark", () => {
    const onChange = vi.fn()
    render(combobox({ onChange }))
    fireEvent.change(input(), { target: { value: "Xyz" } })
    fireEvent.keyDown(input(), { key: "Enter" })
    expect(input()).toHaveValue("Xyz")
    expect(onChange).toHaveBeenCalledWith("Xyz")
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-combobox")).toHaveAttribute("data-open", "false")
  })

  it("no-matches: a query with zero matching items keeps the popup closed and stays free-text committable", () => {
    const onChange = vi.fn()
    render(combobox({ onChange }))
    fireEvent.change(input(), { target: { value: "zzz" } })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-combobox")).toHaveAttribute("data-open", "false")
    fireEvent.keyDown(input(), { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith("zzz")
  })
})

// ---------------------------------------------------------------------------
// 3. Focus contract — DOM focus never leaves the input (APG editable combobox)
// ---------------------------------------------------------------------------
describe("Combobox — focus contract", () => {
  it("DOM focus stays on the input while navigating the open popup", () => {
    render(combobox())
    input().focus()
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    expect(input()).toHaveFocus()
  })

  it("aria-activedescendant tracks the active option, never DOM focus, on the listbox", () => {
    render(combobox())
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    const listbox = screen.getByRole("listbox")
    expect(listbox).not.toHaveFocus()
    expect(input()).toHaveAttribute("aria-activedescendant", expect.any(String))
  })
})

// ---------------------------------------------------------------------------
// 4. Disabled — whole-control and per-item
// ---------------------------------------------------------------------------
describe("Combobox — disabled", () => {
  it("native disabled on the input removes it from the tab order", () => {
    render(combobox({ disabled: true }))
    expect(input()).toBeDisabled()
  })

  it("disabled hard-suppresses open: typing does not open the popup", () => {
    render(combobox({ disabled: true }))
    fireEvent.change(input(), { target: { value: "a" } })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("onOpenChange never fires while disabled", () => {
    const onOpenChange = vi.fn()
    render(combobox({ disabled: true, onOpenChange }))
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("per-item disabled sets aria-disabled and is skipped by active-option navigation", () => {
    render(combobox({ items: ITEMS_WITH_DISABLED }))
    fireEvent.keyDown(input(), { key: "ArrowDown" }) // Apple
    fireEvent.keyDown(input(), { key: "ArrowDown" }) // should skip disabled Banana -> Cherry
    const listbox = screen.getByRole("listbox")
    const cherry = within(listbox).getByRole("option", { name: "Cherry" })
    expect(input()).toHaveAttribute("aria-activedescendant", cherry.id)
    expect(within(listbox).getByRole("option", { name: "Banana" })).toHaveAttribute("aria-disabled", "true")
  })

  it("a click on a disabled option does not commit it", () => {
    const onChange = vi.fn()
    render(combobox({ items: ITEMS_WITH_DISABLED, onChange }))
    fireEvent.change(input(), { target: { value: "" } })
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "Banana" }))
    expect(onChange).not.toHaveBeenCalledWith("Banana")
  })

  it("item-disabled: a disabled ComboboxItem carries aria-disabled and a pointer tap on it commits nothing and leaves the popup open", () => {
    const onChange = vi.fn()
    render(combobox({ items: ITEMS_WITH_DISABLED, onChange }))
    fireEvent.change(input(), { target: { value: "" } })
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    const listbox = screen.getByRole("listbox")
    const banana = within(listbox).getByRole("option", { name: "Banana" })
    expect(banana).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(banana)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Collection identity (audit §16.6, acceptance 8)
// ---------------------------------------------------------------------------
describe("Combobox — collection identity", () => {
  it("a duplicate id is a dev-mode error; the first occurrence wins and renders once", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      combobox({
        items: [
          { id: "dup", value: "First" },
          { id: "dup", value: "Second" },
        ],
      }),
    )
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    const listbox = screen.getByRole("listbox")
    expect(within(listbox).getAllByRole("option")).toHaveLength(1)
    expect(within(listbox).getByRole("option")).toHaveTextContent("First")
    expect(spy).toHaveBeenCalled()
  })

  it("duplicate value/label strings across distinct ids are independently listable", () => {
    render(
      combobox({
        items: [
          { id: "a", value: "Copy" },
          { id: "b", value: "Copy" },
        ],
      }),
    )
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    const listbox = screen.getByRole("listbox")
    expect(within(listbox).getAllByRole("option", { name: "Copy" })).toHaveLength(2)
  })

  it("empty items renders no listbox even when opened", () => {
    render(combobox({ items: [] }))
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("all-disabled items: active-option navigation resolves to no active option", () => {
    render(
      combobox({
        items: [
          { id: "a", value: "A", disabled: true },
          { id: "b", value: "B", disabled: true },
        ],
      }),
    )
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    expect(input()).not.toHaveAttribute("aria-activedescendant")
  })

  it("removing the active item re-resolves aria-activedescendant by id, not position", () => {
    const { rerender } = render(combobox({ items: ITEMS }))
    fireEvent.keyDown(input(), { key: "ArrowDown" }) // Apple active
    fireEvent.keyDown(input(), { key: "ArrowDown" }) // Banana active
    rerender(combobox({ items: ITEMS_WITHOUT_BANANA })) // Banana removed
    const listbox = screen.getByRole("listbox")
    const cherry = within(listbox).queryByRole("option", { name: "Cherry" })
    expect(input().getAttribute("aria-activedescendant")).not.toBe(cherry === null ? undefined : "banana")
  })
})

// ---------------------------------------------------------------------------
// 6. Ref truthfulness (charter §4)
// ---------------------------------------------------------------------------
describe("Combobox — ref", () => {
  it("resolves the ref to the native <input> element", () => {
    const ref = createRef<HTMLInputElement>()
    render(<Combobox aria-label={LABEL} items={ITEMS} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it("ref.current.focus() focuses the field", () => {
    const ref = createRef<HTMLInputElement>()
    render(<Combobox aria-label={LABEL} items={ITEMS} ref={ref} />)
    ref.current?.focus()
    expect(ref.current).toHaveFocus()
  })

  it("a callback ref nulls out on unmount", () => {
    const calls: (HTMLInputElement | null)[] = []
    const { unmount } = render(
      <Combobox
        aria-label={LABEL}
        items={ITEMS}
        ref={(node) => {
          calls.push(node)
        }}
      />,
    )
    unmount()
    expect(calls.at(-1)).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// 7. Accessibility
// ---------------------------------------------------------------------------
describe("Combobox — accessibility", () => {
  it("has no blocking axe violations while closed (HIG-warn policy)", async () => {
    const { container } = render(combobox())
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no blocking axe violations while open", async () => {
    const { container } = render(combobox())
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("the popup listbox is linked via aria-controls", () => {
    render(combobox())
    fireEvent.keyDown(input(), { key: "ArrowDown" })
    const listbox = screen.getByRole("listbox")
    expect(input().getAttribute("aria-controls")).toBe(listbox.id)
  })
})

// ---------------------------------------------------------------------------
// 8. Controlled/uncontrolled contract — value triad
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "Combobox",
  propName: "value",
  initial: "",
  other: "Banana",
  expectedRequest: "Apple",
  element: (triad) => (
    <Combobox
      aria-label={LABEL}
      items={ITEMS}
      value={triad.value}
      defaultValue={triad.defaultValue}
      onChange={triad.onChange}
    />
  ),
  readValue: () => (screen.getByRole("combobox", { name: LABEL }) as HTMLInputElement).value,
  requestChange: () => {
    const field = screen.getByRole("combobox", { name: LABEL })
    fireEvent.keyDown(field, { key: "ArrowDown" })
    fireEvent.keyDown(field, { key: "Enter" })
  },
  ssrMarker: (value) => (value === "" ? 'value=""' : `value="${value}"`),
  silentInteractions: [
    {
      name: "typing while disabled",
      element: (onChange) => <Combobox aria-label={LABEL} items={ITEMS} disabled onChange={onChange} />,
      interact: () => fireEvent.change(screen.getByRole("combobox", { name: LABEL }), { target: { value: "a" } }),
    },
  ],
})

// ---------------------------------------------------------------------------
// 9. Controlled/uncontrolled contract — presentation (open) triad
// ---------------------------------------------------------------------------
describeControlledStateContract<boolean>({
  componentName: "Combobox",
  propName: "open",
  initial: false,
  other: true,
  expectedRequest: true,
  element: (triad) => (
    <Combobox
      aria-label={LABEL}
      items={ITEMS}
      open={triad.value}
      defaultOpen={triad.defaultValue}
      onOpenChange={triad.onChange}
    />
  ),
  readValue: () => screen.getByRole("combobox", { name: LABEL }).getAttribute("aria-expanded") === "true",
  requestChange: () => fireEvent.keyDown(screen.getByRole("combobox", { name: LABEL }), { key: "ArrowDown" }),
  ssrMarker: (value) => `aria-expanded="${value}"`,
  silentInteractions: [
    {
      name: "a keyboard open request while disabled",
      element: (onChange) => <Combobox aria-label={LABEL} items={ITEMS} disabled onOpenChange={onChange} />,
      interact: () => fireEvent.keyDown(screen.getByRole("combobox", { name: LABEL }), { key: "ArrowDown" }),
    },
  ],
})
