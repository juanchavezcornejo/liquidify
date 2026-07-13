/**
 * Unit suite for the TextField component (LQ-710, text-field) — Phase 3
 * migration (docs/api-conventions.md; audit §6.6 / §8 / §9).
 *
 * Tests are derived from spec.md: the DOM anatomy, the ARIA textbox role (via
 * native <input> / <textarea>), the controlled string triad (ADR-0015, via the
 * shared `useControllableState` machine), the variant axis (all four, incl.
 * `prominent`), the `distribution` axis (renamed from `display`), the
 * multiline `sizing` axis and `lineLimit` sanitisation, the secure and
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

  it("writes --lq-text-field-rows-min/max from sanitized lineLimit; toggling off removes them", () => {
    const { container, rerender } = render(<TextField aria-label="Bio" multiline lineLimit={{ min: 3, max: 6 }} />)
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("3")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("6")
    rerender(<TextField aria-label="Bio" />)
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("")
  })
})

// ---------------------------------------------------------------------------
// 7. lineLimit sanitization (audit §6.6 P2 CONFIRMED)
// ---------------------------------------------------------------------------
describe("TextField — lineLimit sanitization (audit §6.6 P2 CONFIRMED)", () => {
  const bounds = (container: HTMLElement) => {
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    return {
      min: wrapper.style.getPropertyValue("--lq-text-field-rows-min"),
      max: wrapper.style.getPropertyValue("--lq-text-field-rows-max"),
    }
  }

  it("clamps a negative min to 1", () => {
    const { container } = render(<TextField aria-label="Bio" multiline lineLimit={{ min: -3, max: 4 }} />)
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "1")
    expect(bounds(container).min).toBe("1")
  })

  it("clamps a zero min/max to 1", () => {
    const { container } = render(<TextField aria-label="Bio" multiline lineLimit={{ min: 0, max: 0 }} />)
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "1")
    expect(bounds(container).max).toBe("1")
  })

  it("dev-warns once and clamps max up to min when the range is inverted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    const { container } = render(<TextField aria-label="Bio" multiline lineLimit={{ min: 5, max: 2 }} />)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(bounds(container).max).toBe("5")
  })

  it("floors non-integer bounds", () => {
    const { container } = render(<TextField aria-label="Bio" multiline lineLimit={{ min: 2.7, max: 4.9 }} />)
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "2")
    expect(bounds(container).max).toBe("4")
  })

  it("falls back to the default 2/4 for non-finite bounds", () => {
    const { container } = render(
      <TextField aria-label="Bio" multiline lineLimit={{ min: Number.NaN, max: Number.POSITIVE_INFINITY }} />,
    )
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "2")
    expect(bounds(container).max).toBe("4")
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
        <TextField aria-label="Bio" multiline lineLimit={{ min: 3, max: 6 }} />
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

  it("multiline + lineLimit sets the initial rows count", () => {
    const { container } = render(<TextField aria-label="Bio" multiline lineLimit={{ min: 2, max: 4 }} />)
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

  it("type-rejects lineLimit without multiline", () => {
    // @ts-expect-error — `lineLimit` lives on the multiline branch only
    render(<TextField aria-label="Name" lineLimit={{ min: 2, max: 4 }} />)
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
        <TextField aria-label="Bio" multiline lineLimit={{ min: 2, max: 5 }} />
      </StrictMode>,
    )
    const wrapper = container.querySelector("[data-component='text-field']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-min")).toBe("2")
    expect(wrapper.style.getPropertyValue("--lq-text-field-rows-max")).toBe("5")
  })
})
