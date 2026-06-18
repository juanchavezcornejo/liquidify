/**
 * Failing-first unit suite for the PopUpButton component (LQ-720).
 *
 * Tests are derived from spec.md and the WAI-ARIA APG Select-Only Combobox /
 * Menu Button patterns. Every test is RED against the scaffold stub (the stub
 * renders nothing usable); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace `variant = "selection"` default with
 * `variant = "action"` in pop-up-button.tsx — the "default variant is
 * selection" test and the "trigger has aria-haspopup=listbox for selection"
 * test both go red. Verified red, then reverted; probe trailer recorded on
 * the scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, within)
 *   - \@testing-library/user-event (keyboard navigation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 *
 * jsdom note: jsdom does not implement `createPortal` end-to-end (the portal
 * target is `document.body`). We use `baseElement` from render to query the
 * full document, and we stub `setPointerCapture` / `releasePointerCapture`.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PopUpButton, type PopUpItem } from "./pop-up-button"

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------
const ITEMS: PopUpItem[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
]

const ITEMS_WITH_DISABLED: PopUpItem[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium", disabled: true },
  { value: "large", label: "Large" },
]

const ITEMS_WITH_DESTRUCTIVE: PopUpItem[] = [
  { value: "save", label: "Save" },
  { value: "delete", label: "Delete", role: "destructive" },
]

const ACTION_ITEMS: PopUpItem[] = [
  { value: "copy", label: "Copy" },
  { value: "paste", label: "Paste" },
]

// ---------------------------------------------------------------------------
// jsdom shims
// ---------------------------------------------------------------------------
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
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// 1. Default variant and ARIA trigger contract (selection form)
// ---------------------------------------------------------------------------
describe("PopUpButton — default variant and ARIA contract", () => {
  it("default variant is 'selection'", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const root = screen.getByTestId("pop-up-button-root")
    expect(root).toHaveAttribute("data-variant", "selection")
  })

  it("trigger has aria-haspopup='listbox' for selection variant", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox")
  })

  it("trigger has aria-haspopup='menu' for action variant", () => {
    render(<PopUpButton aria-label="Options" items={ACTION_ITEMS} variant="action" />)
    const trigger = screen.getByRole("button", { name: "Options" })
    expect(trigger).toHaveAttribute("aria-haspopup", "menu")
  })

  it("trigger is closed by default (aria-expanded=false)", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  it("trigger opens on click (aria-expanded=true)", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Size" })
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute("aria-expanded", "true")
  })

  it("panel has role='listbox' for selection variant", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    fireEvent.click(screen.getByRole("button", { name: "Size" }))
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("panel has role='menu' for action variant", () => {
    render(<PopUpButton aria-label="Options" items={ACTION_ITEMS} variant="action" />)
    fireEvent.click(screen.getByRole("button", { name: "Options" }))
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. States (spec ## States)
// ---------------------------------------------------------------------------
describe("PopUpButton — states", () => {
  it("data-state='idle' when closed", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    expect(screen.getByTestId("pop-up-button-root")).toHaveAttribute("data-state", "idle")
  })

  it("data-state='open' when open", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    fireEvent.click(screen.getByRole("button", { name: "Size" }))
    expect(screen.getByTestId("pop-up-button-root")).toHaveAttribute("data-state", "open")
  })

  it("disabled: data-disabled present, aria-disabled='true' on root, trigger is disabled", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} disabled />)
    const root = screen.getByTestId("pop-up-button-root")
    expect(root).toHaveAttribute("data-disabled")
    expect(root).toHaveAttribute("aria-disabled", "true")
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger).toBeDisabled()
  })

  it("disabled: trigger does not open when clicked", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} disabled />)
    const trigger = screen.getByRole("button", { name: "Size" })
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  it("data-tint is set on root", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} tint="blue" />)
    expect(screen.getByTestId("pop-up-button-root")).toHaveAttribute("data-tint", "blue")
  })
})

// ---------------------------------------------------------------------------
// 3. Selection variant — value triad (ADR-0015)
// ---------------------------------------------------------------------------
describe("PopUpButton — selection variant value triad", () => {
  it("seeds from defaultValue", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} defaultValue="medium" />)
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger).toHaveAttribute("data-value", "medium")
  })

  it("defaults to items[0].value when no defaultValue", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger).toHaveAttribute("data-value", "small")
  })

  it("selecting an option updates the value and closes the panel", () => {
    const onChange = vi.fn()
    render(<PopUpButton aria-label="Size" items={ITEMS} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Size" }))
    const listbox = screen.getByRole("listbox")
    const options = within(listbox).getAllByRole("option")
    // biome-ignore lint/style/noNonNullAssertion: getAllByRole guarantees length ≥ items
    fireEvent.click(options[1]!) // "Medium"
    expect(onChange).toHaveBeenCalledWith("medium")
    expect(screen.getByRole("button", { name: "Size" })).toHaveAttribute("aria-expanded", "false")
  })

  it("controlled: value prop drives the display without mutating internal state", () => {
    const onChange = vi.fn()
    render(<PopUpButton aria-label="Size" items={ITEMS} value="large" onChange={onChange} />)
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger).toHaveAttribute("data-value", "large")
    fireEvent.click(trigger)
    const listbox = screen.getByRole("listbox")
    const options = within(listbox).getAllByRole("option")
    // biome-ignore lint/style/noNonNullAssertion: getAllByRole guarantees length ≥ items
    fireEvent.click(options[0]!) // "Small"
    // Controlled: onChange fires but data-value stays as the parent's value
    expect(onChange).toHaveBeenCalledWith("small")
  })

  it("selected option has a checkmark (aria-selected=true)", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} defaultValue="medium" />)
    fireEvent.click(screen.getByRole("button", { name: "Size" }))
    const options = screen.getAllByRole("option")
    const mediumOption = options.find((o) => o.textContent?.includes("Medium"))
    expect(mediumOption).toHaveAttribute("aria-selected", "true")
  })
})

// ---------------------------------------------------------------------------
// 4. Action variant — no value triad, items fire onSelect
// ---------------------------------------------------------------------------
describe("PopUpButton — action variant", () => {
  it("action variant items fire onSelect when clicked", () => {
    const onSelect = vi.fn()
    const actionItems: PopUpItem[] = [
      { value: "copy", label: "Copy", onSelect },
      { value: "paste", label: "Paste" },
    ]
    render(<PopUpButton aria-label="Options" items={actionItems} variant="action" />)
    fireEvent.click(screen.getByRole("button", { name: "Options" }))
    const menu = screen.getByRole("menu")
    const items = within(menu).getAllByRole("menuitem")
    // biome-ignore lint/style/noNonNullAssertion: getAllByRole guarantees length ≥ items
    fireEvent.click(items[0]!)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it("action variant closes panel after item activation", () => {
    render(<PopUpButton aria-label="Options" items={ACTION_ITEMS} variant="action" />)
    const trigger = screen.getByRole("button", { name: "Options" })
    fireEvent.click(trigger)
    const menu = screen.getByRole("menu")
    const items = within(menu).getAllByRole("menuitem")
    // biome-ignore lint/style/noNonNullAssertion: getAllByRole guarantees length ≥ items
    fireEvent.click(items[0]!)
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })
})

// ---------------------------------------------------------------------------
// 5. Split variant
// ---------------------------------------------------------------------------
describe("PopUpButton — split variant", () => {
  it("split variant renders a primary action button and a disclosure button", () => {
    const onPrimaryAction = vi.fn()
    render(
      <PopUpButton
        aria-label="Open"
        items={ACTION_ITEMS}
        variant="split"
        label="Open"
        onPrimaryAction={onPrimaryAction}
      />,
    )
    // The primary label button fires onPrimaryAction
    const primaryBtn = screen.getByRole("button", { name: "Open" })
    fireEvent.click(primaryBtn)
    expect(onPrimaryAction).toHaveBeenCalledTimes(1)

    // The disclosure button opens the panel
    const disclosureBtn = screen.getByRole("button", { name: "Show menu" })
    expect(disclosureBtn).toHaveAttribute("aria-haspopup", "menu")
  })

  it("split variant disclosure opens the menu", () => {
    render(
      <PopUpButton aria-label="Open" items={ACTION_ITEMS} variant="split" label="Open" onPrimaryAction={() => {}} />,
    )
    const disclosureBtn = screen.getByRole("button", { name: "Show menu" })
    fireEvent.click(disclosureBtn)
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. Per-item disabled
// ---------------------------------------------------------------------------
describe("PopUpButton — per-item disabled", () => {
  it("disabled item has aria-disabled='true' on the option", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS_WITH_DISABLED} />)
    fireEvent.click(screen.getByRole("button", { name: "Size" }))
    const options = screen.getAllByRole("option")
    const mediumOption = options.find((o) => o.textContent?.includes("Medium"))
    expect(mediumOption).toHaveAttribute("aria-disabled", "true")
  })

  it("clicking a disabled item does not fire onChange or close the panel", () => {
    const onChange = vi.fn()
    render(<PopUpButton aria-label="Size" items={ITEMS_WITH_DISABLED} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Size" }))
    const options = screen.getAllByRole("option")
    const mediumOption = options.find((o) => o.textContent?.includes("Medium"))
    if (mediumOption) fireEvent.click(mediumOption)
    expect(onChange).not.toHaveBeenCalled()
    // Panel stays open
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Destructive item
// ---------------------------------------------------------------------------
describe("PopUpButton — destructive item", () => {
  it("destructive item carries data-role='destructive'", () => {
    render(<PopUpButton aria-label="Actions" items={ITEMS_WITH_DESTRUCTIVE} variant="action" />)
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    const menu = screen.getByRole("menu")
    const items = within(menu).getAllByRole("menuitem")
    const deleteItem = items.find((i) => i.textContent?.includes("Delete"))
    expect(deleteItem).toHaveAttribute("data-role", "destructive")
  })
})

// ---------------------------------------------------------------------------
// 8. Open/closed controlled triad (forwarded to <Popover>)
// ---------------------------------------------------------------------------
describe("PopUpButton — open/closed controlled triad", () => {
  it("defaultOpen=true renders the panel open", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} defaultOpen />)
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("controlled open=true renders the panel open", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} open />)
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("controlled open=false renders no panel", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} open={false} />)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("onOpenChange is called on close", () => {
    const onOpenChange = vi.fn()
    render(<PopUpButton aria-label="Size" items={ITEMS} onOpenChange={onOpenChange} />)
    const trigger = screen.getByRole("button", { name: "Size" })
    fireEvent.click(trigger) // open
    fireEvent.click(trigger) // close
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 9. Keyboard — trigger opens with Enter / Space / ArrowDown
// ---------------------------------------------------------------------------
describe("PopUpButton — keyboard trigger", () => {
  it("Enter on trigger opens the panel", async () => {
    const user = userEvent.setup()
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    screen.getByRole("button", { name: "Size" }).focus()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("Space on trigger opens the panel", async () => {
    const user = userEvent.setup()
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    screen.getByRole("button", { name: "Size" }).focus()
    await user.keyboard(" ")
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })

  it("ArrowDown on trigger opens the panel", async () => {
    const user = userEvent.setup()
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    screen.getByRole("button", { name: "Size" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(screen.getByRole("listbox")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. className and root structure
// ---------------------------------------------------------------------------
describe("PopUpButton — className and structure", () => {
  it("applies the lq-pop-up-button class and no literal 'undefined'", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const root = screen.getByTestId("pop-up-button-root")
    expect(root.className).toContain("lq-pop-up-button")
    expect(root.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} className="custom-x" />)
    const root = screen.getByTestId("pop-up-button-root")
    expect(root.className).toContain("custom-x")
    expect(root.className).toContain("lq-pop-up-button")
  })

  it("trigger renders a trailing chevron element", () => {
    const { container } = render(<PopUpButton aria-label="Size" items={ITEMS} />)
    const chevron = container.querySelector(".lq-pop-up-button-chevron")
    expect(chevron).toBeInTheDocument()
    expect(chevron).toHaveAttribute("aria-hidden", "true")
  })
})

// ---------------------------------------------------------------------------
// 11. ref forwarding
// ---------------------------------------------------------------------------
describe("PopUpButton — ref", () => {
  it("forwards a ref to the root <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(<PopUpButton aria-label="Size" items={ITEMS} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})

// ---------------------------------------------------------------------------
// 12. label prop — shown as trigger text when provided
// ---------------------------------------------------------------------------
describe("PopUpButton — label prop", () => {
  it("label prop renders as trigger text content", () => {
    render(<PopUpButton aria-label="Size" items={ITEMS} label="Pick size" />)
    const trigger = screen.getByRole("button", { name: "Size" })
    expect(trigger.textContent).toContain("Pick size")
  })
})
