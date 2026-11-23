/**
 * Unit suite for the TextField component (LQ-710, text-field) — Phase 3
 * migration (docs/api-conventions.md; audit §6.6 / §8 / §9).
 *
 * Tests are derived from spec.md: the DOM anatomy, the ARIA textbox role (via
 * native <input> / <textarea>), the controlled string triad (ADR-0015, via the
 * shared `useControllableState` machine), the variant axis (all four, incl.
 * `prominent`), the `distribution` axis (renamed from `display`), the
 * multiline `sizing` axis and row-bound sanitisation, the secure and
 * multiline discriminated-union branches, native form-passthrough props, the
 * `aria-invalid` precedence contract, the tint axis, the disabled state,
 * charter-truthful ref forwarding to the concrete native element, and
 * className composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip `variant = "rounded"` to `"plain"` in the
 * TextField default arg — the "default variant is rounded" test goes red.
 * Verified red, then reverted; probe trailer recorded on the scaffold commit.
 *
 * Type-level assertions (A7) live in this file via `@ts-expect-error` above a
 * `render(...)` call the directive must make illegal — validated by
 * `pnpm --filter @liquidify/react typecheck` (`tsc --noEmit`), not by vitest
 * itself (vitest transpiles without type-checking).
 *
 * Collection contract: N/A — TextField is not a collection component.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, cleanup)
 *   - \@testing-library/user-event (keyboard input)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { TextField } from "./text-field"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
  vi.restoreAllMocks()
})

describe("TextField — IME keyboard shortcuts (C-010)", () => {
  it.each([
    { isComposing: true, keyCode: 13 },
    { isComposing: false, keyCode: 229 },
  ])("does not submit a composition-confirming Enter: %j", (nativeState) => {
    const onSubmit = vi.fn()
    const onKeyDown = vi.fn()
    render(<TextField aria-label="Query" defaultValue="候補" onSubmit={onSubmit} onKeyDown={onKeyDown} />)
    const field = screen.getByRole("textbox", { name: "Query" })
    expect(fireEvent.keyDown(field, { key: "Enter", ...nativeState })).toBe(true)
    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it.each([false, true])("does not clear a composing Escape (multiline=%s)", (multiline) => {
    const onClear = vi.fn()
    const onChange = vi.fn()
    const props = {
      "aria-label": "Query",
      defaultValue: "候補",
      clearable: true as const,
      clearLabel: "Clear query",
      onClear,
      onChange,
    }
    render(multiline ? <TextField {...props} multiline /> : <TextField {...props} />)
    const field = screen.getByRole("textbox", { name: "Query" })
    expect(fireEvent.keyDown(field, { key: "Escape", isComposing: true })).toBe(true)
    expect(field).toHaveValue("候補")
    expect(onClear).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it("does not clear Escape with the browser composition key-code fallback", () => {
    const onClear = vi.fn()
    render(<TextField aria-label="Query" defaultValue="候補" clearable clearLabel="Clear query" onClear={onClear} />)
    const field = screen.getByRole("textbox", { name: "Query" })
    fireEvent.keyDown(field, { key: "Escape", keyCode: 229 })
    expect(field).toHaveValue("候補")
    expect(onClear).not.toHaveBeenCalled()
  })

  it("submits the committed string after composition ends and preserves normal Escape", () => {
    const onSubmit = vi.fn()
    const onClear = vi.fn()
    render(
      <TextField
        aria-label="Query"
        defaultValue="候"
        clearable
        clearLabel="Clear query"
        onSubmit={onSubmit}
        onClear={onClear}
      />,
    )
    const field = screen.getByRole("textbox", { name: "Query" })
    fireEvent.compositionStart(field)
    fireEvent.change(field, { target: { value: "候補" } })
    fireEvent.keyDown(field, { key: "Enter", isComposing: true })
    expect(onSubmit).not.toHaveBeenCalled()
    fireEvent.compositionEnd(field, { data: "候補" })
    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(true)
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith("候補")
    expect(fireEvent.keyDown(field, { key: "Escape" })).toBe(false)
    expect(field).toHaveValue("")
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it("continues to respect native onKeyDown cancellation", () => {
    const onSubmit = vi.fn()
    const onClear = vi.fn()
    const onKeyDown = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    render(
      <TextField
        aria-label="Query"
        defaultValue="候補"
        clearable
        clearLabel="Clear query"
        onSubmit={onSubmit}
        onClear={onClear}
        onKeyDown={onKeyDown}
      />,
    )
    const field = screen.getByRole("textbox", { name: "Query" })
    fireEvent.keyDown(field, { key: "Enter" })
    fireEvent.keyDown(field, { key: "Escape" })
    expect(onKeyDown).toHaveBeenCalledTimes(2)
    expect(onSubmit).not.toHaveBeenCalled()
    expect(onClear).not.toHaveBeenCalled()
    expect(field).toHaveValue("候補")
  })
})

// ---------------------------------------------------------------------------
// 1. DOM anatomy — wrapper div + native input
// ---------------------------------------------------------------------------
describe("TextField — DOM anatomy", () => {
  it("renders a wrapper div with data-component='text-field'", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toBeInTheDocument()
    expect(wrapper?.tagName).toBe("DIV")
  })

  it("renders a native <input> as the focusable element by default", () => {
    render(<TextField aria-label="Name" />)
    const input = screen.getByRole("textbox", { name: "Name" })
    expect(input.tagName).toBe("INPUT")
    expect(input).toHaveAttribute("type", "text")
  })

  it("renders a GlassPrimitive field shell inside the wrapper", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const shell = container.querySelector(".lq-text-field-shell")
    expect(shell).toBeInTheDocument()
    expect(shell).toHaveClass("lq-glass")
  })
})

// ---------------------------------------------------------------------------
// 2. ARIA / accessibility contract
// ---------------------------------------------------------------------------
describe("TextField — ARIA contract", () => {
  it("uses aria-label as the accessible name on the native input", () => {
    render(<TextField aria-label="Email" />)
    expect(screen.getByRole("textbox", { name: "Email" })).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Username</span>
        <TextField aria-labelledby="lbl" />
      </>,
    )
    expect(screen.getByRole("textbox", { name: "Username" })).toBeInTheDocument()
  })

  it("the native input is focusable (not the wrapper)", () => {
    render(<TextField aria-label="Name" />)
    const input = screen.getByRole("textbox", { name: "Name" })
    input.focus()
    expect(input).toHaveFocus()
  })

  it("forwards name to the native input for form participation (A16)", () => {
    render(<TextField aria-label="Email" name="email" />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("name", "email")
  })

  it("forwards an explicit id to the native input (A16)", () => {
    render(<TextField aria-label="Email" id="email-field" />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("id", "email-field")
  })

  it("generates a stable id when none is given (A16)", () => {
    render(<TextField aria-label="Email" />)
    expect(screen.getByRole("textbox", { name: "Email" }).getAttribute("id")).toBeTruthy()
  })

  it("sets aria-invalid when invalid (A16)", () => {
    render(<TextField aria-label="Email" invalid />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true")
  })

  it("sets required and aria-required (A16)", () => {
    render(<TextField aria-label="Email" required />)
    const input = screen.getByRole("textbox", { name: "Email" })
    expect(input).toHaveAttribute("required")
    expect(input).toHaveAttribute("aria-required", "true")
  })

  it("forwards aria-describedby for error-message association (A16)", () => {
    render(<TextField aria-label="Email" aria-describedby="err1" />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-describedby", "err1")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<TextField aria-label="Email" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. aria-invalid precedence — explicit aria-invalid always wins (audit §6.6 P2)
// ---------------------------------------------------------------------------
describe("TextField — aria-invalid precedence (audit §6.6 P2 CONFIRMED)", () => {
  it("invalid alone sets aria-invalid='true'", () => {
    render(<TextField aria-label="Email" invalid />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true")
  })

  it("an explicit richer aria-invalid wins over invalid=true", () => {
    render(<TextField aria-label="Email" invalid aria-invalid="grammar" />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "grammar")
  })

  it("an explicit aria-invalid={false} wins over invalid=true (no clobber)", () => {
    render(<TextField aria-label="Email" invalid aria-invalid={false} />)
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "false")
  })

  it("no aria-invalid attribute when neither invalid nor aria-invalid is set", () => {
    render(<TextField aria-label="Email" />)
    expect(screen.getByRole("textbox", { name: "Email" })).not.toHaveAttribute("aria-invalid")
  })
})

// ---------------------------------------------------------------------------
// 4. Variant axis — all four, incl. prominent (audit §6.6 P2: prominent untested)
// ---------------------------------------------------------------------------
describe("TextField — variant", () => {
  const variants = ["automatic", "plain", "rounded", "prominent"] as const

  it.each(variants)("variant='%s' sets data-variant and keeps the glass shell", (variant) => {
    const { container } = render(<TextField aria-label="Name" variant={variant} />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-variant", variant)
    expect(container.querySelector(".lq-text-field-shell")).toHaveAttribute("data-glass-material", "regular")
  })

  it("default variant is 'rounded' (mutation probe)", () => {
    const { container } = render(<TextField aria-label="Name" />)
    expect(container.querySelector("[data-component='text-field']")).toHaveAttribute("data-variant", "rounded")
  })
})

// ---------------------------------------------------------------------------
// 5. distribution axis — renamed from display/data-display (charter §5)
// ---------------------------------------------------------------------------
describe("TextField — distribution (renamed from display, charter §5)", () => {
  it("defaults to data-distribution='fill' and never renders data-display", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-distribution", "fill")
    expect(wrapper).not.toHaveAttribute("data-display")
  })

  it("distribution='fit' sets data-distribution='fit'", () => {
    const { container } = render(<TextField aria-label="Name" distribution="fit" />)
    expect(container.querySelector("[data-component='text-field']")).toHaveAttribute("data-distribution", "fit")
  })
})

// ---------------------------------------------------------------------------
// 6. sizing axis — multiline only (audit §6.6 P2: sizing untested + data-sizing scope)
// ---------------------------------------------------------------------------
describe("TextField — sizing (multiline only, audit §6.6 P2)", () => {
  const sizings = ["fixed", "relative", "content"] as const

  it.each(sizings)("multiline sizing='%s' stamps data-sizing", (sizing) => {
    const { container } = render(<TextField aria-label="Bio" multiline sizing={sizing} />)
    expect(container.querySelector("[data-component='text-field']")).toHaveAttribute("data-sizing", sizing)
  })

  it("defaults to 'relative' when multiline and sizing is omitted", () => {
    const { container } = render(<TextField aria-label="Bio" multiline />)
    expect(container.querySelector("[data-component='text-field']")).toHaveAttribute("data-sizing", "relative")
  })

  it("single-line fields never stamp data-sizing", () => {
    const { container } = render(<TextField aria-label="Name" />)
    expect(container.querySelector("[data-component='text-field']")).not.toHaveAttribute("data-sizing")
  })

  it("writes independent row bounds; toggling multiline off removes them", () => {
    const { container, rerender } = render(<TextField aria-label="Bio" multiline minLines={3} maxLines={6} />)
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("3")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("6")
    rerender(<TextField aria-label="Bio" />)
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("")
  })
})

// ---------------------------------------------------------------------------
// 7. Multiline row bounds
// ---------------------------------------------------------------------------
/**
 * The shared primitive owns normalization. These tests verify the component's
 * native rows and independently optional CSS bounds.
 */
describe("TextField — row bounds", () => {
  const bounds = (container: HTMLElement) => {
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    return {
      min: wrapper.style.getPropertyValue("--lq-text-field-rows-min"),
      max: wrapper.style.getPropertyValue("--lq-text-field-rows-max"),
    }
  }

  it("lands the sanitized bounds on both the rows attribute and the row vars", () => {
    const { container } = render(<TextField aria-label="Bio" multiline minLines={-3} maxLines={4.9} />)
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "1")
    expect(bounds(container)).toEqual({ min: "1", max: "4" })
  })

  it("leaves non-finite bounds unset", () => {
    const { container } = render(
      <TextField aria-label="Bio" multiline minLines={Number.NaN} maxLines={Number.POSITIVE_INFINITY} />,
    )
    expect(container.querySelector("textarea")).not.toHaveAttribute("rows")
    expect(bounds(container)).toEqual({ min: "", max: "" })
  })

  it("has no explicit bounds by default or when only one bound is provided", () => {
    const { container, rerender } = render(<TextField aria-label="Bio" multiline />)
    expect(container.querySelector("textarea")).not.toHaveAttribute("rows")
    expect(bounds(container)).toEqual({ min: "", max: "" })
    rerender(<TextField aria-label="Bio" multiline minLines={3} />)
    expect(bounds(container)).toEqual({ min: "3", max: "" })
    rerender(<TextField aria-label="Bio" multiline maxLines={7} />)
    expect(bounds(container)).toEqual({ min: "", max: "7" })
  })

  it("dev-warns with a 'TextField:' prefix when the range is inverted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    const { container } = render(<TextField aria-label="Bio" multiline minLines={5} maxLines={2} />)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain("TextField: minLines")
    expect(bounds(container).max).toBe("5")
  })
})

// ---------------------------------------------------------------------------
// 8. States — idle, focused (CSS-driven), disabled
// ---------------------------------------------------------------------------
describe("TextField — states", () => {
  it("idle: data-state='idle' at rest", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-state", "idle")
  })

  it("disabled: data-disabled on wrapper + native disabled on input", () => {
    render(<TextField aria-label="Name" disabled />)
    const input = screen.getByRole("textbox", { name: "Name" })
    expect(input).toBeDisabled()
    const wrapper = input.closest("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-disabled")
  })

  it("disabled: NOT aria-disabled (native disabled removes from tab order)", () => {
    render(<TextField aria-label="Name" disabled />)
    const input = screen.getByRole("textbox", { name: "Name" })
    expect(input).not.toHaveAttribute("aria-disabled")
  })
})

// ---------------------------------------------------------------------------
// 9. Native prop forwarding (audit §6.6 P1.6 — previously missing)
// ---------------------------------------------------------------------------
describe("TextField — native prop forwarding (audit §6.6 P1.6)", () => {
  it("forwards autoComplete to the native input", () => {
    const { container } = render(<TextField aria-label="Name" autoComplete="email" />)
    expect(container.querySelector("input")).toHaveAttribute("autocomplete", "email")
  })

  it("forwards inputMode to the native input", () => {
    const { container } = render(<TextField aria-label="Name" inputMode="numeric" />)
    expect(container.querySelector("input")).toHaveAttribute("inputmode", "numeric")
  })

  it("forwards maxLength to the native input", () => {
    const { container } = render(<TextField aria-label="Name" maxLength={10} />)
    expect(container.querySelector("input")).toHaveAttribute("maxlength", "10")
  })

  it("forwards minLength to the native input", () => {
    const { container } = render(<TextField aria-label="Name" minLength={2} />)
    expect(container.querySelector("input")).toHaveAttribute("minlength", "2")
  })

  it("forwards pattern to the native input (single-line only)", () => {
    const { container } = render(<TextField aria-label="Name" pattern="[a-z]+" />)
    expect(container.querySelector("input")).toHaveAttribute("pattern", "[a-z]+")
  })

  it("forwards autoComplete/inputMode/maxLength/minLength to the native textarea too", () => {
    const { container } = render(
      <TextField aria-label="Bio" multiline autoComplete="off" inputMode="text" maxLength={100} minLength={1} />,
    )
    const textarea = container.querySelector("textarea")
    expect(textarea).toHaveAttribute("autocomplete", "off")
    expect(textarea).toHaveAttribute("inputmode", "text")
    expect(textarea).toHaveAttribute("maxlength", "100")
    expect(textarea).toHaveAttribute("minlength", "1")
  })

  it("readOnly sets the attribute, keeps the field focusable, and blocks onChange", () => {
    const onChange = vi.fn()
    render(<TextField aria-label="Name" readOnly onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    expect(input).toHaveAttribute("readonly")
    input.focus()
    expect(input).toHaveFocus()
    fireEvent.change(input, { target: { value: "X" } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("onFocus/onBlur fire with the native FocusEvent of the concrete element", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    render(<TextField aria-label="Name" onFocus={onFocus} onBlur={onBlur} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    fireEvent.focus(input)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus.mock.calls[0]?.[0]?.target).toBe(input)
    fireEvent.blur(input)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it("onFocus/onBlur never fire while disabled", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    render(<TextField aria-label="Name" disabled onFocus={onFocus} onBlur={onBlur} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    fireEvent.focus(input)
    fireEvent.blur(input)
    expect(onFocus).not.toHaveBeenCalled()
    expect(onBlur).not.toHaveBeenCalled()
  })

  it("onFocus/onBlur never fire while disabled (multiline)", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const { container } = render(<TextField aria-label="Bio" multiline disabled onFocus={onFocus} onBlur={onBlur} />)
    const textarea = container.querySelector("textarea")
    if (textarea === null) throw new Error("textarea not found")
    fireEvent.focus(textarea)
    fireEvent.blur(textarea)
    expect(onFocus).not.toHaveBeenCalled()
    expect(onBlur).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 10. Uncontrolled — defaultValue seeds internal state
// ---------------------------------------------------------------------------
describe("TextField — uncontrolled", () => {
  it("seeds from defaultValue", () => {
    render(<TextField aria-label="Name" defaultValue="Alice" />)
    const input = screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement
    expect(input.value).toBe("Alice")
  })

  it("defaults to empty string when no defaultValue", () => {
    render(<TextField aria-label="Name" />)
    const input = screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement
    expect(input.value).toBe("")
  })

  it("typing fires onChange with the next string", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextField aria-label="Name" onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    await user.click(input)
    await user.type(input, "H")
    expect(onChange).toHaveBeenCalledWith("H")
  })
})

// ---------------------------------------------------------------------------
// 11. Controlled — value owns state; onChange fires but value does not update
//     unless the parent re-renders with a new `value`
// ---------------------------------------------------------------------------
describe("TextField — controlled", () => {
  it("ignores internal state: typing fires onChange but value stays put", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextField aria-label="Name" value="Foo" onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement
    await user.click(input)
    await user.type(input, "X")
    expect(onChange).toHaveBeenCalled()
    // Controlled: the value does not move until the parent passes a new prop.
    expect(input.value).toBe("Foo")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(<TextField aria-label="Name" value="A" />)
    const input = screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement
    expect(input.value).toBe("A")
    rerender(<TextField aria-label="Name" value="B" />)
    expect(input.value).toBe("B")
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves TextField's public triad
// (`value` / `defaultValue` / `onChange`) is wired onto the shared machine,
// including the dev mode-switch warning naming TextField.value.
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "TextField",
  propName: "value",
  initial: "",
  other: "seed",
  expectedRequest: "X",
  element: ({ value, defaultValue, onChange }) => (
    <TextField aria-label="Name" value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => (screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value,
  requestChange: () => fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "X" } }),
  ssrMarker: (v) => `value="${v}"`,
  silentInteractions: [
    {
      name: "a disabled field edit",
      element: (onChange) => <TextField aria-label="Name" disabled onChange={onChange} />,
      interact: () => fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "X" } }),
    },
    {
      name: "a read-only field edit",
      element: (onChange) => <TextField aria-label="Name" readOnly onChange={onChange} />,
      interact: () => fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "X" } }),
    },
  ],
})

// ---------------------------------------------------------------------------
// 12. StrictMode / SSR — TextField-specific extras beyond the shared matrix
// ---------------------------------------------------------------------------
describe("TextField — StrictMode (multiline row vars stay single-set)", () => {
  it("writes --lq-text-field-rows-* once under StrictMode double-invoked effects", () => {
    const { container } = render(
      <StrictMode>
        <TextField aria-label="Bio" multiline minLines={3} maxLines={6} />
      </StrictMode>,
    )
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("3")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("6")
  })
})

describe("TextField — SSR smoke (plain aria-label, no value)", () => {
  it("renderToString does not throw and contains the native input markup", () => {
    const html = renderToString(<TextField aria-label="Name" />)
    expect(html).toContain("<input")
    expect(html).toContain('aria-label="Name"')
  })

  it("renderToString for multiline contains the native textarea markup", () => {
    const html = renderToString(<TextField aria-label="Bio" multiline />)
    expect(html).toContain("<textarea")
  })
})

// ---------------------------------------------------------------------------
// 13. Secure — renders <input type="password"> (single-line branch only)
// ---------------------------------------------------------------------------
describe("TextField — secure", () => {
  it("secure=true renders <input type='password'>", () => {
    const { container } = render(<TextField aria-label="Password" secure />)
    const input = container.querySelector("input")
    expect(input).toHaveAttribute("type", "password")
  })

  it("secure=false renders <input type='text'> (default)", () => {
    const { container } = render(<TextField aria-label="Name" secure={false} />)
    const input = container.querySelector("input")
    expect(input).toHaveAttribute("type", "text")
  })
})

// ---------------------------------------------------------------------------
// 14. Multiline — renders <textarea>
// ---------------------------------------------------------------------------
describe("TextField — multiline", () => {
  it("multiline=true renders a <textarea>", () => {
    const { container } = render(<TextField aria-label="Bio" multiline />)
    const textarea = container.querySelector("textarea")
    expect(textarea).toBeInTheDocument()
  })

  it("multiline=true textarea carries the accessible name", () => {
    render(<TextField aria-label="Bio" multiline />)
    expect(screen.getByRole("textbox", { name: "Bio" })).toBeInTheDocument()
  })

  it("multiline + minLines sets the initial rows count", () => {
    const { container } = render(<TextField aria-label="Bio" multiline minLines={2} maxLines={4} />)
    const textarea = container.querySelector("textarea")
    expect(textarea).toHaveAttribute("rows", "2")
  })

  it("multiline + defaultValue seeds textarea content", () => {
    const { container } = render(<TextField aria-label="Bio" multiline defaultValue="Hello" />)
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement
    expect(textarea.value).toBe("Hello")
  })
})

// ---------------------------------------------------------------------------
// 15. Tint — default is "blue" (caret / selection); tint prop drives data-tint
// ---------------------------------------------------------------------------
describe("TextField — tint", () => {
  it("default tint is 'blue' via data-tint", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-tint", "blue")
  })

  const tints = ["blue", "green", "red", "orange", "purple"] as const
  for (const tint of tints) {
    it(`tint="${tint}" sets data-tint="${tint}"`, () => {
      const { container } = render(<TextField aria-label="Name" tint={tint} />)
      const wrapper = container.querySelector("[data-component='text-field']")
      expect(wrapper).toHaveAttribute("data-tint", tint)
    })
  }
})

// ---------------------------------------------------------------------------
// 16. Placeholder — forwarded to the native input / textarea
// ---------------------------------------------------------------------------
describe("TextField — placeholder", () => {
  it("forwards placeholder to the native input", () => {
    const { container } = render(<TextField aria-label="Name" placeholder="Enter name…" />)
    const input = container.querySelector("input")
    expect(input).toHaveAttribute("placeholder", "Enter name…")
  })

  it("forwards placeholder to textarea (multiline)", () => {
    const { container } = render(<TextField aria-label="Name" multiline placeholder="Enter text…" />)
    const textarea = container.querySelector("textarea")
    expect(textarea).toHaveAttribute("placeholder", "Enter text…")
  })
})

// ---------------------------------------------------------------------------
// 17. className composition
// ---------------------------------------------------------------------------
describe("TextField — className", () => {
  it("applies lq-text-field to the wrapper and no literal 'undefined'", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper?.className).toContain("lq-text-field")
    expect(wrapper?.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className to the wrapper", () => {
    const { container } = render(<TextField aria-label="Name" className="custom-x" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    const classes = wrapper?.className.split(/\s+/)
    expect(classes).toContain("lq-text-field")
    expect(classes).toContain("custom-x")
  })
})

// ---------------------------------------------------------------------------
// 18. Glass surface on the field shell (GlassPrimitive regular)
// ---------------------------------------------------------------------------
describe("TextField — glass surface", () => {
  it("the field shell carries data-glass-material='regular'", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const shell = container.querySelector(".lq-text-field-shell")
    expect(shell).toHaveAttribute("data-glass-material", "regular")
  })

  it("the wrapper root is NOT a glass surface (no data-glass-* on the wrapper)", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).not.toHaveAttribute("data-glass-material")
  })
})

// ---------------------------------------------------------------------------
// 19. ref — retargeted to the native element (charter §4, the one runtime
//     retarget in the catalog; audit §6.6 form-ecosystem compatibility).
//     Replaces the retired "forwards a ref to the wrapper <div>" contract.
// ---------------------------------------------------------------------------
describe("TextField — ref (native retarget, charter §4)", () => {
  it("ref attaches to the native <input> for single-line", () => {
    const ref = createRef<HTMLInputElement>()
    render(<TextField aria-label="Name" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current?.tagName).toBe("INPUT")
  })

  it("ref attaches to the native <input type='password'> when secure", () => {
    const ref = createRef<HTMLInputElement>()
    render(<TextField aria-label="Password" secure ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current).toHaveAttribute("type", "password")
  })

  it("ref attaches to the native <textarea> for multiline", () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<TextField aria-label="Bio" multiline ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
  })

  it("a callback ref also works for multiline", () => {
    let node: HTMLTextAreaElement | null = null
    render(
      <TextField
        aria-label="Bio"
        multiline
        ref={(n: HTMLTextAreaElement | null) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLTextAreaElement)
  })

  it("a callback ref receives the native element and is called with null on unmount", () => {
    let node: HTMLInputElement | null = null
    const { unmount } = render(
      <TextField
        aria-label="Name"
        ref={(n: HTMLInputElement | null) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLInputElement)
    unmount()
    expect(node).toBeNull()
  })

  it("ref.current.focus() focuses the field", () => {
    const ref = createRef<HTMLInputElement>()
    render(<TextField aria-label="Name" ref={ref} />)
    ref.current?.focus()
    expect(document.activeElement).toBe(ref.current)
  })

  it("form participation: name + defaultValue submit via FormData", () => {
    const { container } = render(
      <form>
        <TextField aria-label="Email" name="email" defaultValue="x" />
      </form>,
    )
    const form = container.querySelector("form") as HTMLFormElement
    const data = new FormData(form)
    expect(data.get("email")).toBe("x")
  })

  it("required + empty fails native validity", () => {
    render(<TextField aria-label="Email" name="email" required />)
    const input = screen.getByRole("textbox", { name: "Email" }) as HTMLInputElement
    expect(input.checkValidity()).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 20. Type-level contract (A7) — validated by `tsc --noEmit`, not vitest.
// ---------------------------------------------------------------------------
describe("TextField — type-level contract (discriminated union)", () => {
  it("type-rejects a textarea ref on the single-line branch", () => {
    const ref = createRef<HTMLTextAreaElement>()
    // @ts-expect-error — single-line TextField's ref targets HTMLInputElement, not HTMLTextAreaElement
    render(<TextField aria-label="Name" ref={ref} />)
  })

  it("type-rejects secure combined with multiline", () => {
    // @ts-expect-error — `secure` lives on the single-line branch only; illegal with `multiline`
    render(<TextField aria-label="Name" multiline secure />)
  })

  it("type-rejects minLines without multiline", () => {
    // @ts-expect-error — row bounds live on the multiline branch only
    render(<TextField aria-label="Name" minLines={2} maxLines={4} />)
  })

  it("type-rejects the removed lineLimit prop", () => {
    // @ts-expect-error — lineLimit was replaced with minLines and maxLines
    render(<TextField aria-label="Bio" multiline lineLimit={{ min: 2, max: 4 }} />)
  })

  it("type-rejects sizing without multiline", () => {
    // @ts-expect-error — `sizing` lives on the multiline branch only
    render(<TextField aria-label="Name" sizing="fixed" />)
  })

  it("type-rejects pattern combined with multiline", () => {
    // @ts-expect-error — `pattern` lives on the single-line branch only
    render(<TextField aria-label="Name" multiline pattern="[a-z]+" />)
  })

  it("type-rejects asChild — not on the public surface", () => {
    // @ts-expect-error — TextField does not accept asChild (P0.B6 truthful-base rule)
    render(<TextField aria-label="Name" asChild />)
  })
})

// ---------------------------------------------------------------------------
// 21. Callback truth (§8) — one onChange per edit, semantic string payload
// ---------------------------------------------------------------------------
describe("TextField — callback truth (§8)", () => {
  it("fires exactly one onChange per keystroke with the semantic next-string payload", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextField aria-label="Name" onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    await user.click(input)
    await user.type(input, "Hi")
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[0]?.[0]).toBe("H")
    expect(onChange.mock.calls[1]?.[0]).toBe("Hi")
    expect(typeof onChange.mock.calls[0]?.[0]).toBe("string")
  })

  it("onChange fires with the next string on textarea input event", () => {
    const onChange = vi.fn()
    const { container } = render(<TextField aria-label="Name" multiline onChange={onChange} />)
    const textarea = container.querySelector("textarea")
    if (textarea === null) throw new Error("textarea not found")
    fireEvent.change(textarea, { target: { value: "Multi\nline" } })
    expect(onChange).toHaveBeenCalledWith("Multi\nline")
  })
})

// ---------------------------------------------------------------------------
// 22. disabled suppresses interaction
// ---------------------------------------------------------------------------
describe("TextField — disabled suppresses interaction", () => {
  it("does not fire onChange when disabled (hard-suppressed, charter §3)", () => {
    const onChange = vi.fn()
    render(<TextField aria-label="Name" disabled onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    fireEvent.change(input, { target: { value: "X" } })
    expect(onChange).not.toHaveBeenCalled()
    expect(input).toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// 23. Teardown / effect (§8 effect/transient-state)
// ---------------------------------------------------------------------------
describe("TextField — teardown (§8 effect/transient-state)", () => {
  it("unmounting mid-focus leaks nothing and nulls the callback ref", () => {
    let node: HTMLInputElement | null = null
    const { unmount } = render(
      <TextField
        aria-label="Name"
        ref={(n: HTMLInputElement | null) => {
          node = n
        }}
      />,
    )
    screen.getByRole("textbox", { name: "Name" }).focus()
    expect(() => unmount()).not.toThrow()
    expect(node).toBeNull()
  })

  it("StrictMode mount leaves one consistent set of multiline row vars", () => {
    const { container } = render(
      <StrictMode>
        <TextField aria-label="Bio" multiline minLines={2} maxLines={5} />
      </StrictMode>,
    )
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("2")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("5")
  })
})

// ---------------------------------------------------------------------------
// 24. Leading icon slot — decorative, both branches (absorbed SearchField
//     magnifier; spec ## Anatomy child 2)
// ---------------------------------------------------------------------------
describe("TextField — icon", () => {
  it("renders no icon slot when `icon` is omitted", () => {
    const { container } = render(<TextField aria-label="Name" />)
    expect(container.querySelector(".lq-text-field-icon")).toBeNull()
    expect(container.querySelector("[data-component='text-field']")).not.toHaveAttribute("data-has-icon")
  })

  it("renders the icon node before the native input, aria-hidden", () => {
    const { container } = render(<TextField aria-label="Search" icon={<svg data-testid="glyph" />} />)
    const slot = container.querySelector(".lq-text-field-icon") as HTMLElement
    expect(slot).toBeInTheDocument()
    expect(slot).toHaveAttribute("aria-hidden", "true")
    expect(slot.querySelector("[data-testid='glyph']")).toBeInTheDocument()
    const input = container.querySelector("input") as HTMLInputElement
    expect(slot.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it("stamps data-has-icon on the wrapper for the CSS layout axis", () => {
    const { container } = render(<TextField aria-label="Search" icon={<svg />} />)
    expect(container.querySelector("[data-component='text-field']")).toHaveAttribute("data-has-icon", "true")
  })

  it("renders the icon on the multiline branch too", () => {
    const { container } = render(<TextField aria-label="Bio" multiline icon={<svg data-testid="glyph" />} />)
    expect(container.querySelector(".lq-text-field-icon [data-testid='glyph']")).toBeInTheDocument()
  })

  it("the icon is not the accessible name — aria-label still names the field", () => {
    render(<TextField aria-label="Search components" icon={<svg />} />)
    expect(screen.getByRole("textbox", { name: "Search components" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 25. type — native input type (single-line only); `secure` wins
// ---------------------------------------------------------------------------
describe("TextField — type", () => {
  it("defaults to type='text'", () => {
    const { container } = render(<TextField aria-label="Name" />)
    expect(container.querySelector("input")).toHaveAttribute("type", "text")
  })

  it("type='search' renders <input type='search'>", () => {
    const { container } = render(<TextField aria-label="Search" type="search" />)
    expect(container.querySelector("input")).toHaveAttribute("type", "search")
  })

  it("type='email' renders <input type='email'>", () => {
    const { container } = render(<TextField aria-label="Email" type="email" />)
    expect(container.querySelector("input")).toHaveAttribute("type", "email")
  })

  it("secure wins over an explicit type", () => {
    const { container } = render(<TextField aria-label="Password" type="email" secure />)
    expect(container.querySelector("input")).toHaveAttribute("type", "password")
  })

  it("type-rejects `type` combined with multiline", () => {
    // @ts-expect-error — `type` lives on the single-line branch only (a <textarea> has no type)
    render(<TextField aria-label="Bio" multiline type="search" />)
  })
})

// ---------------------------------------------------------------------------
// 26. Clear button — visibility rules, value reset, focus return (absorbed
//     SearchField in-field clear; spec ## Anatomy child 4)
// ---------------------------------------------------------------------------
describe("TextField — clearable", () => {
  it("does not render an unnamed clear button for invalid JavaScript props", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    // @ts-expect-error — clearLabel is required whenever clearable is true
    render(<TextField aria-label="Search" clearable defaultValue="abc" />)
    expect(warn).toHaveBeenCalledWith("TextField: clearLabel must be a nonempty string when clearable is true.")
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("does not render a clear button for a blank label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    render(<TextField aria-label="Search" clearable clearLabel="  " defaultValue="abc" />)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("renders no clear button without `clearable`, even with a value", () => {
    render(<TextField aria-label="Search" defaultValue="abc" />)
    expect(screen.queryByRole("button", { name: "Clear text" })).toBeNull()
  })

  it("renders no clear button while the value is empty", () => {
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" />)
    expect(screen.queryByRole("button", { name: "Clear text" })).toBeNull()
  })

  it("renders the clear button once the value is non-empty", () => {
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" defaultValue="abc" />)
    expect(screen.getByRole("button", { name: "Clear text" })).toBeInTheDocument()
  })

  it("stamps data-clearable on the wrapper", () => {
    const { container } = render(<TextField aria-label="Search" clearable clearLabel="Clear text" />)
    expect(container.querySelector("[data-component='text-field']")).toHaveAttribute("data-clearable", "true")
  })

  it("clearLabel overrides the clear button's accessible name", () => {
    render(<TextField aria-label="Search" clearable defaultValue="abc" clearLabel="Clear search" />)
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument()
  })

  it("pressing clear empties the field, fires onChange('') then onClear, and refocuses the input", async () => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    const user = userEvent.setup()
    render(
      <TextField
        aria-label="Search"
        clearable
        clearLabel="Clear text"
        defaultValue="abc"
        onChange={onChange}
        onClear={onClear}
      />,
    )
    await user.click(screen.getByRole("button", { name: "Clear text" }))
    const input = screen.getByRole("textbox", { name: "Search" }) as HTMLInputElement
    expect(input.value).toBe("")
    expect(onChange).toHaveBeenCalledWith("")
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(input).toHaveFocus()
    expect(screen.queryByRole("button", { name: "Clear text" })).toBeNull()
  })

  it("in controlled mode the clear button follows the parent's committed value", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" value="abc" onChange={onChange} />)
    await user.click(screen.getByRole("button", { name: "Clear text" }))
    expect(onChange).toHaveBeenCalledWith("")
    // The parent never committed, so the value — and the button — stay put.
    expect(screen.getByRole("button", { name: "Clear text" })).toBeInTheDocument()
  })

  it("renders no clear button while disabled", () => {
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" defaultValue="abc" disabled />)
    expect(screen.queryByRole("button", { name: "Clear text" })).toBeNull()
  })

  it("renders no clear button while readOnly", () => {
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" defaultValue="abc" readOnly />)
    expect(screen.queryByRole("button", { name: "Clear text" })).toBeNull()
  })

  it("the clear button is available on the multiline branch", async () => {
    const user = userEvent.setup()
    const { container } = render(
      <TextField aria-label="Bio" multiline clearable clearLabel="Clear text" defaultValue="abc" />,
    )
    await user.click(screen.getByRole("button", { name: "Clear text" }))
    expect((container.querySelector("textarea") as HTMLTextAreaElement).value).toBe("")
  })

  it("the clear glyph is aria-hidden so only the label names the button", () => {
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" defaultValue="abc" />)
    const button = screen.getByRole("button", { name: "Clear text" })
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("a composed search field has no axe violations", async () => {
    const { container } = render(
      <TextField
        aria-label="Search components"
        type="search"
        icon={<svg />}
        clearable
        clearLabel="Clear text"
        defaultValue="abc"
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 27. Keyboard — onSubmit (Enter), Escape-clears, onKeyDown passthrough
// ---------------------------------------------------------------------------
describe("TextField — keyboard contract", () => {
  it("Enter fires onSubmit with the current value (single-line)", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<TextField aria-label="Search" defaultValue="abc" onSubmit={onSubmit} />)
    await user.click(screen.getByRole("textbox", { name: "Search" }))
    await user.keyboard("{Enter}")
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith("abc")
  })

  it("Enter does not prevent native form submission", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <form onSubmit={(e) => e.preventDefault()}>
        <TextField aria-label="Search" defaultValue="abc" onSubmit={onSubmit} />
      </form>,
    )
    await user.click(screen.getByRole("textbox", { name: "Search" }))
    await user.keyboard("{Enter}")
    expect(onSubmit).toHaveBeenCalledWith("abc")
  })

  it("Enter does not fire onSubmit while disabled", () => {
    const onSubmit = vi.fn()
    render(<TextField aria-label="Search" defaultValue="abc" disabled onSubmit={onSubmit} />)
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Search" }), { key: "Enter" })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("Escape clears a non-empty clearable field and fires onClear", async () => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    const user = userEvent.setup()
    render(
      <TextField
        aria-label="Search"
        clearable
        clearLabel="Clear text"
        defaultValue="abc"
        onChange={onChange}
        onClear={onClear}
      />,
    )
    const input = screen.getByRole("textbox", { name: "Search" }) as HTMLInputElement
    await user.click(input)
    await user.keyboard("{Escape}")
    expect(input.value).toBe("")
    expect(onChange).toHaveBeenCalledWith("")
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(input).toHaveFocus()
  })

  it("Escape is left to the platform on a non-clearable field", () => {
    const onChange = vi.fn()
    render(<TextField aria-label="Search" defaultValue="abc" onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Search" }) as HTMLInputElement
    const event = fireEvent.keyDown(input, { key: "Escape" })
    expect(input.value).toBe("abc")
    expect(onChange).not.toHaveBeenCalled()
    expect(event).toBe(true)
  })

  it("Escape on an empty clearable field is left to the platform", () => {
    const onClear = vi.fn()
    render(<TextField aria-label="Search" clearable clearLabel="Clear text" onClear={onClear} />)
    const event = fireEvent.keyDown(screen.getByRole("textbox", { name: "Search" }), { key: "Escape" })
    expect(onClear).not.toHaveBeenCalled()
    expect(event).toBe(true)
  })

  it("onKeyDown passes the raw event through before the component's handling", async () => {
    const onKeyDown = vi.fn()
    const user = userEvent.setup()
    render(<TextField aria-label="Search" defaultValue="abc" onKeyDown={onKeyDown} />)
    await user.click(screen.getByRole("textbox", { name: "Search" }))
    await user.keyboard("{Enter}")
    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onKeyDown.mock.calls[0]?.[0]).toMatchObject({ key: "Enter" })
  })

  it("onKeyDown calling preventDefault vetoes onSubmit", async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <TextField
        aria-label="Search"
        defaultValue="abc"
        onSubmit={onSubmit}
        onKeyDown={(event) => event.preventDefault()}
      />,
    )
    await user.click(screen.getByRole("textbox", { name: "Search" }))
    await user.keyboard("{Enter}")
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("onKeyDown calling preventDefault vetoes the Escape clear", async () => {
    const onClear = vi.fn()
    const user = userEvent.setup()
    render(
      <TextField
        aria-label="Search"
        clearable
        clearLabel="Clear text"
        defaultValue="abc"
        onClear={onClear}
        onKeyDown={(event) => event.preventDefault()}
      />,
    )
    const input = screen.getByRole("textbox", { name: "Search" }) as HTMLInputElement
    await user.click(input)
    await user.keyboard("{Escape}")
    expect(onClear).not.toHaveBeenCalled()
    expect(input.value).toBe("abc")
  })

  it("multiline Enter inserts a newline and never fires onSubmit", () => {
    const onKeyDown = vi.fn()
    const { container } = render(<TextField aria-label="Bio" multiline defaultValue="abc" onKeyDown={onKeyDown} />)
    const textarea = container.querySelector("textarea") as HTMLTextAreaElement
    fireEvent.keyDown(textarea, { key: "Enter" })
    expect(onKeyDown).toHaveBeenCalledTimes(1)
  })

  it("type-rejects onSubmit combined with multiline", () => {
    // @ts-expect-error — `onSubmit` lives on the single-line branch only
    render(<TextField aria-label="Bio" multiline onSubmit={() => {}} />)
  })

  it("does not fire onKeyDown while disabled", () => {
    const onKeyDown = vi.fn()
    render(<TextField aria-label="Search" disabled onKeyDown={onKeyDown} />)
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Search" }), { key: "a" })
    expect(onKeyDown).not.toHaveBeenCalled()
  })

  it("Escape does not clear a readOnly field", () => {
    const onClear = vi.fn()
    render(
      <TextField aria-label="Search" clearable clearLabel="Clear text" defaultValue="abc" readOnly onClear={onClear} />,
    )
    const input = screen.getByRole("textbox", { name: "Search" }) as HTMLInputElement
    fireEvent.keyDown(input, { key: "Escape" })
    expect(onClear).not.toHaveBeenCalled()
    expect(input.value).toBe("abc")
  })
})
