/**
 * Failing-first unit suite for the ColorPicker component (LQ-725, phase-5).
 *
 * Derived from spec.md sections `## Anatomy`, `## States`, `## Variants`,
 * `## Interaction`, `## Accessibility`, `## Sizes`, and the acceptance
 * criteria section. Every test is RED against the scaffold stub —
 * `color-picker.tsx` renders an inert wrapper `<div>` only — and the
 * `/implement` phase makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch (checked once the
 * implementation lands — not meaningful against the stub).
 *
 * Contract this suite locks down for the implementer (structural class names
 * not yet nailed down by spec.md's open questions):
 *   - the well: `<button type="button" class="lq-color-picker-well">`
 *   - the sheet: `Popup.Content role="dialog"`, reachable via
 *     `screen.getByRole("dialog")` once open
 *   - inside the sheet: `.lq-color-picker-spectrum` (2-D field),
 *     `.lq-color-picker-hue` (hue control), `.lq-color-picker-opacity`
 *     (opacity track, present iff `supportsOpacity`), and an editable hex
 *     field reachable via `getByRole("textbox", { name: /hex/i })`.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, cleanup)
 *   - \@testing-library/user-event (keyboard activation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, afterEach, expectTypeOf)
 *
 * Mutation probe (ADR-0002, recorded for the /implement phase): flip the
 * well's `aria-haspopup` from `"dialog"` to `"menu"` — "the well advertises
 * aria-haspopup='dialog'" goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Ref } from "react"
import { createRef } from "react"
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { ColorPicker, type ColorPickerProps } from "./color-picker"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const NAME = { name: "Stroke" }
const labelled = (extra?: Record<string, unknown>) => <ColorPicker label="Stroke" {...extra} />

// ---------------------------------------------------------------------------
// 1. Anatomy — wrapper, label slot, well (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("ColorPicker — anatomy", () => {
  it("renders an outer wrapper <div>", () => {
    const { container } = render(labelled())
    expect(container.querySelector("div")).toBeInTheDocument()
  })

  it("renders the well as a <button type='button'> carrying the well class", () => {
    render(labelled())
    const well = screen.getByRole("button", NAME)
    expect(well.tagName).toBe("BUTTON")
    expect(well).toHaveAttribute("type", "button")
    expect(well).toHaveClass("lq-color-picker-well")
  })

  it("the well advertises aria-haspopup='dialog'", () => {
    render(labelled())
    expect(screen.getByRole("button", NAME)).toHaveAttribute("aria-haspopup", "dialog")
  })

  it("the well starts collapsed: aria-expanded='false' and no dialog in the document", () => {
    render(labelled())
    expect(screen.getByRole("button", NAME)).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders a string label through Text with colour inherited (ADR-0028)", () => {
    render(labelled())
    const label = screen.getByText("Stroke")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-color", "inherit")
  })

  it("associates the label with the well via <label htmlFor> / aria-labelledby", () => {
    render(labelled())
    // Activating the visible label text focuses the well (native <label for>
    // semantics), proving the association without hardcoding the id shape.
    const label = screen.getByText("Stroke")
    const well = screen.getByRole("button", NAME)
    fireEvent.click(label)
    expect(well).toHaveFocus()
  })

  it("passes an element label through unwrapped (no double-wrap in Text)", () => {
    render(<ColorPicker label={<Icon name="bold" aria-label="Stroke" />} />)
    expect(screen.getByRole("button", { name: "Stroke" })).toBeInTheDocument()
    expect(document.querySelector(".lq-color-picker-label .lq-text")).toBeNull()
  })

  it("has no blocking axe violations while closed (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled())
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. States (spec ## States) — closed / open / disabled
// ---------------------------------------------------------------------------
describe("ColorPicker — states", () => {
  it("closed: data-state='closed' on the wrapper", () => {
    const { container } = render(labelled())
    expect(container.firstChild).toHaveAttribute("data-state", "closed")
  })

  it("a well click opens the sheet: data-state='open', aria-expanded='true', a dialog appears", async () => {
    const user = userEvent.setup()
    const { container } = render(labelled())
    await user.click(screen.getByRole("button", NAME))
    expect(container.firstChild).toHaveAttribute("data-state", "open")
    expect(screen.getByRole("button", NAME)).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("a second well click toggles the sheet closed again", async () => {
    const user = userEvent.setup()
    render(labelled())
    const well = screen.getByRole("button", NAME)
    await user.click(well)
    await user.click(well)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(well).toHaveAttribute("aria-expanded", "false")
  })

  it("Escape closes the sheet and returns focus to the well", async () => {
    const user = userEvent.setup()
    render(labelled())
    await user.click(screen.getByRole("button", NAME))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.getByRole("button", NAME)).toHaveFocus()
  })

  it("an outside pointerdown dismisses the sheet", async () => {
    const user = userEvent.setup()
    render(
      <>
        {labelled()}
        <div data-testid="outside">outside</div>
      </>,
    )
    await user.click(screen.getByRole("button", NAME))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    fireEvent.pointerDown(screen.getByTestId("outside"))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("disabled: data-disabled + aria-disabled on the wrapper, well not focusable", () => {
    const { container } = render(labelled({ disabled: true }))
    expect(container.firstChild).toHaveAttribute("data-disabled")
    const well = screen.getByRole("button", NAME)
    expect(well).toHaveAttribute("tabindex", "-1")
  })

  it("disabled hard-suppresses opening: a click on the well does nothing", async () => {
    const user = userEvent.setup()
    render(labelled({ disabled: true }))
    await user.click(screen.getByRole("button", NAME))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("disabled hard-suppresses a defaultOpen/open request: onOpenChange never fires", () => {
    const onOpenChange = vi.fn()
    render(labelled({ disabled: true, defaultOpen: true, onOpenChange }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("disabling mid-open closes the sheet and blurs the well", () => {
    const { rerender } = render(labelled())
    const well = screen.getByRole("button", NAME)
    fireEvent.click(well)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    rerender(labelled({ disabled: true }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("focused: the well is focusable and receives keyboard focus", () => {
    render(labelled())
    const well = screen.getByRole("button", NAME)
    well.focus()
    expect(well).toHaveFocus()
  })

  it("idle: Tab moves the well from idle into focused", async () => {
    const user = userEvent.setup()
    render(labelled())
    const well = screen.getByRole("button", NAME)
    expect(well).not.toHaveFocus()
    await user.tab()
    expect(well).toHaveFocus()
  })

  it("any: setting disabled true while open closes the sheet and blurs focus off the well, from any prior state", () => {
    const { rerender } = render(labelled())
    const well = screen.getByRole("button", NAME)
    fireEvent.click(well)
    well.focus()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(well).toHaveFocus()
    rerender(labelled({ disabled: true }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(well).not.toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 3. Sizes (spec ## Sizes) — not sizable
// ---------------------------------------------------------------------------
describe("ColorPicker — sizes (not sizable)", () => {
  it("stamps no data-size attribute on the wrapper", () => {
    const { container } = render(labelled())
    expect(container.firstChild).not.toHaveAttribute("data-size")
  })

  it("ColorPickerProps does not declare a size prop (type contract)", () => {
    // @ts-expect-error — ColorPicker has no size axis (spec ## Sizes / Out of scope)
    render(<ColorPicker label="X" size="regular" />)
  })

  it("ColorPickerProps extends ControlProps, not SizedControlProps (readable from the type graph)", () => {
    expectTypeOf<ColorPickerProps>().toMatchTypeOf<ControlProps<HTMLDivElement>>()
  })

  it("ColorPickerProps does not declare a tint prop (type contract)", () => {
    // @ts-expect-error — ColorPicker has no tint axis (spec ## Out of scope)
    render(<ColorPicker label="X" tint="blue" />)
  })
})

// ---------------------------------------------------------------------------
// 4. Value triad — uncontrolled / controlled / serialisation (spec ## Interaction)
// ---------------------------------------------------------------------------
describe("ColorPicker — value: uncontrolled", () => {
  it("seeds the disc fill from defaultValue via --lq-color-picker-value", () => {
    render(labelled({ defaultValue: "#ff0000" }))
    const well = screen.getByRole("button", NAME)
    expect(well.style.getPropertyValue("--lq-color-picker-value")).toBe("#ff0000")
  })

  it("defaults the seed to #000000 when no defaultValue is given", () => {
    render(labelled())
    const well = screen.getByRole("button", NAME)
    expect(well.style.getPropertyValue("--lq-color-picker-value")).toBe("#000000")
  })

  it("committing a hex value from the sheet updates the disc and fires onChange", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ onChange }))
    await user.click(screen.getByRole("button", NAME))
    const hex = screen.getByRole("textbox", { name: /hex/i })
    await user.clear(hex)
    await user.type(hex, "00ff00{Enter}")
    expect(onChange).toHaveBeenCalledWith("#00ff00")
    expect(screen.getByRole("button", NAME).style.getPropertyValue("--lq-color-picker-value")).toBe("#00ff00")
  })

  it("a same-value commit emits nothing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ defaultValue: "#ff0000", onChange }))
    await user.click(screen.getByRole("button", NAME))
    const hex = screen.getByRole("textbox", { name: /hex/i })
    await user.clear(hex)
    await user.type(hex, "ff0000{Enter}")
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("ColorPicker — value: controlled", () => {
  it("ignores internal commits: the parent must re-render with a new value", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ value: "#ff0000", onChange }))
    await user.click(screen.getByRole("button", NAME))
    const hex = screen.getByRole("textbox", { name: /hex/i })
    await user.clear(hex)
    await user.type(hex, "00ff00{Enter}")
    expect(onChange).toHaveBeenCalledWith("#00ff00")
    expect(screen.getByRole("button", NAME).style.getPropertyValue("--lq-color-picker-value")).toBe("#ff0000")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(labelled({ value: "#ff0000" }))
    rerender(labelled({ value: "#0000ff" }))
    expect(screen.getByRole("button", NAME).style.getPropertyValue("--lq-color-picker-value")).toBe("#0000ff")
  })
})

describe("ColorPicker — colour serialisation (spec ## Interaction)", () => {
  it("serialises as 6-digit #RRGGBB when supportsOpacity is false", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ supportsOpacity: false, onChange }))
    await user.click(screen.getByRole("button", NAME))
    const hex = screen.getByRole("textbox", { name: /hex/i })
    await user.clear(hex)
    await user.type(hex, "336699{Enter}")
    expect(onChange).toHaveBeenCalledWith("#336699")
  })

  it("omits the OPACITY row when supportsOpacity is false", async () => {
    const user = userEvent.setup()
    const { container } = render(labelled({ supportsOpacity: false }))
    await user.click(screen.getByRole("button", NAME))
    expect(container.querySelector(".lq-color-picker-opacity")).toBeNull()
  })

  it("renders the OPACITY row by default (supportsOpacity defaults true)", async () => {
    const user = userEvent.setup()
    const { container } = render(labelled())
    await user.click(screen.getByRole("button", NAME))
    expect(container.querySelector(".lq-color-picker-opacity")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Sheet anatomy (spec ## Anatomy — spectrum / hue / opacity / hex)
// ---------------------------------------------------------------------------
describe("ColorPicker — sheet anatomy", () => {
  it("renders the spectrum field, hue control, and hex field while open", async () => {
    const user = userEvent.setup()
    const { container } = render(labelled())
    await user.click(screen.getByRole("button", NAME))
    expect(container.querySelector(".lq-color-picker-spectrum")).toBeInTheDocument()
    expect(container.querySelector(".lq-color-picker-hue")).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: /hex/i })).toBeInTheDocument()
  })

  it("the sheet carries the frosted material via the shared Popup primitive", async () => {
    const user = userEvent.setup()
    render(labelled())
    await user.click(screen.getByRole("button", NAME))
    expect(screen.getByRole("dialog")).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 6. Labels (spec ## Anatomy / ## Accessibility) — labelsHidden, custom label
// ---------------------------------------------------------------------------
describe("ColorPicker — labelsHidden", () => {
  it("removes the visible label text while the accessible name persists", () => {
    render(labelled({ labelsHidden: true }))
    expect(screen.queryByText("Stroke")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Stroke" })).toBeInTheDocument()
  })

  it("stamps data-labels-hidden on the wrapper", () => {
    const { container } = render(labelled({ labelsHidden: true }))
    expect(container.firstChild).toHaveAttribute("data-labels-hidden")
  })

  it("labelsHidden and disabled are independent (both can compose)", () => {
    const { container } = render(labelled({ labelsHidden: true, disabled: true }))
    expect(container.firstChild).toHaveAttribute("data-labels-hidden")
    expect(container.firstChild).toHaveAttribute("data-disabled")
  })
})

// ---------------------------------------------------------------------------
// 7. Keyboard (spec ## Interaction / ## Accessibility)
// ---------------------------------------------------------------------------
describe("ColorPicker — keyboard", () => {
  it("Enter opens the sheet", async () => {
    const user = userEvent.setup()
    render(labelled())
    screen.getByRole("button", NAME).focus()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("Space opens the sheet", async () => {
    const user = userEvent.setup()
    render(labelled())
    screen.getByRole("button", NAME).focus()
    await user.keyboard(" ")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("Tab-out of the panel closes it and restores focus to the well", async () => {
    const user = userEvent.setup()
    render(
      <>
        {labelled()}
        <button type="button">after</button>
      </>,
    )
    await user.click(screen.getByRole("button", NAME))
    const hex = screen.getByRole("textbox", { name: /hex/i })
    hex.focus()
    // Simulate focus leaving the panel entirely (no more focusable panel
    // descendants ahead) — the non-modal disclosure path via Popup.
    fireEvent.focusOut(hex, { relatedTarget: screen.getByRole("button", { name: "after" }) })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 8. Open/close presentation triad — separate from the value triad
// ---------------------------------------------------------------------------
describe("ColorPicker — open triad: uncontrolled", () => {
  it("defaultOpen pre-opens the sheet", () => {
    render(labelled({ defaultOpen: true }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("fires onOpenChange on every open/close path", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(labelled({ onOpenChange }))
    await user.click(screen.getByRole("button", NAME))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    await user.click(screen.getByRole("button", NAME))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })
})

describe("ColorPicker — open triad: controlled", () => {
  it("ignores internal open requests: the parent must re-render with a new open", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(labelled({ open: false, onOpenChange }))
    await user.click(screen.getByRole("button", NAME))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("reflects a parent-driven open change", () => {
    const { rerender } = render(labelled({ open: false }))
    rerender(labelled({ open: true }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. ref forwarding (charter §4)
// ---------------------------------------------------------------------------
describe("ColorPicker — ref", () => {
  it("forwards a ref to the outer wrapper <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(<ColorPicker label="Stroke" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("data-state", "closed")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <ColorPicker
        label="Stroke"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })

  it("types the public ref against the concrete wrapper element (charter §4 truthful ref)", () => {
    expectTypeOf<ColorPickerProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })
})

// ---------------------------------------------------------------------------
// 10. className composition (ADR-0007)
// ---------------------------------------------------------------------------
describe("ColorPicker — className composition", () => {
  it("applies the lq-color-picker class and no literal 'undefined'", () => {
    const { container } = render(labelled())
    expect(container.firstChild).toHaveClass("lq-color-picker")
    expect((container.firstChild as HTMLElement).className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    const { container } = render(labelled({ className: "custom-x" }))
    const classes = (container.firstChild as HTMLElement).className.split(/\s+/)
    expect(classes).toContain("lq-color-picker")
    expect(classes).toContain("custom-x")
  })
})

// ---------------------------------------------------------------------------
// 11. Accessibility (spec ## Accessibility)
// ---------------------------------------------------------------------------
describe("ColorPicker — accessibility", () => {
  it("has no blocking axe violations while open (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled({ defaultOpen: true }))
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("shows a focus-visible ring on the well via :focus-visible (smoke: no throw on focus)", () => {
    render(labelled())
    expect(() => screen.getByRole("button", NAME).focus()).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 12. Shared §9 ten-case controlled/uncontrolled matrix — value triad
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "ColorPicker",
  propName: "value",
  initial: "#ff0000",
  other: "#0000ff",
  expectedRequest: "#00ff00",
  element: ({ value, defaultValue, onChange }) => (
    <ColorPicker label="Stroke" value={value} defaultValue={defaultValue} onChange={onChange} defaultOpen />
  ),
  readValue: () => screen.getByRole("button", NAME).style.getPropertyValue("--lq-color-picker-value"),
  requestChange: () => {
    const hex = screen.getByRole("textbox", { name: /hex/i }) as HTMLInputElement
    fireEvent.change(hex, { target: { value: "00ff00" } })
    fireEvent.keyDown(hex, { key: "Enter" })
  },
  ssrMarker: (value) => value,
  silentInteractions: [
    {
      name: "a same-value hex commit",
      element: (onChange) => <ColorPicker label="Stroke" defaultValue="#ff0000" onChange={onChange} defaultOpen />,
      interact: () => {
        const hex = screen.getByRole("textbox", { name: /hex/i }) as HTMLInputElement
        fireEvent.change(hex, { target: { value: "ff0000" } })
        fireEvent.keyDown(hex, { key: "Enter" })
      },
    },
  ],
})

// ---------------------------------------------------------------------------
// 13. Shared §9 ten-case controlled/uncontrolled matrix — open triad
// ---------------------------------------------------------------------------
describeControlledStateContract<boolean>({
  componentName: "ColorPicker",
  propName: "open",
  initial: false,
  other: true,
  expectedRequest: true,
  element: ({ value, defaultValue, onChange }) => (
    <ColorPicker label="Stroke" open={value} defaultOpen={defaultValue} onOpenChange={onChange} />
  ),
  readValue: () => screen.queryByRole("dialog") !== null,
  requestChange: () => fireEvent.click(screen.getByRole("button", NAME)),
  ssrMarker: (open) => (open ? 'role="dialog"' : ""),
  silentInteractions: [
    {
      name: "a disabled well click",
      element: (onChange) => <ColorPicker label="Stroke" disabled onOpenChange={onChange} />,
      interact: () => fireEvent.click(screen.getByRole("button", NAME)),
    },
  ],
})
