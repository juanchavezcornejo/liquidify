/**
 * Unit suite for the ColorPicker component (LQ-725).
 *
 * Derived from spec.md sections `## Anatomy`, `## States`, `## Variants`,
 * `## Interaction`, `## Accessibility`, and `## Sizes`, as reshaped by the
 * 2026-07-30 design (`docs/superpowers/specs/2026-07-30-color-picker-native-input-design.md`):
 * activation delegates to the platform's own colour picker via a native
 * `<input type="color">`, so the bespoke `Popup` sheet — and with it the
 * `open` / `defaultOpen` / `onOpenChange` presentation triad — is gone.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Contract this suite locks down:
 *   - the well: `<span class="lq-color-picker-well">`, decoration only (it
 *     hosts the conic rim + centre disc, which an `<input>` cannot carry)
 *   - the control: `<input type="color">` inside the well, reachable via
 *     `screen.getByLabelText(...)` — a colour input has no ARIA role mapping,
 *     so it is never queried by role
 *   - no dialog, no `aria-haspopup`: the picker surface is the OS's, not ours
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, cleanup)
 *   - \@testing-library/user-event (tab / click modality)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, afterEach, expectTypeOf)
 *
 * jsdom caveat: it implements the colour input's value-sanitisation algorithm
 * (6-digit lowercase hex only) but renders no picker, so every assertion here
 * is about value and attributes — never picker presentation. Alpha-bearing
 * values are therefore asserted through the disc custom property, not through
 * a round-trip of the input's own `value`.
 *
 * Mutation probe (ADR-0002): drop the `type="color"` attribute from the input
 * — "renders a native <input type='color'> as the control" goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Ref } from "react"
import { createRef, StrictMode, useState } from "react"
import { flushSync } from "react-dom"
import { renderToString } from "react-dom/server"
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

const labelled = (extra?: Record<string, unknown>) => <ColorPicker label="Stroke" {...extra} />

/** The colour input — a colour input has no role, so it is found by its name. */
const control = (): HTMLInputElement => screen.getByLabelText("Stroke") as HTMLInputElement

/** The decorative well `<span>` that carries the rim, disc, and colour var. */
const well = (): HTMLElement => document.querySelector(".lq-color-picker-well") as HTMLElement

/** The colour the centre disc is actually painted with. */
const disc = (): string => well().style.getPropertyValue("--lq-color-picker-value")

/**
 * Report `serialised` from the control and fire its change event.
 *
 * jsdom applies the colour input's hex-only value-sanitisation algorithm, so a
 * plain `fireEvent.input(el, { target: { value } })` can never reproduce what a
 * real control returns: with `alpha` set the platform leaves plain-hex mode and
 * reports a CSS `color(srgb …)` string instead (captured from Safari 26 — the
 * behaviour follows the attribute, not the engine). Overriding the getter is the
 * only way to put that dialect in front of the component under jsdom.
 */
const reportFromPlatform = (serialised: string): void => {
  const input = control()
  let platformValue = serialised
  Object.defineProperty(input, "value", {
    configurable: true,
    get: () => platformValue,
    set: (next: string) => {
      platformValue = next
    },
  })
  fireEvent.input(input)
}

// ---------------------------------------------------------------------------
// 1. Anatomy — wrapper, label slot, well, native control (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("ColorPicker — anatomy", () => {
  it("renders an outer wrapper <div>", () => {
    const { container } = render(labelled())
    expect(container.querySelector("div")).toBeInTheDocument()
  })

  it("renders a native <input type='color'> as the control", () => {
    render(labelled())
    const input = control()
    expect(input.tagName).toBe("INPUT")
    expect(input).toHaveAttribute("type", "color")
  })

  it("renders the well as a decorative <span> hosting the control", () => {
    render(labelled())
    expect(well().tagName).toBe("SPAN")
    expect(well()).toHaveClass("lq-color-picker-well")
    expect(well()).toContainElement(control())
  })

  it("advertises no popup of its own: the picker surface belongs to the OS", () => {
    render(labelled())
    expect(control()).not.toHaveAttribute("aria-haspopup")
    expect(control()).not.toHaveAttribute("aria-expanded")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders a string label through Text with colour inherited (ADR-0028)", () => {
    render(labelled())
    const label = screen.getByText("Stroke")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-color", "inherit")
  })

  it("associates the label with the control via native <label htmlFor>", () => {
    render(labelled())
    // A genuine native pairing rather than a <button> approximation: htmlFor
    // targets the control's id, which is also what makes getByLabelText resolve
    // it. That activating the label FOCUSES the control is browser behaviour
    // jsdom does not implement, so it is asserted in the e2e suite instead.
    const label = document.querySelector(".lq-color-picker-label") as HTMLLabelElement
    expect(label.htmlFor).toBe(control().id)
    expect(control().id).not.toBe("")
  })

  it("passes an element label through unwrapped (no double-wrap in Text)", () => {
    render(<ColorPicker label={<Icon name="bold" aria-label="Stroke" />} />)
    expect(document.querySelector(".lq-color-picker-label .lq-text")).toBeNull()
    expect(screen.getByLabelText("Stroke")).toBeInTheDocument()
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled())
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. States (spec ## States) — idle / focused / disabled
// ---------------------------------------------------------------------------
describe("ColorPicker — states", () => {
  it("disabled: data-disabled on the wrapper and native disabled on the control", () => {
    const { container } = render(labelled({ disabled: true }))
    expect(container.firstChild).toHaveAttribute("data-disabled")
    expect(control()).toBeDisabled()
  })

  it("disabled: no aria-disabled — native disabled is the truthful signal", () => {
    render(labelled({ disabled: true }))
    expect(control()).not.toHaveAttribute("aria-disabled")
  })

  it("disabled: Tab cannot reach the control", async () => {
    const user = userEvent.setup()
    render(labelled({ disabled: true }))
    await user.tab()
    expect(control()).not.toHaveFocus()
  })

  it("disabled: an input event commits nothing", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    fireEvent.input(control(), { target: { value: "#00ff00" } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("focused: the control is focusable and receives keyboard focus", () => {
    render(labelled())
    control().focus()
    expect(control()).toHaveFocus()
  })

  it("idle: Tab moves the control from idle into focused", async () => {
    const user = userEvent.setup()
    render(labelled())
    expect(control()).not.toHaveFocus()
    await user.tab()
    expect(control()).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 3. Sizes (spec ## Sizes) — not sizable — and the removed axes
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
    expectTypeOf<ColorPickerProps>().toMatchTypeOf<ControlProps<HTMLInputElement>>()
  })

  it("ColorPickerProps does not declare a tint prop (type contract)", () => {
    // @ts-expect-error — ColorPicker has no tint axis (spec ## Out of scope)
    render(<ColorPicker label="X" tint="blue" />)
  })
})

describe("ColorPicker — no presentation triad (the OS owns the picker surface)", () => {
  it("declares no open prop (type contract)", () => {
    // @ts-expect-error — the OS picker's open state is not observable (spec ## Interaction)
    render(<ColorPicker label="X" open />)
  })

  it("declares no defaultOpen prop (type contract)", () => {
    // @ts-expect-error — the OS picker's open state is not observable (spec ## Interaction)
    render(<ColorPicker label="X" defaultOpen />)
  })

  it("declares no onOpenChange prop (type contract)", () => {
    // @ts-expect-error — the OS picker emits no dismissal signal (spec ## Interaction)
    render(<ColorPicker label="X" onOpenChange={() => {}} />)
  })
})

// ---------------------------------------------------------------------------
// 4. Value triad — uncontrolled / controlled / serialisation (spec ## Interaction)
// ---------------------------------------------------------------------------
describe("ColorPicker — value: uncontrolled", () => {
  it("seeds the disc fill from defaultValue via --lq-color-picker-value", () => {
    render(labelled({ defaultValue: "#ff0000" }))
    expect(disc()).toBe("#ff0000")
  })

  it("defaults the seed to #000000 when no defaultValue is given", () => {
    render(labelled())
    expect(disc()).toBe("#000000")
  })

  it("mirrors the value onto the control and onto data-value (SSR-durable)", () => {
    render(labelled({ defaultValue: "#ff0000" }))
    expect(control()).toHaveValue("#ff0000")
    expect(well()).toHaveAttribute("data-value", "#ff0000")
  })

  it("a colour input event updates the disc and fires onChange", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    fireEvent.input(control(), { target: { value: "#00ff00" } })
    expect(onChange).toHaveBeenCalledWith("#00ff00")
    expect(disc()).toBe("#00ff00")
  })

  it("fires live, on every drag step inside the OS picker", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    fireEvent.input(control(), { target: { value: "#00ff00" } })
    fireEvent.input(control(), { target: { value: "#0000ff" } })
    expect(onChange).toHaveBeenNthCalledWith(1, "#00ff00")
    expect(onChange).toHaveBeenNthCalledWith(2, "#0000ff")
  })

  it("a same-value commit emits nothing", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: "#ff0000", onChange }))
    fireEvent.input(control(), { target: { value: "#ff0000" } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("expands a 3-digit shorthand seed to the 6-digit form the control accepts", () => {
    render(labelled({ defaultValue: "#f00" }))
    expect(disc()).toBe("#ff0000")
    expect(control()).toHaveValue("#ff0000")
  })

  it("falls back to the #000000 seed for an unparseable consumer value", () => {
    render(labelled({ defaultValue: "not-a-colour" }))
    expect(disc()).toBe("#000000")
  })
})

describe("ColorPicker — the platform's colour() serialisation (Safari 26 regression)", () => {
  it("converts a color(srgb …) report to canonical hex", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: "#ff2d55", onChange }))
    reportFromPlatform("color(srgb 0 0.780392 0.988235)")
    expect(onChange).toHaveBeenCalledWith("#00c7fc")
    expect(disc()).toBe("#00c7fc")
  })

  it("carries the alpha channel through the / alpha component", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    reportFromPlatform("color(srgb 1 0 0 / 0.5)")
    expect(onChange).toHaveBeenCalledWith("#ff000080")
  })

  it("keeps the 6-digit form for a fully opaque color(srgb …) report", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    reportFromPlatform("color(srgb 1 0 0 / 1)")
    expect(onChange).toHaveBeenCalledWith("#ff0000")
  })

  it("clamps out-of-range components rather than emitting a bad hex", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    reportFromPlatform("color(srgb 1.2 -0.3 0.5)")
    expect(onChange).toHaveBeenCalledWith("#ff0080")
  })

  it("ignores an unmodelled colour form instead of falling back to black", () => {
    // A wider colour space cannot be reached without a `colorspace` attribute
    // the component never sets, but if one ever arrives it must not overwrite a
    // good value — the original bug was exactly this fallback firing.
    const onChange = vi.fn()
    render(labelled({ defaultValue: "#ff2d55", onChange }))
    reportFromPlatform("color(display-p3 1 0 0)")
    expect(onChange).not.toHaveBeenCalled()
    expect(disc()).toBe("#ff2d55")
  })
})

describe("ColorPicker — value: controlled", () => {
  it("ignores internal commits: the parent must re-render with a new value", () => {
    const onChange = vi.fn()
    render(labelled({ value: "#ff0000", onChange }))
    fireEvent.input(control(), { target: { value: "#00ff00" } })
    expect(onChange).toHaveBeenCalledWith("#00ff00")
    expect(disc()).toBe("#ff0000")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(labelled({ value: "#ff0000" }))
    rerender(labelled({ value: "#0000ff" }))
    expect(disc()).toBe("#0000ff")
  })

  it("pushes a parent-driven change into the control (it is uncontrolled + synced)", () => {
    // The control is not a React-controlled input — its own serialisation never
    // equals the hex written in — so the sync effect is what keeps the platform
    // picker on the same colour as the disc.
    const { rerender } = render(labelled({ value: "#ff0000" }))
    expect(control()).toHaveValue("#ff0000")
    rerender(labelled({ value: "#0000ff" }))
    expect(control()).toHaveValue("#0000ff")
  })

  it("does not reassign the control when its report already matches the value", () => {
    // The guard that keeps React out of an open platform picker: a control
    // already reporting the resolved colour (in the platform's own dialect) must
    // be left alone.
    render(labelled({ value: "#ff0000" }))
    const input = control()
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => "color(srgb 1 0 0)",
      set: () => {
        throw new Error("the control was reassigned while already on the resolved colour")
      },
    })
    expect(() => fireEvent.input(input)).not.toThrow()
  })
})

describe("ColorPicker — supportsOpacity (spec ## Interaction)", () => {
  it("sets the alpha attribute by default, so the platform carries the alpha channel", () => {
    render(labelled())
    expect(control()).toHaveAttribute("alpha")
  })

  it("omits the alpha attribute when supportsOpacity is false", () => {
    render(labelled({ supportsOpacity: false }))
    expect(control()).not.toHaveAttribute("alpha")
  })

  it("keeps the 8-digit #RRGGBBAA form when supportsOpacity", () => {
    render(labelled({ defaultValue: "#ff000080", supportsOpacity: true }))
    expect(disc()).toBe("#ff000080")
  })

  it("truncates to the 6-digit #RRGGBB form when supportsOpacity is false", () => {
    render(labelled({ defaultValue: "#ff000080", supportsOpacity: false }))
    expect(disc()).toBe("#ff0000")
    expect(control()).toHaveValue("#ff0000")
  })

  it("expands a 4-digit shorthand alpha seed", () => {
    render(labelled({ defaultValue: "#f008" }))
    expect(disc()).toBe("#ff000088")
  })
})

// ---------------------------------------------------------------------------
// 5. Labels (spec ## Anatomy / ## Accessibility) — labelsHidden
// ---------------------------------------------------------------------------
describe("ColorPicker — labelsHidden", () => {
  it("removes the visible label text while the accessible name persists", () => {
    render(labelled({ labelsHidden: true }))
    expect(screen.queryByText("Stroke")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Stroke")).toBeInTheDocument()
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

  it("labelsHidden invents no aria-label from a non-string label", () => {
    // Only a string/number label can become an accessible name; an element
    // label has no text to lift, so no aria-label is fabricated from it.
    render(<ColorPicker label={<Icon name="bold" />} labelsHidden />)
    expect(document.querySelector(".lq-color-picker-label")).toBeNull()
    expect(document.querySelector('input[type="color"]')).not.toHaveAttribute("aria-label")
  })
})

// ---------------------------------------------------------------------------
// 6. ref forwarding (charter §4)
// ---------------------------------------------------------------------------
describe("ColorPicker — ref", () => {
  it("forwards a ref to the native color input", () => {
    const ref = createRef<HTMLInputElement>()
    render(<ColorPicker label="Stroke" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current).toHaveClass("lq-color-picker-input")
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
    expect(node).toBeInstanceOf(HTMLInputElement)
  })

  it("types the public ref against the primary native input (charter §4)", () => {
    expectTypeOf<ColorPickerProps["ref"]>().toEqualTypeOf<Ref<HTMLInputElement> | undefined>()
  })
})

// ---------------------------------------------------------------------------
// 7. className composition (ADR-0007)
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
// 8. Accessibility (spec ## Accessibility)
// ---------------------------------------------------------------------------
describe("ColorPicker — accessibility", () => {
  it("shows a focus-visible ring via the well (smoke: no throw on focus)", () => {
    render(labelled())
    expect(() => control().focus()).not.toThrow()
  })

  it("has no blocking axe violations with a hidden label (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled({ labelsHidden: true }))
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 9. Shared §9 ten-case controlled/uncontrolled matrix — the value triad
//    (the only triad: the presentation triad went with the bespoke sheet)
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "ColorPicker",
  propName: "value",
  initial: "#ff0000",
  other: "#0000ff",
  expectedRequest: "#00ff00",
  element: ({ value, defaultValue, onChange }) => (
    <ColorPicker label="Stroke" value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => disc(),
  requestChange: () => fireEvent.input(control(), { target: { value: "#00ff00" } }),
  ssrMarker: (value) => value,
  silentInteractions: [
    {
      name: "a same-value colour input",
      element: (onChange) => <ColorPicker label="Stroke" defaultValue="#ff0000" onChange={onChange} />,
      interact: () => fireEvent.input(control(), { target: { value: "#ff0000" } }),
    },
    {
      name: "an input event on a disabled control",
      element: (onChange) => <ColorPicker label="Stroke" disabled onChange={onChange} />,
      interact: () => fireEvent.input(control(), { target: { value: "#00ff00" } }),
    },
  ],
})

describe("P2 ColorPicker native contract", () => {
  it("only references the visible label when it supplies the accessible name", () => {
    const { rerender } = render(<ColorPicker label="Stroke" />)
    const input = screen.getByLabelText("Stroke")
    expect(input).toHaveAttribute("aria-labelledby", screen.getByText("Stroke").closest("label")?.id)
    rerender(<ColorPicker label="Stroke" aria-label="Outline" />)
    expect(input).not.toHaveAttribute("aria-labelledby")
    expect(input).toHaveAccessibleName("Outline")
    rerender(<ColorPicker label="Stroke" labelsHidden />)
    expect(input).not.toHaveAttribute("aria-labelledby")
    expect(input).toHaveAccessibleName("Stroke")
  })

  it("forwards explicit naming to the input, taking precedence over the visible label", () => {
    render(
      <>
        <span id="external-name">External color</span>
        <ColorPicker label="Stroke" aria-label="Custom color" aria-labelledby="external-name" />
      </>,
    )
    expect(screen.getByLabelText("External color")).toHaveAttribute("type", "color")
  })
  it("names a hidden element label through an explicit aria-label", () => {
    render(<ColorPicker label={<span>Stroke</span>} labelsHidden aria-label="Hidden stroke" />)
    expect(screen.getByLabelText("Hidden stroke")).toHaveAttribute("type", "color")
  })
  it("restores a rejected native request even when the controlled prop stays unchanged", () => {
    const change = vi.fn()
    const view = render(<ColorPicker label="Stroke" value="#ff0000" supportsOpacity={false} onChange={change} />)
    fireEvent.input(control(), { target: { value: "#0000ff" } })
    expect(change).toHaveBeenCalledExactlyOnceWith("#0000ff")
    expect(control()).toHaveValue("#ff0000")
    view.rerender(<ColorPicker label="Stroke" value="#ff0000" supportsOpacity={false} onChange={change} />)
    expect(control()).toHaveValue("#ff0000")
  })
  it.each(["#f00", "#ff0000ff"])("suppresses equivalent native color requests against %s", (value) => {
    const change = vi.fn()
    render(<ColorPicker label="Stroke" value={value} supportsOpacity={false} onChange={change} />)
    fireEvent.input(control(), { target: { value: "#ff0000" } })
    expect(change).not.toHaveBeenCalled()
  })
  it("applies a transformed committed color and then a delayed accepted color", () => {
    const change = vi.fn()
    const view = render(<ColorPicker label="Stroke" value="#ff0000" supportsOpacity={false} onChange={change} />)
    fireEvent.input(control(), { target: { value: "#0000ff" } })
    expect(control()).toHaveValue("#ff0000")
    view.rerender(<ColorPicker label="Stroke" value="#00ff00" supportsOpacity={false} onChange={change} />)
    expect(control()).toHaveValue("#00ff00")
    view.rerender(<ColorPicker label="Stroke" value="#0000ff" supportsOpacity={false} onChange={change} />)
    expect(control()).toHaveValue("#0000ff")
  })
})

describe("P2 native color reconciliation timing", () => {
  it("does not write the native value for accepted live steps", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Accepted = () => {
      const [value, setValue] = useState("#ff0000")
      return <ColorPicker label="Stroke" value={value} supportsOpacity={false} onChange={setValue} />
    }
    render(<Accepted />)
    const input = control(),
      writes = vi.spyOn(input, "value", "set")
    fireEvent.input(input, { target: { value: "#0000ff" } })
    expect(input).toHaveValue("#0000ff")
    expect(disc()).toBe("#0000ff")
    expect(writes).not.toHaveBeenCalled()
    fireEvent.input(input, { target: { value: "#00ff00" } })
    expect(input).toHaveValue("#00ff00")
    expect(writes).not.toHaveBeenCalled()
  })
  it("restores a transformed synchronous parent value", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Transformed = () => {
      const [value, setValue] = useState("#ff0000")
      return <ColorPicker label="Stroke" value={value} supportsOpacity={false} onChange={() => setValue("#00ff00")} />
    }
    render(<Transformed />)
    fireEvent.input(control(), { target: { value: "#0000ff" } })
    expect(control()).toHaveValue("#00ff00")
    expect(disc()).toBe("#00ff00")
  })
})

it("P2 preserves an accepted opaque-alpha native hex payload while deduplicating semantic repeats", () => {
  const change = vi.fn()
  render(<ColorPicker label="Stroke" defaultValue="#ff0000" onChange={change} />)
  reportFromPlatform("#0000ffff")
  expect(change).toHaveBeenCalledExactlyOnceWith("#0000ffff")
  reportFromPlatform("#0000ff")
  expect(change).toHaveBeenCalledTimes(1)
})

// Mutation-Probe: restoring defaultValue={colour}, dropping SSR style, or forwarding ref to the wrapper fails these regressions.
const requiredNode = <T,>(node: T | null): T => {
  if (node === null) throw new Error("Expected fixture node to exist")
  return node
}
const paint = (container: HTMLElement) =>
  requiredNode(container.querySelector<HTMLElement>(".lq-color-picker-well")).style.getPropertyValue(
    "--lq-color-picker-value",
  )
const reset = async (form: HTMLFormElement) => {
  await act(async () => {
    form.reset()
    await Promise.resolve()
  })
}

describe("ColorPicker audit regressions", () => {
  it("restores the mount seed silently on native reset, ignoring later default props", async () => {
    const change = vi.fn()
    const view = render(
      <form>
        <ColorPicker label="Color" defaultValue="#00ff00" supportsOpacity={false} onChange={change} />
      </form>,
    )
    fireEvent.input(view.getByLabelText("Color"), {
      target: { value: "#0000ff" },
    })
    view.rerender(
      <form>
        <ColorPicker label="Color" defaultValue="#ff0000" supportsOpacity={false} onChange={change} />
      </form>,
    )
    await reset(requiredNode(view.container.querySelector("form")))
    expect(view.getByLabelText("Color")).toHaveValue("#00ff00")
    expect(paint(view.container)).toBe("#00ff00")
    expect(change).toHaveBeenCalledExactlyOnceWith("#0000ff")
  })
  it("keeps a controlled parent authoritative after reset", async () => {
    const change = vi.fn()
    const view = render(
      <form>
        <ColorPicker label="Color" value="#ff0000" supportsOpacity={false} onChange={change} />
      </form>,
    )
    view.rerender(
      <form>
        <ColorPicker label="Color" value="#0000ff" supportsOpacity={false} onChange={change} />
      </form>,
    )
    await reset(requiredNode(view.container.querySelector("form")))
    expect(view.getByLabelText("Color")).toHaveValue("#0000ff")
    expect(paint(view.container)).toBe("#0000ff")
    expect(change).not.toHaveBeenCalled()
  })
  it("honors canceled reset and still resets disabled uncontrolled inputs", async () => {
    const view = render(
      <form onReset={(e) => e.preventDefault()}>
        <ColorPicker label="Color" defaultValue="#00ff00" supportsOpacity={false} />
      </form>,
    )
    fireEvent.input(view.getByLabelText("Color"), {
      target: { value: "#0000ff" },
    })
    await reset(requiredNode(view.container.querySelector("form")))
    expect(paint(view.container)).toBe("#0000ff")
    view.rerender(
      <form>
        <ColorPicker label="Color" defaultValue="#00ff00" supportsOpacity={false} disabled />
      </form>,
    )
    await reset(requiredNode(view.container.querySelector("form")))
    expect(paint(view.container)).toBe("#00ff00")
  })
  it("follows external form reassociation and skips queued work for an old owner", async () => {
    const fixture = (form: string) => (
      <>
        <form id="first" />
        <form id="second" />
        <ColorPicker label="Color" name="color" form={form} defaultValue="#00ff00" supportsOpacity={false} />
      </>
    )
    const view = render(fixture("first"))
    fireEvent.input(view.getByLabelText("Color"), {
      target: { value: "#0000ff" },
    })
    await act(async () => {
      requiredNode(view.container.querySelector<HTMLFormElement>("#first")).reset()
      flushSync(() => view.rerender(fixture("second")))
      await Promise.resolve()
    })
    expect(paint(view.container)).toBe("#0000ff")
    expect(view.getByLabelText("Color")).toHaveValue("#0000ff")
    await reset(requiredNode(view.container.querySelector("#first")))
    expect(paint(view.container)).toBe("#0000ff")
    await reset(requiredNode(view.container.querySelector("#second")))
    expect(paint(view.container)).toBe("#00ff00")
  })
  it("does not reset state after unmount or leave a listener for another instance", async () => {
    const change = vi.fn()
    const view = render(
      <form>
        <ColorPicker label="Color" defaultValue="#00ff00" onChange={change} />
      </form>,
    )
    const form = requiredNode(view.container.querySelector("form"))
    await act(async () => {
      form.reset()
      view.unmount()
      await Promise.resolve()
    })
    expect(change).not.toHaveBeenCalled()
    const next = render(
      <form>
        <ColorPicker label="Next" defaultValue="#ff0000" supportsOpacity={false} />
      </form>,
    )
    fireEvent.input(next.getByLabelText("Next"), {
      target: { value: "#0000ff" },
    })
    await reset(form)
    expect(paint(next.container)).toBe("#0000ff")
  })
  it.each(["#ff0000", "#ff000080"])("serializes the selected %s swatch before hydration", (color) => {
    const host = document.createElement("div")
    host.innerHTML = renderToString(<ColorPicker label="SSR" defaultValue={color} />)
    expect(paint(host)).toBe(color)
    expect(host.querySelector(".lq-color-picker-well")).toHaveAttribute("data-value", color)
  })
  it("forwards the public ref to a focusable native input", () => {
    const ref = createRef<HTMLInputElement>()
    const view = render(<ColorPicker label="Color" ref={ref} />)
    expect(ref.current).toBe(view.getByLabelText("Color"))
    requiredNode(ref.current).focus()
    expect(ref.current).toHaveFocus()
  })
  it("balances callback cleanup under StrictMode and ref replacement", () => {
    const first = vi.fn(),
      second = vi.fn()
    const ref = vi.fn(() => first)
    const nextRef = vi.fn(() => second)
    const view = render(
      <StrictMode>
        <ColorPicker label="Color" ref={ref} />
      </StrictMode>,
    )
    const input = view.getByLabelText("Color")
    view.rerender(
      <StrictMode>
        <ColorPicker label="Color" ref={nextRef} />
      </StrictMode>,
    )
    expect(nextRef).toHaveBeenLastCalledWith(input)
    expect(first).toHaveBeenCalledTimes(ref.mock.calls.length)
    view.unmount()
    expect(second).toHaveBeenCalledTimes(nextRef.mock.calls.length)
  })
  it("submits named colors, omits disabled fields and forwards native naming/focus props", () => {
    const focus = vi.fn(),
      blur = vi.fn()
    const view = render(
      <form id="owner">
        <p id="hint">Color help</p>
        <p id="error">Invalid color</p>
        <ColorPicker
          label="Color"
          id="caller-color"
          name="color"
          defaultValue="#123456"
          supportsOpacity={false}
          aria-describedby="hint"
          aria-invalid="true"
          aria-errormessage="error"
          tabIndex={0}
          onFocus={focus}
          onBlur={blur}
        />
        <ColorPicker label="Disabled" name="disabled" disabled />
      </form>,
    )
    const input = view.getByLabelText("Color")
    expect(input).toHaveAttribute("id", "caller-color")
    expect(input).toHaveAttribute("aria-describedby", "hint")
    expect(input).toHaveAttribute("aria-errormessage", "error")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAttribute("tabindex", "0")
    fireEvent.focus(input)
    fireEvent.blur(input)
    expect(focus).toHaveBeenCalledTimes(1)
    expect(blur).toHaveBeenCalledTimes(1)
    const data = new FormData(requiredNode(view.container.querySelector("form")))
    expect(data.get("color")).toBe("#123456")
    expect(data.has("disabled")).toBe(false)
  })
})
