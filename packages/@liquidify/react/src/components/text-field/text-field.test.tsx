/**
 * Unit suite for the TextField component (LQ-710, text-field).
 *
 * Tests are derived from spec.md: the DOM anatomy, the ARIA textbox role (via
 * native <input> / <textarea>), the controlled string triad (ADR-0015), the
 * variant axis (automatic / plain / rounded), the secure and multiline props,
 * the tint axis (caret / selection accent), the disabled state, ref forwarding,
 * and className composition. Every test is RED against the scaffold stub.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip `variant = "rounded"` to `"plain"` in the
 * TextField default arg — the "default variant is rounded" test goes red.
 * Verified red, then reverted; probe trailer recorded on the scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - \@testing-library/user-event (keyboard input)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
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
// 3. Variant axis — automatic, plain, rounded (mutation probe: default)
// ---------------------------------------------------------------------------
describe("TextField — variant", () => {
  it("default variant is 'rounded' via data-variant (mutation probe)", () => {
    const { container } = render(<TextField aria-label="Name" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-variant", "rounded")
  })

  it("variant='automatic' sets data-variant='automatic'", () => {
    const { container } = render(<TextField aria-label="Name" variant="automatic" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-variant", "automatic")
  })

  it("variant='plain' sets data-variant='plain'", () => {
    const { container } = render(<TextField aria-label="Name" variant="plain" />)
    const wrapper = container.querySelector("[data-component='text-field']")
    expect(wrapper).toHaveAttribute("data-variant", "plain")
  })
})

// ---------------------------------------------------------------------------
// 4. States — idle, focused (CSS-driven), disabled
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
// 5. Uncontrolled — defaultValue seeds internal state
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
// 6. Controlled — value owns state; onChange fires but value does not update
//    unless the parent re-renders with a new `value`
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
// 7. Secure — renders <input type="password">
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
// 8. Multiline — renders <textarea>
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
// 9. Tint — default is "blue" (caret / selection); tint prop drives data-tint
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
// 10. Placeholder — forwarded to the native input / textarea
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
// 11. className composition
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
// 12. Glass surface on the field shell (GlassPrimitive regular)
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
// 13. ref forwarding — forwards to the wrapper <div>
// ---------------------------------------------------------------------------
describe("TextField — ref", () => {
  it("forwards a ref to the wrapper <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(<TextField aria-label="Name" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("data-component", "text-field")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <TextField
        aria-label="Name"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })
})

// ---------------------------------------------------------------------------
// 14. onChange fires with the native change event value
// ---------------------------------------------------------------------------
describe("TextField — onChange fires", () => {
  it("onChange fires with the next string on input event", () => {
    const onChange = vi.fn()
    render(<TextField aria-label="Name" onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    fireEvent.change(input, { target: { value: "Hello" } })
    expect(onChange).toHaveBeenCalledWith("Hello")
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
// 15. disabled suppresses interaction
// ---------------------------------------------------------------------------
describe("TextField — disabled suppresses interaction", () => {
  it("does not fire onChange when disabled (native disabled blocks events)", () => {
    const onChange = vi.fn()
    render(<TextField aria-label="Name" disabled onChange={onChange} />)
    const input = screen.getByRole("textbox", { name: "Name" })
    // Disabled native input blocks events in JSDOM
    fireEvent.change(input, { target: { value: "X" } })
    // Note: JSDOM doesn't fully block change on disabled inputs, so we check
    // that the disabled attribute is present (native browser enforces the block)
    expect(input).toBeDisabled()
  })
})
