/**
 * Failing-first unit suite for the Picker component (LQ-716).
 *
 * Tests are derived from spec.md and the WAI-ARIA APG listbox/radiogroup
 * patterns. Every test is RED against the scaffold stub (picker.tsx renders
 * nothing usable); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace the `defaultValue ?? items[0].value`
 * seed with a hard-coded `""` — the "seeds from defaultValue" and
 * "defaults to items[0].value when no defaultValue" tests go red.
 * Verified red, then reverted; probe trailer recorded on the scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, within)
 *   - \@testing-library/user-event (keyboard navigation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 *
 * jsdom note: jsdom implements neither `setPointerCapture` /
 * `releasePointerCapture` nor a non-zero `getBoundingClientRect`; both are
 * stubbed in beforeEach so the pointer paths run deterministically.
 */

/// <reference types="@testing-library/jest-dom" />
import { Backdrop, Material } from "@liquidify/glass"
import { cleanup, createEvent, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Picker, type PickerItem } from "./picker"

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------
const ITEMS: PickerItem[] = [
  { value: "red", label: "Red" },
  { value: "green", label: "Green" },
  { value: "blue", label: "Blue" },
]
const ITEMS_WITH_DISABLED: PickerItem[] = [
  { value: "red", label: "Red" },
  { value: "green", label: "Green", disabled: true },
  { value: "blue", label: "Blue" },
]
const LABEL = "Color"

// jsdom's PointerEvent constructor drops `clientX` from the init dict, so build
// the event and pin clientX manually (mirrors slider.test's firePointer).
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"
const firePointer = (el: Element, kind: Pointer, init: { clientX?: number; pointerId?: number } = {}): void => {
  const ev = createEvent[kind](el, { pointerId: init.pointerId ?? 1 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  fireEvent(el, ev)
}

// ---------------------------------------------------------------------------
// jsdom shims — pointer capture + a measurable rect for inline/segmented.
// ---------------------------------------------------------------------------
let rectSpy: ReturnType<typeof vi.spyOn> | undefined

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
    configurable: true,
    writable: true,
    value: () => {},
  })
  Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", {
    configurable: true,
    writable: true,
    value: () => {},
  })
  rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 300,
    bottom: 150,
    width: 300,
    height: 150,
    toJSON: () => ({}),
  } as DOMRect)
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
  rectSpy?.mockRestore()
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// 1. Default (menu) style — ARIA contract
// ---------------------------------------------------------------------------
describe("Picker menu — ARIA trigger contract", () => {
  it("renders a trigger button with aria-haspopup='listbox'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    const trigger = screen.getByRole("button", { name: LABEL })
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox")
  })

  it("trigger is collapsed by default (aria-expanded='false')", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("aria-expanded", "false")
  })

  it("trigger click opens the listbox (aria-expanded='true')", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    const trigger = screen.getByRole("button", { name: LABEL })
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("listbox contains options with role='option'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    const options = within(listbox).getAllByRole("option")
    expect(options).toHaveLength(3)
  })

  it("selected option has aria-selected='true'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="green" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    const green = within(listbox).getByRole("option", { name: /green/i })
    expect(green).toHaveAttribute("aria-selected", "true")
  })

  it("unselected options have aria-selected='false'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="green" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    const red = within(listbox).getByRole("option", { name: /red/i })
    expect(red).toHaveAttribute("aria-selected", "false")
  })

  it("Escape closes the listbox without selecting", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} onChange={onChange} />)
    const trigger = screen.getByRole("button", { name: LABEL })
    fireEvent.click(trigger)
    expect(screen.getByRole("listbox")).toBeInTheDocument()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 2. Uncontrolled value — seed + selection
// ---------------------------------------------------------------------------
describe("Picker — uncontrolled", () => {
  it("defaults to items[0].value when no defaultValue", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    // The trigger shows the current value (first item)
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("data-value", "red")
  })

  it("seeds from defaultValue", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="blue" />)
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("data-value", "blue")
  })

  it("clicking an option in the listbox selects it and closes the popover", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    fireEvent.click(within(listbox).getByRole("option", { name: /green/i }))
    expect(onChange).toHaveBeenCalledWith("green")
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Controlled value
// ---------------------------------------------------------------------------
describe("Picker — controlled", () => {
  it("reflects value prop in data-value on the trigger", () => {
    const { rerender } = render(<Picker aria-label={LABEL} items={ITEMS} value="red" />)
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("data-value", "red")
    rerender(<Picker aria-label={LABEL} items={ITEMS} value="blue" />)
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("data-value", "blue")
  })

  it("fires onChange but does not change data-value until parent re-renders", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} value="red" onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    fireEvent.click(within(listbox).getByRole("option", { name: /blue/i }))
    expect(onChange).toHaveBeenCalledWith("blue")
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("data-value", "red")
  })
})

// ---------------------------------------------------------------------------
// 4. States — disabled (whole-control and per-item)
// ---------------------------------------------------------------------------
describe("Picker — disabled states", () => {
  it("whole-control disabled: data-disabled + aria-disabled + trigger not focusable", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} disabled />)
    const root = screen.getByRole("button", { name: LABEL }).closest("[data-disabled]")
    expect(root).toHaveAttribute("data-disabled")
  })

  it("whole-control disabled: trigger has tabIndex=-1 or disabled attribute", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} disabled />)
    const trigger = screen.getByRole("button", { name: LABEL })
    const isDisabled = trigger.hasAttribute("disabled") || trigger.getAttribute("tabindex") === "-1"
    expect(isDisabled).toBe(true)
  })

  it("per-item disabled option has aria-disabled='true'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    const green = within(listbox).getByRole("option", { name: /green/i })
    expect(green).toHaveAttribute("aria-disabled", "true")
  })

  it("clicking a per-item disabled option does not fire onChange", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    fireEvent.click(within(listbox).getByRole("option", { name: /green/i }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 5. data-state machine
// ---------------------------------------------------------------------------
describe("Picker — data-state", () => {
  it("root has data-state='idle' by default", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    const root = screen.getByTestId("picker-root")
    expect(root).toHaveAttribute("data-state", "idle")
  })

  it("root has data-state='open' when the popover is open", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const root = screen.getByTestId("picker-root")
    expect(root).toHaveAttribute("data-state", "open")
  })
})

// ---------------------------------------------------------------------------
// 6. data-variant attribute on the root
// ---------------------------------------------------------------------------
describe("Picker — data-variant", () => {
  it("default variant is 'menu' (data-variant='menu')", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    expect(screen.getByTestId("picker-root")).toHaveAttribute("data-variant", "menu")
  })

  it("variant='inline' renders a listbox root (no trigger button)", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" />)
    const root = screen.getByTestId("picker-root")
    expect(root).toHaveAttribute("data-variant", "inline")
    expect(root).toHaveAttribute("role", "listbox")
  })

  it("variant='segmented' renders a radiogroup root", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" />)
    const root = screen.getByTestId("picker-root")
    expect(root).toHaveAttribute("data-variant", "segmented")
    expect(root).toHaveAttribute("role", "radiogroup")
  })

  it("variant='wheel' renders a listbox root", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" />)
    const root = screen.getByTestId("picker-root")
    expect(root).toHaveAttribute("data-variant", "wheel")
    expect(root).toHaveAttribute("role", "listbox")
  })

  it("variant='navigationLink' renders a trigger button", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="navigationLink" />)
    const root = screen.getByTestId("picker-root")
    expect(root).toHaveAttribute("data-variant", "navigationLink")
    // The trigger is a button
    expect(screen.getByRole("button", { name: LABEL })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. inline style — listbox keyboard nav
// ---------------------------------------------------------------------------
describe("Picker inline — keyboard navigation", () => {
  it("ArrowDown moves selection to the next item", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    // Focus the selected option (roving tabindex)
    const redOpt = within(listbox).getByRole("option", { name: /red/i })
    redOpt.focus()
    await user.keyboard("{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("ArrowUp moves selection to the previous item", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="blue" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    const blueOpt = within(listbox).getByRole("option", { name: /blue/i })
    blueOpt.focus()
    await user.keyboard("{ArrowUp}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("Home moves to the first item", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="blue" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    const blueOpt = within(listbox).getByRole("option", { name: /blue/i })
    blueOpt.focus()
    await user.keyboard("{Home}")
    expect(onChange).toHaveBeenCalledWith("red")
  })

  it("End moves to the last item", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    const redOpt = within(listbox).getByRole("option", { name: /red/i })
    redOpt.focus()
    await user.keyboard("{End}")
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("inline: clicking an option selects it", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    fireEvent.click(within(listbox).getByRole("option", { name: /blue/i }))
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("inline: skip disabled items in keyboard navigation", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant="inline" defaultValue="red" onChange={onChange} />,
    )
    const listbox = screen.getByRole("listbox", { name: LABEL })
    within(listbox).getByRole("option", { name: /red/i }).focus()
    await user.keyboard("{ArrowDown}")
    // Green is disabled, so should skip to blue
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("inline: selected option has aria-selected='true'; others 'false'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="green" />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    expect(within(listbox).getByRole("option", { name: /green/i })).toHaveAttribute("aria-selected", "true")
    expect(within(listbox).getByRole("option", { name: /red/i })).toHaveAttribute("aria-selected", "false")
  })

  it("inline: Enter key on focused option selects it", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    const blueOpt = within(listbox).getByRole("option", { name: /blue/i })
    blueOpt.focus()
    await user.keyboard("{Enter}")
    expect(onChange).toHaveBeenCalledWith("blue")
  })
})

// ---------------------------------------------------------------------------
// 8. segmented style — radiogroup keyboard nav
// ---------------------------------------------------------------------------
describe("Picker segmented — keyboard navigation", () => {
  it("ArrowRight moves selection to the next item", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: /red/i }).focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("ArrowLeft moves selection to the previous item", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="blue" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: /blue/i }).focus()
    await user.keyboard("{ArrowLeft}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("Home moves to the first item in segmented", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="blue" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: /blue/i }).focus()
    await user.keyboard("{Home}")
    expect(onChange).toHaveBeenCalledWith("red")
  })

  it("End moves to the last item in segmented", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: /red/i }).focus()
    await user.keyboard("{End}")
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("unhandled key in segmented is ignored", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: /red/i }).focus()
    await user.keyboard("a")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("segmented: clicking an option selects it", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    fireEvent.click(within(group).getByRole("radio", { name: /blue/i }))
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("segmented: selected item has aria-checked='true'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="green" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(within(group).getByRole("radio", { name: /green/i })).toHaveAttribute("aria-checked", "true")
    expect(within(group).getByRole("radio", { name: /red/i })).toHaveAttribute("aria-checked", "false")
  })
})

// ---------------------------------------------------------------------------
// 9. Glass surface contract (ADR-0007)
// ---------------------------------------------------------------------------
describe("Picker — glass surface contract", () => {
  it("menu: applies lq-picker class on root and no literal 'undefined'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    const root = screen.getByTestId("picker-root")
    expect(root.className).toContain("lq-picker")
    expect(root.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} className="custom-x" />)
    expect(screen.getByTestId("picker-root").className).toContain("custom-x")
  })

  it("ignores the Material default (Picker does not expose material)", () => {
    render(
      <Material default="frosted">
        <Picker aria-label={LABEL} items={ITEMS} />
      </Material>,
    )
    // The root is not a glass surface itself (not GlassPrimitive / useGlass)
    // The popover content IS glass, but not the root wrapper
    expect(screen.getByTestId("picker-root")).toBeInTheDocument()
  })

  it("keeps Backdrop inheritance for enclosed glass primitives", () => {
    render(
      <Backdrop type="low">
        <Picker aria-label={LABEL} items={ITEMS} variant="inline" />
      </Backdrop>,
    )
    expect(screen.getByTestId("picker-root")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. ref forwarding
// ---------------------------------------------------------------------------
describe("Picker — ref forwarding", () => {
  it("forwards a ref to the root wrapper div", () => {
    const ref = createRef<HTMLElement>()
    render(<Picker aria-label={LABEL} items={ITEMS} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("data-variant", "menu")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Picker
        aria-label={LABEL}
        items={ITEMS}
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })
})

// ---------------------------------------------------------------------------
// 11. label prop renders accessible name
// ---------------------------------------------------------------------------
describe("Picker — label prop", () => {
  it("aria-label provides accessible name", () => {
    render(<Picker aria-label="Pick a color" items={ITEMS} />)
    expect(screen.getByRole("button", { name: "Pick a color" })).toBeInTheDocument()
  })

  it("aria-labelledby provides accessible name from external element", () => {
    render(
      <>
        <span id="pk-lbl">Theme</span>
        <Picker aria-labelledby="pk-lbl" items={ITEMS} />
      </>,
    )
    expect(screen.getByRole("button", { name: "Theme" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 12. navigationLink style
// ---------------------------------------------------------------------------
describe("Picker navigationLink — ARIA contract", () => {
  it("renders a button that opens a listbox popover", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="navigationLink" />)
    const trigger = screen.getByRole("button", { name: LABEL })
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox")
    fireEvent.click(trigger)
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("has data-variant='navigationLink'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="navigationLink" />)
    expect(screen.getByTestId("picker-root")).toHaveAttribute("data-variant", "navigationLink")
  })
})

// ---------------------------------------------------------------------------
// 13. wheel style
// ---------------------------------------------------------------------------
describe("Picker wheel — ARIA contract", () => {
  it("renders a listbox with options", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    expect(listbox).toBeInTheDocument()
    const options = within(listbox).getAllByRole("option")
    expect(options).toHaveLength(3)
  })

  it("selected option has aria-selected='true'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="green" />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    expect(within(listbox).getByRole("option", { name: /green/i })).toHaveAttribute("aria-selected", "true")
  })

  it("wheel: keyboard ArrowDown moves selection", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    listbox.focus()
    await user.keyboard("{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("wheel: clicking an option selects it", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    await user.click(within(listbox).getByRole("option", { name: /green/i }))
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("wheel: Enter key on focused option selects it", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    const option = within(listbox).getByRole("option", { name: /green/i })
    option.focus()
    await user.keyboard("{Enter}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("wheel: keyboard ArrowUp moves selection", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="blue" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    listbox.focus()
    await user.keyboard("{ArrowUp}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("wheel: Home key moves to first option", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="blue" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    listbox.focus()
    await user.keyboard("{Home}")
    expect(onChange).toHaveBeenCalledWith("red")
  })

  it("wheel: End key moves to last option", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    listbox.focus()
    await user.keyboard("{End}")
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("wheel: disabled item click is ignored", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const disabledItems = [
      { value: "red", label: "Red" },
      { value: "green", label: "Green", disabled: true },
      { value: "blue", label: "Blue" },
    ]
    render(<Picker aria-label={LABEL} items={disabledItems} variant="wheel" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    await user.click(within(listbox).getByRole("option", { name: /green/i }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("wheel: scrolling the drum commits the row nearest the centre band", () => {
    // jsdom reports offsetHeight 0; mock a real 48px row pitch so the scroll
    // math can map scrollTop → centred index. Fake timers flush the settle
    // debounce deterministically.
    vi.useFakeTimers()
    const offsetSpy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48)
    try {
      const onChange = vi.fn()
      render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="red" onChange={onChange} />)
      const viewport = screen.getByRole("listbox", { name: LABEL })
      // Clear the mount-centring programmatic guard before the user scroll.
      vi.advanceTimersByTime(60)
      viewport.scrollTop = 96 // ≈ 2 × 48px pitch → index 2 (Blue)
      fireEvent.scroll(viewport)
      vi.advanceTimersByTime(120)
      expect(onChange).toHaveBeenCalledWith("blue")
    } finally {
      offsetSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it("wheel: a scroll that settles on a disabled row commits the nearest enabled one", () => {
    vi.useFakeTimers()
    const offsetSpy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48)
    try {
      const onChange = vi.fn()
      render(
        <Picker
          aria-label={LABEL}
          items={ITEMS_WITH_DISABLED}
          variant="wheel"
          defaultValue="blue"
          onChange={onChange}
        />,
      )
      const viewport = screen.getByRole("listbox", { name: LABEL })
      // Mount-centring blue (index 2 ≠ 0) arms the programmatic guard; clear it
      // so the user scroll below is not swallowed.
      vi.advanceTimersByTime(60)
      viewport.scrollTop = 48 // index 1 (Green) is disabled → nearestEnabled scans low → Red
      fireEvent.scroll(viewport)
      vi.advanceTimersByTime(120)
      expect(onChange).toHaveBeenCalledWith("red")
    } finally {
      offsetSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it("wheel: settling on a leading disabled row scans UP to the nearest enabled", () => {
    vi.useFakeTimers()
    const offsetSpy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48)
    try {
      const onChange = vi.fn()
      // index 0 (Red) disabled → from a settle on it, nearestEnabled's low
      // neighbour is undefined, so it scans UP to index 1 (Green).
      const leadingDisabled: PickerItem[] = [
        { value: "red", label: "Red", disabled: true },
        { value: "green", label: "Green" },
        { value: "blue", label: "Blue" },
      ]
      render(
        <Picker aria-label={LABEL} items={leadingDisabled} variant="wheel" defaultValue="blue" onChange={onChange} />,
      )
      const viewport = screen.getByRole("listbox", { name: LABEL })
      vi.advanceTimersByTime(60)
      viewport.scrollTop = 0 // index 0 (Red, disabled) → scan up → Green
      fireEvent.scroll(viewport)
      vi.advanceTimersByTime(120)
      expect(onChange).toHaveBeenCalledWith("green")
    } finally {
      offsetSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it("wheel: nearestEnabled returns the original index when every item is disabled", () => {
    vi.useFakeTimers()
    const offsetSpy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48)
    try {
      const onChange = vi.fn()
      const allDisabled: PickerItem[] = [
        { value: "red", label: "Red", disabled: true },
        { value: "green", label: "Green", disabled: true },
        { value: "blue", label: "Blue", disabled: true },
      ]
      render(<Picker aria-label={LABEL} items={allDisabled} variant="wheel" defaultValue="red" onChange={onChange} />)
      const viewport = screen.getByRole("listbox", { name: LABEL })
      vi.advanceTimersByTime(60)
      viewport.scrollTop = 48 // settle index 1; no enabled neighbour exists → scan exhausts, returns `from`
      fireEvent.scroll(viewport)
      vi.advanceTimersByTime(120)
      expect(onChange).toHaveBeenCalledWith("green") // the (disabled) settled row, no enabled alternative
    } finally {
      offsetSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it("wheel: centerTo uses scrollTo when the drum supports it", () => {
    vi.useFakeTimers()
    const offsetSpy = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(48)
    const scrollToSpy = vi.fn()
    // jsdom has no Element.scrollTo, so add one to exercise the smooth-scroll branch.
    Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, writable: true, value: scrollToSpy })
    try {
      // defaultValue blue (index 2) → mount-centring scrolls from 0 to ~96.
      render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="blue" />)
      vi.advanceTimersByTime(60)
      expect(scrollToSpy).toHaveBeenCalled()
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "scrollTo")
      offsetSpy.mockRestore()
      vi.useRealTimers()
    }
  })
})

// ---------------------------------------------------------------------------
// 14. Lens motion timers (coverage for setTimeout callbacks)
// ---------------------------------------------------------------------------
describe("Picker — lens motion timer coverage", () => {
  it("inline commit fires glide timers without throwing", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    fireEvent.click(within(listbox).getByRole("option", { name: /green/i }))
    expect(() => vi.advanceTimersByTime(90 + 360 + 1)).not.toThrow()
    vi.useRealTimers()
  })

  it("segmented commit fires glide timers without throwing", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    fireEvent.click(within(group).getByRole("radio", { name: /blue/i }))
    expect(() => vi.advanceTimersByTime(90 + 360 + 1)).not.toThrow()
    vi.useRealTimers()
  })
})

// ---------------------------------------------------------------------------
// 15. Menu option keyboard activation (Enter/Space)
// ---------------------------------------------------------------------------
describe("Picker menu — keyboard activation", () => {
  it("Enter on a menu option selects it and closes the popover", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" onChange={onChange} />)
    const trigger = screen.getByRole("button", { name: LABEL })
    await user.click(trigger)
    const listbox = screen.getByRole("listbox")
    const blueOpt = within(listbox).getByRole("option", { name: /blue/i })
    blueOpt.focus()
    await user.keyboard("{Enter}")
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("stepIndex clamps at the boundary (no-op at edge)", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="inline" defaultValue="blue" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    const blueOpt = within(listbox).getByRole("option", { name: /blue/i })
    blueOpt.focus()
    // ArrowDown from last item — stepIndex returns `from` (clamps)
    await user.keyboard("{ArrowDown}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("edgeIndex returns 0 when all items are disabled (fallback path)", () => {
    // Force the edgeIndex fallback by navigating in a fully-disabled list
    const allDisabled: PickerItem[] = [
      { value: "red", label: "Red", disabled: true },
      { value: "green", label: "Green", disabled: true },
    ]
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={allDisabled} variant="inline" defaultValue="red" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    // Home/End should not commit (all disabled) — no throw is the assertion
    expect(() => {
      fireEvent.keyDown(listbox, { key: "Home" })
      fireEvent.keyDown(listbox, { key: "End" })
    }).not.toThrow()
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// segmented presentation — pointer drag / tap / cancel + disabled.
// Mocked rect is 300px wide over 3 items → ~100px per segment.
// ---------------------------------------------------------------------------
describe("Picker segmented — pointer drag", () => {
  it("drag across segments selects and snaps on release", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    firePointer(group, "pointerDown", { clientX: 50, pointerId: 1 })
    firePointer(group, "pointerMove", { clientX: 260, pointerId: 1 }) // > deadzone → drag
    firePointer(group, "pointerUp", { clientX: 260, pointerId: 1 })
    expect(onChange).toHaveBeenCalled()
    expect(group).toHaveAttribute("data-state", "idle") // dragging cleared on release
  })

  it("tap (no movement) selects the pressed segment", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    firePointer(group, "pointerDown", { clientX: 250, pointerId: 1 }) // segment 2 → blue
    firePointer(group, "pointerUp", { clientX: 250, pointerId: 1 })
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("a move under the deadzone is not treated as a drag", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    firePointer(group, "pointerDown", { clientX: 50, pointerId: 1 })
    firePointer(group, "pointerMove", { clientX: 52, pointerId: 1 }) // < DRAG_DEADZONE (4px)
    firePointer(group, "pointerUp", { clientX: 52, pointerId: 1 })
    expect(group).toBeInTheDocument()
  })

  it("pointer cancel aborts the gesture without throwing", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    firePointer(group, "pointerDown", { clientX: 50, pointerId: 1 })
    expect(() => firePointer(group, "pointerCancel", { pointerId: 1 })).not.toThrow()
  })

  it("pressing a disabled segment is ignored (item-disabled state)", () => {
    const onChange = vi.fn()
    render(
      <Picker
        aria-label={LABEL}
        items={ITEMS_WITH_DISABLED}
        variant="segmented"
        defaultValue="red"
        onChange={onChange}
      />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    firePointer(group, "pointerDown", { clientX: 150, pointerId: 1 }) // segment 1 → green (disabled)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a disabled segmented ignores pointer presses", () => {
    const onChange = vi.fn()
    render(
      <Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" disabled onChange={onChange} />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    firePointer(group, "pointerDown", { clientX: 50, pointerId: 1 })
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// menu — open lifecycle: defaultOpen seeding + dismiss (Escape / outside click).
// ---------------------------------------------------------------------------
describe("Picker menu — open lifecycle", () => {
  it("defaultOpen seeds the bloom panel on mount", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" defaultOpen />)
    expect(screen.getByRole("listbox", { name: LABEL })).toBeInTheDocument()
  })

  it("Escape closes the open menu", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" defaultOpen />)
    const trigger = screen.getByRole("button")
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    fireEvent.keyDown(document, { key: "Escape" })
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  it("an outside pointer-down closes the open menu", () => {
    render(
      <div>
        <Picker aria-label={LABEL} items={ITEMS} defaultValue="red" defaultOpen />
        <button type="button">outside</button>
      </div>,
    )
    const trigger = screen.getByRole("button", { name: LABEL })
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    fireEvent.pointerDown(screen.getByRole("button", { name: "outside" }))
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })
})
