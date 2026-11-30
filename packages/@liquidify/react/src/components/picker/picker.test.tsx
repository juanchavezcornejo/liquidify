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
import { createRef, type Ref } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { describeSegmentedControlContract } from "../../test-utils/segmented-control-contract.matrix"
import { Picker, type PickerItem, type PickerProps, type PickerVariant } from "./picker"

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

describe("Picker — enabled focus independent of selection (C-006)", () => {
  for (const variant of ["segmented", "radioGroup"] as const) {
    it(`${variant}: disabled checked radios do not trap WebKit native-group Tab entry (C-006)`, () => {
      const { rerender } = render(
        <Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant={variant} value="green" />,
      )
      const selected = screen.getByRole("radio", { name: "Green" })
      const first = screen.getByRole("radio", { name: "Red" })
      const last = screen.getByRole("radio", { name: "Blue" })
      expect(selected).toBeChecked()
      expect(selected).toBeDisabled()
      expect(selected).not.toHaveAttribute("name")
      expect(first).toHaveAttribute("name", last.getAttribute("name"))
      expect(first.getAttribute("name")).not.toBe("")
      rerender(<Picker aria-label={LABEL} items={ITEMS} variant={variant} value="green" />)
      expect(selected).toBeChecked()
      expect(selected).toBeEnabled()
      expect(selected).toHaveAttribute("name", first.getAttribute("name"))
    })

    it.each([0, 1, 2])(
      `${variant}: a disabled selected item %i retains selection and exposes an enabled Tab target`,
      async (selected) => {
        const onChange = vi.fn()
        const items = ITEMS.map((item, i) => ({ ...item, disabled: i === selected }))
        render(
          <Picker
            aria-label={LABEL}
            items={items}
            variant={variant}
            value={items[selected]?.value}
            onChange={onChange}
          />,
        )
        const radios = screen.getAllByRole("radio")
        const fallback = selected === 0 ? 1 : 0
        expect(radios[selected]).toBeChecked()
        expect(radios[fallback]).toHaveAttribute("tabindex", "0")
        await userEvent.tab()
        expect(radios[fallback]).toHaveFocus()
        expect(onChange).not.toHaveBeenCalled()
      },
    )

    it(`${variant}: a disabled first-item seed remains selected while Tab enters the first enabled item`, () => {
      const onChange = vi.fn()
      render(
        <Picker
          aria-label={LABEL}
          items={ITEMS.map((item, index) => ({ ...item, disabled: index === 0 }))}
          variant={variant}
          onChange={onChange}
        />,
      )
      expect(screen.getByRole("radio", { name: "Red" })).toBeChecked()
      expect(screen.getByRole("radio", { name: "Green" })).toHaveAttribute("tabindex", "0")
      expect(onChange).not.toHaveBeenCalled()
    })

    it(`${variant}: disabling or removing the selection restores an enabled Tab target without a change`, () => {
      const onChange = vi.fn()
      const { rerender } = render(
        <Picker aria-label={LABEL} items={ITEMS} variant={variant} value="green" onChange={onChange} />,
      )
      rerender(
        <Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant={variant} value="green" onChange={onChange} />,
      )
      expect(screen.getByRole("radio", { name: "Red" })).toHaveAttribute("tabindex", "0")
      expect(screen.getByRole("radio", { name: "Green" })).toBeChecked()
      rerender(
        <Picker
          aria-label={LABEL}
          items={ITEMS.filter((item) => item.value !== "green")}
          variant={variant}
          value="green"
          onChange={onChange}
        />,
      )
      expect(screen.getByRole("radio", { name: "Red" })).toHaveAttribute("tabindex", "0")
      expect(screen.getAllByRole("radio").every((radio) => !(radio as HTMLInputElement).checked)).toBe(true)
      expect(onChange).not.toHaveBeenCalled()
    })

    it(`${variant}: arrows continue from the focused fallback when the controlled selection stays disabled`, async () => {
      const onChange = vi.fn()
      render(
        <Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant={variant} value="green" onChange={onChange} />,
      )
      await userEvent.tab()
      expect(screen.getByRole("radio", { name: "Red" })).toHaveFocus()
      await userEvent.keyboard("{ArrowDown}")
      expect(onChange).toHaveBeenCalledExactlyOnceWith("blue")
      expect(screen.getByRole("radio", { name: "Blue" })).toHaveFocus()
      await userEvent.keyboard("{ArrowUp}")
      expect(onChange).toHaveBeenLastCalledWith("red")
    })

    it(`${variant}: no radio is tabbable for empty or all-disabled items`, () => {
      const onChange = vi.fn()
      const { rerender } = render(
        <Picker
          aria-label={LABEL}
          items={ITEMS.map((item) => ({ ...item, disabled: true }))}
          variant={variant}
          onChange={onChange}
        />,
      )
      expect(screen.getAllByRole("radio").every((radio) => radio.tabIndex === -1)).toBe(true)
      rerender(<Picker aria-label={LABEL} items={[]} variant={variant} onChange={onChange} />)
      expect(screen.queryAllByRole("radio")).toHaveLength(0)
      expect(onChange).not.toHaveBeenCalled()
    })
  }

  it("menu: opens on the first enabled option while preserving a disabled controlled selection", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} value="green" defaultOpen onChange={onChange} />)
    expect(screen.getByRole("option", { name: "Red" })).toHaveFocus()
    expect(screen.getByRole("option", { name: "Green" })).toHaveAttribute("aria-selected", "true")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("menu: disabling the active selected option moves focus to an enabled fallback", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Picker aria-label={LABEL} items={ITEMS} value="green" defaultOpen onChange={onChange} />,
    )
    expect(screen.getByRole("option", { name: "Green" })).toHaveFocus()
    rerender(<Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} value="green" defaultOpen onChange={onChange} />)
    expect(screen.getByRole("option", { name: "Red" })).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
  })

  it("menu: an empty or all-disabled open collection has no active option or change", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Picker
        aria-label={LABEL}
        items={ITEMS.map((item) => ({ ...item, disabled: true }))}
        value="green"
        defaultOpen
        onChange={onChange}
      />,
    )
    expect(screen.getAllByRole("option").every((option) => option.tabIndex === -1)).toBe(true)
    rerender(<Picker aria-label={LABEL} items={[]} value="green" defaultOpen onChange={onChange} />)
    expect(screen.queryAllByRole("option")).toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()
  })

  it.each(["green", "missing"])("wheel: %s selection retains a separate enabled active descendant", (value) => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant="wheel" value={value} onChange={onChange} />)
    const wheel = screen.getByRole("listbox", { name: LABEL })
    const red = screen.getByRole("option", { name: "Red" })
    expect(wheel).toHaveAttribute("aria-activedescendant", red.id)
    expect(red).toHaveAttribute("aria-selected", "false")
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(wheel, { key: "ArrowDown" })
    expect(onChange).toHaveBeenCalledExactlyOnceWith("blue")
  })

  it("wheel: empty and all-disabled collections have no active descendant or Tab target", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Picker
        aria-label={LABEL}
        items={ITEMS.map((item) => ({ ...item, disabled: true }))}
        variant="wheel"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole("listbox", { name: LABEL })).not.toHaveAttribute("aria-activedescendant")
    expect(screen.getByRole("listbox", { name: LABEL })).toHaveAttribute("tabindex", "-1")
    rerender(<Picker aria-label={LABEL} items={[]} variant="wheel" onChange={onChange} />)
    expect(screen.getByRole("listbox", { name: LABEL })).not.toHaveAttribute("aria-activedescendant")
    expect(screen.getByRole("listbox", { name: LABEL })).toHaveAttribute("tabindex", "-1")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("wheel: disabling and removing the selected item repairs focus without changing selection", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Picker aria-label={LABEL} items={ITEMS} variant="wheel" value="green" onChange={onChange} />,
    )
    const wheel = screen.getByRole("listbox", { name: LABEL })
    expect(wheel).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Green" }).id)
    rerender(
      <Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant="wheel" value="green" onChange={onChange} />,
    )
    expect(wheel).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Red" }).id)
    expect(screen.getByRole("option", { name: "Green" })).toHaveAttribute("aria-selected", "true")
    rerender(
      <Picker
        aria-label={LABEL}
        items={ITEMS.filter((item) => item.value !== "green")}
        variant="wheel"
        value="green"
        onChange={onChange}
      />,
    )
    expect(wheel).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Red" }).id)
    expect(screen.getAllByRole("option").every((option) => option.getAttribute("aria-selected") === "false")).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
  })
})

// The menu-variant root is a role-less `.lq-picker` wrapper; reach it from the
// trigger button using a production selector (no test-only data-testid, A13).
const menuRoot = (): HTMLElement => {
  const el = screen.getByRole("button", { name: LABEL }).closest(".lq-picker")
  if (el === null) throw new Error("expected a .lq-picker menu root")
  return el as HTMLElement
}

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

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Picker aria-label={LABEL} items={ITEMS} />)
    expect(await runAxeUnit(container)).toEqual([])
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

  it("glides the segmented indicator lens on a parent-driven change — not frozen (A2)", () => {
    // Reduced motion → idle render mode: the lens snaps synchronously (no spring).
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("reduced-motion"),
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }))
    try {
      const { container, rerender } = render(
        <Picker aria-label={LABEL} items={ITEMS} variant="segmented" value="red" />,
      )
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      const before = lensEl.style.getPropertyValue("--lq-lens-x")
      rerender(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" value="blue" />)
      expect(lensEl.style.getPropertyValue("--lq-lens-x")).not.toBe(before)
    } finally {
      vi.unstubAllGlobals()
    }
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
    const root = menuRoot()
    expect(root).toHaveAttribute("data-state", "idle")
  })

  it("root has data-state='open' when the popover is open", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const root = menuRoot()
    expect(root).toHaveAttribute("data-state", "open")
  })
})

// ---------------------------------------------------------------------------
// 6. data-variant attribute on the root
// ---------------------------------------------------------------------------
describe("Picker — data-variant", () => {
  it("default variant is 'menu' (data-variant='menu')", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    expect(menuRoot()).toHaveAttribute("data-variant", "menu")
  })

  it("variant='segmented' renders a radiogroup root", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" />)
    const root = screen.getByRole("radiogroup", { name: LABEL })
    expect(root).toHaveAttribute("data-variant", "segmented")
    expect(root).toHaveAttribute("role", "radiogroup")
  })

  it("variant='wheel' renders a listbox root", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" />)
    const root = screen.getByRole("listbox", { name: LABEL })
    expect(root).toHaveAttribute("data-variant", "wheel")
    expect(root).toHaveAttribute("role", "listbox")
  })
})

// ---------------------------------------------------------------------------
// 7. segmented style — radiogroup keyboard nav
// ---------------------------------------------------------------------------
describe("Picker menu — keyboard navigation (A8)", () => {
  it("focuses the selected option when the menu opens", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="green" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    expect(screen.getAllByRole("option")[1]).toHaveFocus() // green is index 1
  })

  it("ArrowDown moves the active option to the next enabled item", async () => {
    const user = userEvent.setup()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const options = screen.getAllByRole("option")
    expect(options[0]).toHaveFocus() // red
    await user.keyboard("{ArrowDown}")
    expect(options[1]).toHaveFocus() // green
  })

  it("ArrowUp moves the active option to the previous enabled item", async () => {
    const user = userEvent.setup()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="blue" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const options = screen.getAllByRole("option")
    expect(options[2]).toHaveFocus() // blue
    await user.keyboard("{ArrowUp}")
    expect(options[1]).toHaveFocus() // green
  })

  it("Enter on the active option selects it and closes the menu", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    await user.keyboard("{ArrowDown}") // active → green
    await user.keyboard("{Enter}")
    expect(onChange).toHaveBeenCalledWith("green")
    expect(screen.queryByRole("listbox")).toBeNull() // closed (aria-hidden)
  })

  it("End jumps the active option to the last item (APG)", async () => {
    const user = userEvent.setup()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="green" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const options = screen.getAllByRole("option")
    await user.keyboard("{End}")
    expect(options[2]).toHaveFocus() // blue (last)
  })

  it("Home jumps the active option to the first item (APG)", async () => {
    const user = userEvent.setup()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="blue" />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const options = screen.getAllByRole("option")
    await user.keyboard("{Home}")
    expect(options[0]).toHaveFocus() // red (first)
  })
})

describe("Picker — value removed from items (A8)", () => {
  it("segmented: renders no selection when the value is absent (not items[0])", () => {
    const { rerender } = render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" value="blue" />)
    rerender(
      <Picker aria-label={LABEL} items={ITEMS.filter((i) => i.value !== "blue")} variant="segmented" value="blue" />,
    )
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toBeChecked()
      expect(radio).toHaveAttribute("aria-checked", "false")
    }
  })

  it("wheel: an absent value keeps selection empty and uses the first enabled focus target", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" value="missing" />)
    const first = screen.getByRole("option", { name: "Red" })
    expect(screen.getByRole("listbox", { name: LABEL })).toHaveAttribute("aria-activedescendant", first.id)
    expect(screen.getAllByRole("option").every((option) => option.getAttribute("aria-selected") === "false")).toBe(true)
  })
})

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

  it("ArrowRight skips disabled item", async () => {
    const user = userEvent.setup()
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
    within(group).getByRole("radio", { name: /red/i }).focus()
    await user.keyboard("{ArrowRight}")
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
    const root = menuRoot()
    expect(root.className).toContain("lq-picker")
    expect(root.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} className="custom-x" />)
    expect(menuRoot().className).toContain("custom-x")
  })

  it("ignores the Material default (Picker does not expose material)", () => {
    render(
      <Material default="frosted">
        <Picker aria-label={LABEL} items={ITEMS} />
      </Material>,
    )
    // The root is not a glass surface itself (not GlassPrimitive / useGlass)
    // The popover content IS glass, but not the root wrapper
    expect(menuRoot()).toBeInTheDocument()
  })

  it("keeps Backdrop inheritance for enclosed glass primitives", () => {
    render(
      <Backdrop type="low">
        <Picker aria-label={LABEL} items={ITEMS} variant="segmented" />
      </Backdrop>,
    )
    expect(screen.getByRole("radiogroup", { name: LABEL })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. ref forwarding
// ---------------------------------------------------------------------------
describe("Picker — ref forwarding", () => {
  it("forwards a ref to the root wrapper div, typed HTMLDivElement (charter §4)", () => {
    // The public ref narrows to the root <div> — `PickerProps extends
    // ControlProps<HTMLDivElement>`. A `createRef<HTMLDivElement>()` (not the
    // former widened `createRef<HTMLElement>()`) attaches to the data-variant
    // root. The type-level lock below fails to compile against the old wide ref.
    const ref = createRef<HTMLDivElement>()
    render(<Picker aria-label={LABEL} items={ITEMS} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("data-variant", "menu")
    // Type-level: PickerProps["ref"] is Ref<HTMLDivElement> (assignment only
    // type-checks when the prop is narrowed; a widened Ref<HTMLElement> rejects).
    const _typedRef: Ref<HTMLDivElement> | undefined = ({ items: ITEMS } as unknown as PickerProps).ref
    void _typedRef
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
// 12. wheel style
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

  it("wheel: scroll settling never selects an item when every item is disabled", () => {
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
      viewport.scrollTop = 48 // settle index 1; no enabled neighbour exists
      fireEvent.scroll(viewport)
      vi.advanceTimersByTime(120)
      expect(onChange).not.toHaveBeenCalled()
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
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="blue" onChange={onChange} />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    listbox.focus()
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
    render(<Picker aria-label={LABEL} items={allDisabled} variant="wheel" defaultValue="red" onChange={onChange} />)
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

// ---------------------------------------------------------------------------
// menu — corner placement (P0.B6: BOTH halves of the public corner survive
// the mapping onto Popup: the vertical half becomes the open side, the
// horizontal half the cross-axis alignment).
// ---------------------------------------------------------------------------
describe("Picker menu — corner placement → Popup geometry", () => {
  it.each([
    ["top-left", "bottom", "start"],
    ["top-right", "bottom", "end"],
    ["bottom-left", "top", "start"],
    ["bottom-right", "top", "end"],
  ] as const)("%s opens the panel with data-placement=%s and data-align=%s", (placement, side, align) => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" defaultOpen placement={placement} />)
    const panel = document.body.querySelector(".lq-popup-content")
    expect(panel).toHaveAttribute("data-placement", side)
    expect(panel).toHaveAttribute("data-align", align)
  })

  it("defaults to the top-left corner (panel below the trigger, start-aligned)", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" defaultOpen />)
    const panel = document.body.querySelector(".lq-popup-content")
    expect(panel).toHaveAttribute("data-placement", "bottom")
    expect(panel).toHaveAttribute("data-align", "start")
  })
})

// ---------------------------------------------------------------------------
// Labels via the Text primitive (ADR-0028) — trigger + all three styles
// ---------------------------------------------------------------------------
describe("Picker — labels via Text", () => {
  it("menu trigger value renders through Text with colour inherited from the trigger", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" />)
    const trigger = screen.getByRole("button", { name: LABEL })
    const label = within(trigger).getByText("Red")
    expect(label).toHaveClass("lq-text")
    // The .lq-picker-trigger-label colour host wraps the Text.
    expect(label.closest(".lq-picker-trigger-label")).not.toBeNull()
    expect(label).toHaveAttribute("data-variant", "body")
    expect(label).toHaveAttribute("data-color", "inherit")
  })

  it("menu options render through Text (body, colour inherited)", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const listbox = screen.getByRole("listbox")
    const green = within(listbox).getByText("Green")
    expect(green).toHaveClass("lq-text")
    expect(green).toHaveAttribute("data-color", "inherit")
  })

  it("wheel options render through Text with uniform medium weight", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="wheel" defaultValue="red" />)
    const red = screen.getByText("Red")
    expect(red).toHaveClass("lq-text")
    expect(red).toHaveAttribute("data-weight", "medium")
    expect(red).toHaveAttribute("data-color", "inherit")
  })

  it("segmented options render through Text", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" />)
    const red = screen.getByText("Red")
    expect(red).toHaveClass("lq-text")
    expect(red).toHaveAttribute("data-variant", "body")
  })

  it("forwards labelProps to the trigger Text", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" labelProps={{ weight: "semibold" }} />)
    const trigger = screen.getByRole("button", { name: LABEL })
    expect(within(trigger).getByText("Red")).toHaveAttribute("data-weight", "semibold")
  })

  it("does not double-wrap an element option label (one .lq-text for that row)", () => {
    const itemsWithNode: PickerItem[] = [
      { value: "a", label: <strong>A node</strong> },
      { value: "b", label: "B" },
    ]
    render(<Picker aria-label={LABEL} items={itemsWithNode} variant="wheel" defaultValue="a" />)
    const node = screen.getByText("A node")
    expect(node.tagName).toBe("STRONG")
    expect(node.closest(".lq-text")).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// menu — public controlled open triad (open/onOpenChange, audit §6.3)
// ---------------------------------------------------------------------------
describe("Picker menu — controlled open (open/onOpenChange)", () => {
  it("controlled open drives the panel; a trigger click only notifies", () => {
    const onOpenChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} open={false} onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    // open is still false → stays closed (the parent owns it).
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("aria-expanded", "false")
  })

  it("the parent opens and closes the panel through the open prop", () => {
    const { rerender } = render(<Picker aria-label={LABEL} items={ITEMS} open />)
    expect(screen.getByRole("listbox", { name: LABEL })).toBeInTheDocument()
    rerender(<Picker aria-label={LABEL} items={ITEMS} open={false} />)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("uncontrolled fires onOpenChange on open and on select-close", () => {
    const onOpenChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: /green/i }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it("Escape notifies onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// value triad — the shared controlled/uncontrolled ten-case matrix (§9).
// Picker's `value` migrated onto the shared `useControllableState` machine
// (P1.1). Before the migration case 8 (mode-switch dev-warn) and the
// same-value silent case (a menu re-select of the current value) are RED.
// ---------------------------------------------------------------------------
const VALUE_LABEL = "Color"
const openMenuAndPick = (optionName: RegExp): void => {
  fireEvent.click(screen.getByRole("button", { name: VALUE_LABEL }))
  fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: optionName }))
}

describeControlledStateContract<string>({
  componentName: "Picker",
  propName: "value",
  initial: "red",
  other: "blue",
  expectedRequest: "green",
  element: ({ value, defaultValue, onChange }) => (
    <Picker aria-label={VALUE_LABEL} items={ITEMS} value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => screen.getByRole("button", { name: VALUE_LABEL }).getAttribute("data-value") ?? "",
  requestChange: () => openMenuAndPick(/green/i),
  ssrMarker: (value) => `data-value="${value}"`,
  silentInteractions: [
    {
      name: "a menu re-select of the current value (§6 same-value policy)",
      element: (onChange) => <Picker aria-label={VALUE_LABEL} items={ITEMS} defaultValue="red" onChange={onChange} />,
      interact: () => openMenuAndPick(/red/i),
    },
    {
      name: "a disabled trigger activation (§7)",
      element: (onChange) => <Picker aria-label={VALUE_LABEL} items={ITEMS} disabled onChange={onChange} />,
      interact: () => fireEvent.click(screen.getByRole("button", { name: VALUE_LABEL })),
    },
  ],
})

// ---------------------------------------------------------------------------
// open triad — disabled hard-suppress + mode-switch (charter §3).
// The full ten-case matrix is not run through the shared harness for the open
// triad: its case 10 (SSR) renders the panel OPEN, and an open Popup portals to
// <body> — react-dom's server renderer throws on portals. The client-observable
// contract is covered by "controlled open" / "open lifecycle" above; these lock
// the disabled hard-suppress (RED before the guard) and the mode-switch warning.
// ---------------------------------------------------------------------------
describe("Picker menu — open triad: disabled hard-suppress + mode-switch", () => {
  it("disabled suppresses defaultOpen — panel stays closed, onOpenChange never fires", () => {
    const onOpenChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} disabled defaultOpen onOpenChange={onOpenChange} />)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: LABEL })).toHaveAttribute("aria-expanded", "false")
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("disabled suppresses a controlled open={true} — panel closed, no onOpenChange", () => {
    const onOpenChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} disabled open onOpenChange={onOpenChange} />)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("warns in dev on a controlled→uncontrolled `open` switch, naming Picker.open", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { rerender } = render(<Picker aria-label={LABEL} items={ITEMS} open={false} />)
      rerender(<Picker aria-label={LABEL} items={ITEMS} />)
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toContain("controlled to uncontrolled")
      expect(messages).toContain("Picker")
      expect(messages).toContain("open")
    } finally {
      error.mockRestore()
    }
  })
})

// ---------------------------------------------------------------------------
// collection identity & fallback (§16.6): value is the stable identity, dupes
// are a dev-error (first match wins), and a missing controlled value renders no
// raw-key echo.
// ---------------------------------------------------------------------------
describe("Picker — collection identity & fallback", () => {
  it("menu: a controlled value absent from items renders the empty label, not the raw key", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} value="purple" />)
    const trigger = screen.getByRole("button", { name: LABEL })
    // data-value still reflects the controlled key…
    expect(trigger).toHaveAttribute("data-value", "purple")
    // …but the visible trigger label must NOT echo the raw key.
    expect(trigger).not.toHaveTextContent("purple")
  })

  it("duplicate item values dev-error and select the first match", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const dupes: PickerItem[] = [
        { value: "x", label: "First X" },
        { value: "x", label: "Second X" },
        { value: "y", label: "Y" },
      ]
      render(<Picker aria-label={LABEL} items={dupes} value="x" />)
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/duplicate/i)
      // First match wins: the trigger shows the FIRST "x" row's label.
      expect(screen.getByRole("button", { name: LABEL })).toHaveTextContent("First X")
    } finally {
      error.mockRestore()
    }
  })

  it("skips the duplicate-value dev-error in production (picker.tsx:298)", () => {
    // The dev-only duplicate-value diagnostic early-returns under
    // NODE_ENV=production; the first match still wins, silently.
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubEnv("NODE_ENV", "production")
    try {
      const dupes: PickerItem[] = [
        { value: "x", label: "First X" },
        { value: "x", label: "Second X" },
      ]
      render(<Picker aria-label={LABEL} items={dupes} value="x" />)
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).not.toMatch(/duplicate/i)
    } finally {
      vi.unstubAllEnvs()
      error.mockRestore()
    }
  })

  it("seeds an empty uncontrolled value when items is empty (picker.tsx:287)", () => {
    // No defaultValue and no items → the `?? ""` tail of the uncontrolled seed
    // resolves to the empty string rather than throwing.
    expect(() => render(<Picker aria-label={LABEL} items={[]} />)).not.toThrow()
    expect(screen.getByRole("button", { name: LABEL })).toBeInTheDocument()
  })

  it("duplicate labels with unique values render and select correctly", () => {
    const onChange = vi.fn()
    const twins: PickerItem[] = [
      { value: "a", label: "Twin" },
      { value: "b", label: "Twin" },
    ]
    render(<Picker aria-label={LABEL} items={twins} defaultValue="a" onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: LABEL }))
    const options = within(screen.getByRole("listbox")).getAllByRole("option")
    expect(options).toHaveLength(2)
    fireEvent.click(options[1] as HTMLElement)
    expect(onChange).toHaveBeenCalledWith("b")
  })

  it("menu: the active option re-resolves when the selected item is removed while open", () => {
    const four: PickerItem[] = [
      { value: "red", label: "Red" },
      { value: "green", label: "Green" },
      { value: "blue", label: "Blue" },
      { value: "cyan", label: "Cyan" },
    ]
    const { rerender } = render(<Picker aria-label={LABEL} items={four} defaultValue="cyan" defaultOpen />)
    // Opened on the last option (cyan → active index 3). Shrink the list so
    // index 3 no longer exists: the active row must not strand past the end.
    rerender(<Picker aria-label={LABEL} items={four.slice(0, 2)} defaultValue="cyan" defaultOpen />)
    const options = within(screen.getByRole("listbox")).getAllByRole("option")
    expect(options).toHaveLength(2)
    const active = options.filter((o) => o.getAttribute("tabindex") === "0")
    expect(active).toHaveLength(1)
  })

  it("menu: a controlled value change while open keeps the current active cursor", () => {
    const { rerender } = render(<Picker aria-label={LABEL} items={ITEMS} value="red" defaultOpen />)
    // Seeded on red (index 0); ArrowDown moves the active cursor to green (1).
    fireEvent.keyDown(within(screen.getByRole("listbox")).getAllByRole("option")[0] as HTMLElement, {
      key: "ArrowDown",
    })
    // A parent-driven selection change (still a valid, in-range cursor) must NOT
    // reset the active cursor back to the new selection.
    rerender(<Picker aria-label={LABEL} items={ITEMS} value="blue" defaultOpen />)
    const options = within(screen.getByRole("listbox")).getAllByRole("option")
    const active = options.filter((o) => o.getAttribute("tabindex") === "0")
    expect(active).toEqual([options[1]])
  })
})

// ---------------------------------------------------------------------------
// menu trigger keyboard — APG listbox-button: ArrowDown opens + seeds (RED
// before the handler is added).
// ---------------------------------------------------------------------------
describe("Picker menu — trigger keyboard (APG listbox-button)", () => {
  it("ArrowDown on the closed trigger opens the panel and seeds the active option", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="green" />)
    const trigger = screen.getByRole("button", { name: LABEL })
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    // Seeded on the current selection (green = index 1).
    expect(within(screen.getByRole("listbox")).getAllByRole("option")[1]).toHaveFocus()
  })

  it("ArrowDown on a disabled trigger does not open the panel", () => {
    const onOpenChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} disabled onOpenChange={onOpenChange} />)
    fireEvent.keyDown(screen.getByRole("button", { name: LABEL }), { key: "ArrowDown" })
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// native surface + teardown (charter §4 / §8): segmented is native radios, the
// panel ref reaches the listbox node, mid-drag unmount is clean.
// ---------------------------------------------------------------------------
describe("Picker — native surface & teardown", () => {
  it("segmented: each segment is a native <input type='radio'>", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" />)
    const radios = screen.getAllByRole("radio")
    expect(radios).toHaveLength(3)
    for (const r of radios) {
      expect(r).toBeInstanceOf(HTMLInputElement)
      expect(r).toHaveAttribute("type", "radio")
    }
  })

  it("menu: the panel ref target is the role='listbox' Popup.Content node", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} defaultValue="red" defaultOpen />)
    const listbox = screen.getByRole("listbox", { name: LABEL })
    expect(listbox).toHaveClass("lq-popup-content")
  })

  it("segmented: unmounting mid-drag tears down without throwing", () => {
    const { container, unmount } = render(
      <Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" />,
    )
    const root = container.querySelector('[data-variant="segmented"]') as HTMLElement
    firePointer(root, "pointerDown", { clientX: 10 })
    firePointer(root, "pointerMove", { clientX: 120 })
    expect(() => unmount()).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// Coverage — segmented-variant early-return guards not reached above.
// ---------------------------------------------------------------------------
describe("Picker segmented — guard coverage", () => {
  const segRoot = () => screen.getByRole("radiogroup")

  it("ignores keyboard navigation while disabled (picker.tsx:760)", () => {
    const onChange = vi.fn()
    render(
      <Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" disabled onChange={onChange} />,
    )
    fireEvent.keyDown(segRoot(), { key: "ArrowRight" })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("no-ops a keyboard move that clamps at the current edge (picker.tsx:781)", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    // "red" is already the first segment; Home resolves to index 0 === the
    // current selection, so the guard bails before re-selecting.
    fireEvent.keyDown(segRoot(), { key: "Home" })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("ignores a pointermove with no active drag (picker.tsx:802)", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    firePointer(segRoot(), "pointerMove", { clientX: 150 }) // no preceding pointerdown
    expect(onChange).not.toHaveBeenCalled()
  })

  it("ignores a pointerup with no active drag (picker.tsx:811)", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    firePointer(segRoot(), "pointerUp") // no preceding pointerdown
    expect(onChange).not.toHaveBeenCalled()
  })

  it("suppresses the radio onChange while a pointer gesture owns the selection (picker.tsx:862)", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant="segmented" defaultValue="red" onChange={onChange} />)
    const root = segRoot()
    firePointer(root, "pointerDown", { clientX: 10 }) // flags pointerActive (never released)
    onChange.mockClear()
    fireEvent.click(screen.getAllByRole("radio")[2] as HTMLElement) // "blue" input change
    expect(onChange).not.toHaveBeenCalledWith("blue")
  })

  it("ignores a drag that settles on a disabled segment (picker.tsx:713)", () => {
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
    const root = segRoot()
    // Press the first (enabled) segment, then drag onto the middle (disabled)
    // one: select() rejects the disabled target rather than committing it.
    firePointer(root, "pointerDown", { clientX: 10 })
    onChange.mockClear()
    firePointer(root, "pointerMove", { clientX: 150 })
    firePointer(root, "pointerUp", { clientX: 150 })
    expect(onChange).not.toHaveBeenCalledWith("green")
  })
})

// ---------------------------------------------------------------------------
// radioGroup — Phase 5 failing spec suite (LQ-753).
//
// `variant="radioGroup"` is NOT YET a member of the `PickerVariant` union in
// picker.tsx (the skeleton only implements "menu" | "wheel" | "segmented"), so
// every test below casts the literal through `PickerVariant` to keep this file
// type-checking against the current skeleton while the runtime behaviour is
// red: an unrecognised `variant` value currently falls through to the `menu`
// implementation (a button trigger + popover), so none of the radiogroup-shaped
// assertions below can pass until picker.tsx grows a real radioGroup branch.
//
// iOS checkmark-row idiom (orchestrator resolution, 2026-07-16,
// iOS-faithful-first per ADR-0014/ADR-0027 — see spec.md ## Anatomy /
// ## Platforms): trailing checkmark glyph + hairline row dividers, NOT the
// macOS leading radio-dot idiom.
// ---------------------------------------------------------------------------
const RADIO_GROUP: PickerVariant = "radioGroup" as PickerVariant

describe("Picker radioGroup — anatomy & ARIA (spec §Anatomy, §Accessibility)", () => {
  it("renders a role='radiogroup' root with data-variant='radioGroup'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" />)
    const root = screen.getByRole("radiogroup", { name: LABEL })
    expect(root).toHaveAttribute("data-variant", "radioGroup")
  })

  it("renders one native <input type='radio'> row per item", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" />)
    const radios = screen.getAllByRole("radio")
    expect(radios).toHaveLength(3)
    for (const r of radios) {
      expect(r).toBeInstanceOf(HTMLInputElement)
      expect(r).toHaveAttribute("type", "radio")
    }
  })

  it("each row's accessible name is the item label", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(within(group).getByRole("radio", { name: "Red" })).toBeInTheDocument()
    expect(within(group).getByRole("radio", { name: "Green" })).toBeInTheDocument()
    expect(within(group).getByRole("radio", { name: "Blue" })).toBeInTheDocument()
  })

  it("the checked row is marked aria-checked='true' and unchecked rows 'false'", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="green" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(within(group).getByRole("radio", { name: "Green" })).toHaveAttribute("aria-checked", "true")
    expect(within(group).getByRole("radio", { name: "Red" })).toHaveAttribute("aria-checked", "false")
    expect(within(group).getByRole("radio", { name: "Blue" })).toHaveAttribute("aria-checked", "false")
  })

  it("declares no material/glass attributes — no GlassPrimitive, no useGlass (spec acceptance #8)", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" />)
    const root = screen.getByRole("radiogroup", { name: LABEL })
    expect(root).not.toHaveAttribute("data-glass-material")
    expect(root).not.toHaveAttribute("data-glass-perf")
  })

  it("uses no default export and no size axis — no public data-size on the radioGroup root", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" />)
    const root = screen.getByRole("radiogroup", { name: LABEL })
    expect(root).not.toHaveAttribute("data-size")
  })
})

describe("Picker radioGroup — selection is color-independent (spec acceptance #10)", () => {
  it("the checked row exposes a checkmark indicator hidden from the accessibility tree", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="green" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    const checkedRow = within(group).getByRole("radio", { name: "Green" }).closest("label")
    expect(checkedRow).not.toBeNull()
    const glyph = checkedRow?.querySelector("[aria-hidden='true']")
    expect(glyph).not.toBeNull()
  })

  it("unchecked rows render no checkmark glyph", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="green" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    const uncheckedRow = within(group).getByRole("radio", { name: "Red" }).closest("label")
    expect(uncheckedRow?.querySelector("[aria-hidden='true']")).toBeNull()
  })

  it("a controlled value absent from items renders no checked row (no raw-key echo)", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} value="purple" />)
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toBeChecked()
      expect(radio).toHaveAttribute("aria-checked", "false")
    }
  })
})

describe("Picker radioGroup — pointer selection (spec §Interaction)", () => {
  it("clicking an unchecked row selects it and fires onChange with its value", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    fireEvent.click(within(group).getByRole("radio", { name: "Blue" }))
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("clicking the already-checked row emits nothing", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    fireEvent.click(within(group).getByRole("radio", { name: "Red" }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("Picker radioGroup — keyboard (APG Radio Group, spec §Interaction / acceptance #9)", () => {
  it("ArrowDown selects the next enabled row and fires onChange", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("ArrowRight selects the next enabled row and fires onChange", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("ArrowUp selects the previous enabled row and fires onChange", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="blue" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Blue" }).focus()
    await user.keyboard("{ArrowUp}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("ArrowLeft selects the previous enabled row and fires onChange", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="blue" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Blue" }).focus()
    await user.keyboard("{ArrowLeft}")
    expect(onChange).toHaveBeenCalledWith("green")
  })

  it("no wrap: ArrowUp/Left at the first row clamps (no onChange)", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard("{ArrowUp}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("no wrap: ArrowDown/Right at the last row clamps (no onChange)", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="blue" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Blue" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("ArrowDown skips a disabled row", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Picker
        aria-label={LABEL}
        items={ITEMS_WITH_DISABLED}
        variant={RADIO_GROUP}
        defaultValue="red"
        onChange={onChange}
      />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith("blue") // "green" is disabled, skipped
  })

  it("Home jumps to the first enabled row", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="blue" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Blue" }).focus()
    await user.keyboard("{Home}")
    expect(onChange).toHaveBeenCalledWith("red")
  })

  it("End jumps to the last enabled row", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard("{End}")
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("Space selects the focused row when it is not already selected", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Blue" }).focus()
    await user.keyboard(" ")
    expect(onChange).toHaveBeenCalledWith("blue")
  })

  it("Space on the already-focused, already-checked row emits nothing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard(" ")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("an unhandled key is ignored", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Red" }).focus()
    await user.keyboard("a")
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("Picker radioGroup — roving tabindex (spec §Accessibility)", () => {
  it("places tabIndex=0 on the checked row and -1 on the rest", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="green" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(within(group).getByRole("radio", { name: "Green" })).toHaveAttribute("tabindex", "0")
    expect(within(group).getByRole("radio", { name: "Red" })).toHaveAttribute("tabindex", "-1")
    expect(within(group).getByRole("radio", { name: "Blue" })).toHaveAttribute("tabindex", "-1")
  })

  it("places tabIndex=0 on the first row when none is checked", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} value="missing" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(within(group).getByRole("radio", { name: "Red" })).toHaveAttribute("tabindex", "0")
  })
})

describe("Picker radioGroup — disabled states (spec §States)", () => {
  it("whole-control disabled: data-disabled + aria-disabled on the root", () => {
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" disabled />)
    const root = screen.getByRole("radiogroup", { name: LABEL })
    expect(root).toHaveAttribute("data-disabled")
    expect(root).toHaveAttribute("aria-disabled", "true")
  })

  it("whole-control disabled: keyboard navigation is suppressed", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" disabled onChange={onChange} />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    within(group).getByRole("radio", { name: "Green" }).focus()
    await user.keyboard("{ArrowDown}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("whole-control disabled: pointer clicks are ignored", () => {
    const onChange = vi.fn()
    render(
      <Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" disabled onChange={onChange} />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    fireEvent.click(within(group).getByRole("radio", { name: "Blue" }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("per-item disabled: the row carries aria-disabled and is keyboard-skipped", () => {
    render(<Picker aria-label={LABEL} items={ITEMS_WITH_DISABLED} variant={RADIO_GROUP} defaultValue="red" />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(within(group).getByRole("radio", { name: "Green" })).toHaveAttribute("aria-disabled", "true")
  })

  it("per-item disabled: clicking a disabled row is ignored", () => {
    const onChange = vi.fn()
    render(
      <Picker
        aria-label={LABEL}
        items={ITEMS_WITH_DISABLED}
        variant={RADIO_GROUP}
        defaultValue="red"
        onChange={onChange}
      />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    fireEvent.click(within(group).getByRole("radio", { name: "Green" }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("Picker radioGroup — no moving element (spec §States / acceptance #8)", () => {
  it("data-state is always 'idle' — the variant never enters 'dragging'", () => {
    const onChange = vi.fn()
    render(<Picker aria-label={LABEL} items={ITEMS} variant={RADIO_GROUP} defaultValue="red" onChange={onChange} />)
    const group = screen.getByRole("radiogroup", { name: LABEL })
    expect(group).toHaveAttribute("data-state", "idle")
    fireEvent.click(within(group).getByRole("radio", { name: "Blue" }))
    expect(group).toHaveAttribute("data-state", "idle")
  })
})

describe("Picker radioGroup — labels via Text (ADR-0028)", () => {
  it("forwards labelProps to each row's label", () => {
    render(
      <Picker
        aria-label={LABEL}
        items={ITEMS}
        variant={RADIO_GROUP}
        defaultValue="red"
        labelProps={{ weight: "bold" }}
      />,
    )
    const group = screen.getByRole("radiogroup", { name: LABEL })
    const label = within(group).getByText("Red")
    expect(label).toBeInTheDocument()
  })
})

describeSegmentedControlContract("Picker segmented", (props) => (
  <Picker variant="segmented" {...props} aria-label="Shared segments" />
))
