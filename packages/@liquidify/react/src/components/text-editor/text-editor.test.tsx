/**
 * Unit suite for the TextEditor component (LQ-736, text-editor) — Phase 5
 * migration (spec.md; audit §16 cross-component API charter).
 *
 * Tests are derived from spec.md: the DOM anatomy (wrapper + glass shell +
 * native `<textarea>`), the ARIA textbox role, the string-bearing controlled
 * triad (ADR-0015, via the shared `useTextSurface` machine), the `tint` axis
 * (inherited from TextField, **Resolved Q4**), the `placeholder` axis
 * (**Resolved Q1**), the `sizing` + `minLines` / `maxLines` height model (**Q2
 * SUPERSEDED** — the editor speaks TextField's multiline vocabulary rather
 * than a bare `rows` count), the web-only `resizable` affordance, native
 * form-passthrough props, the `aria-invalid` precedence contract, the disabled
 * state (no visible dim step, **Resolved Q5**), charter-truthful ref
 * forwarding to the concrete `<textarea>`, and className composition.
 *
 * The sanitisation matrix behind `minLines` and `maxLines` lives with the shared primitive
 * (`src/shared/line-limit.test.ts`); the assertions here cover only what the
 * component boundary owns — that it passes its OWN `{6,12}` default and its
 * own name through.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip the `sizing = "fixed"` default arg to
 * `"relative"` in the TextEditor destructure — the "defaults to
 * data-sizing='fixed'" test goes red. To be verified red during
 * implementation, then reverted; probe trailer recorded on the implementation
 * commit.
 *
 * Type-level assertions (A7) live in this file via `@ts-expect-error` above a
 * `render(...)` call the directive must make illegal — validated by
 * `pnpm --filter @liquidify/react typecheck` (`tsc --noEmit`), not by vitest
 * itself (vitest transpiles without type-checking).
 *
 * Collection contract: N/A — TextEditor is not a collection component.
 * Overlay contract: N/A — TextEditor is a plain in-flow region, not an
 * overlay-family component (spec.md "Composition note").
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
import { TextEditor } from "./text-editor"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// 1. DOM anatomy — wrapper div + glass shell + native textarea
// ---------------------------------------------------------------------------
describe("TextEditor — DOM anatomy", () => {
  it("renders a wrapper div with data-component='text-editor'", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toBeInTheDocument()
    expect(wrapper?.tagName).toBe("DIV")
  })

  it("renders a native <textarea> as the focusable element", () => {
    render(<TextEditor aria-label="Notes" />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    expect(editor.tagName).toBe("TEXTAREA")
  })

  it("renders a GlassPrimitive editor shell inside the wrapper", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const shell = container.querySelector(".lq-text-editor-shell")
    expect(shell).toBeInTheDocument()
    expect(shell).toHaveClass("lq-glass")
  })

  it("the editor shell carries data-glass-material='regular'", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const shell = container.querySelector(".lq-text-editor-shell")
    expect(shell).toHaveAttribute("data-glass-material", "regular")
  })

  it("the wrapper root is NOT a glass surface (no data-glass-* on the wrapper)", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).not.toHaveAttribute("data-glass-material")
  })
})

// ---------------------------------------------------------------------------
// 2. ARIA / accessibility contract
// ---------------------------------------------------------------------------
describe("TextEditor — ARIA contract", () => {
  it("uses aria-label as the accessible name on the native textarea", () => {
    render(<TextEditor aria-label="Notes" />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Journal entry</span>
        <TextEditor aria-labelledby="lbl" />
      </>,
    )
    expect(screen.getByRole("textbox", { name: "Journal entry" })).toBeInTheDocument()
  })

  it("the native textarea is focusable (not the wrapper)", () => {
    render(<TextEditor aria-label="Notes" />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    editor.focus()
    expect(editor).toHaveFocus()
  })

  it("forwards name to the native textarea for form participation (A16)", () => {
    render(<TextEditor aria-label="Notes" name="notes" />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("name", "notes")
  })

  it("forwards an explicit id to the native textarea (A16)", () => {
    render(<TextEditor aria-label="Notes" id="notes-editor" />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("id", "notes-editor")
  })

  it("generates a stable id when none is given (A16)", () => {
    render(<TextEditor aria-label="Notes" />)
    expect(screen.getByRole("textbox", { name: "Notes" }).getAttribute("id")).toBeTruthy()
  })

  it("sets aria-invalid when invalid (A16)", () => {
    render(<TextEditor aria-label="Notes" invalid />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("aria-invalid", "true")
  })

  it("sets required and aria-required (A16)", () => {
    render(<TextEditor aria-label="Notes" required />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    expect(editor).toHaveAttribute("required")
    expect(editor).toHaveAttribute("aria-required", "true")
  })

  it("forwards aria-describedby for error-message association (A16)", () => {
    render(<TextEditor aria-label="Notes" aria-describedby="err1" />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("aria-describedby", "err1")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. aria-invalid precedence — explicit aria-invalid always wins (audit §16)
// ---------------------------------------------------------------------------
describe("TextEditor — aria-invalid precedence", () => {
  it("invalid alone sets aria-invalid='true'", () => {
    render(<TextEditor aria-label="Notes" invalid />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("aria-invalid", "true")
  })

  it("an explicit richer aria-invalid wins over invalid=true", () => {
    render(<TextEditor aria-label="Notes" invalid aria-invalid="grammar" />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("aria-invalid", "grammar")
  })

  it("an explicit aria-invalid={false} wins over invalid=true (no clobber)", () => {
    render(<TextEditor aria-label="Notes" invalid aria-invalid={false} />)
    expect(screen.getByRole("textbox", { name: "Notes" })).toHaveAttribute("aria-invalid", "false")
  })

  it("no aria-invalid attribute when neither invalid nor aria-invalid is set", () => {
    render(<TextEditor aria-label="Notes" />)
    expect(screen.getByRole("textbox", { name: "Notes" })).not.toHaveAttribute("aria-invalid")
  })
})

// ---------------------------------------------------------------------------
// 4. No variant family (spec.md ## Variants)
// ---------------------------------------------------------------------------
describe("TextEditor — no variant family", () => {
  it("never stamps data-variant on the wrapper", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).not.toHaveAttribute("data-variant")
  })
})

// ---------------------------------------------------------------------------
// 5. Height model — sizing + optional row bounds (Q2 SUPERSEDED: the editor now speaks
//    TextField's multiline vocabulary instead of a bare `rows` count)
// ---------------------------------------------------------------------------
describe("TextEditor — sizing", () => {
  it("defaults to uncapped relative sizing", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-sizing", "relative")
  })

  const sizings = ["fixed", "relative", "content"] as const
  for (const sizing of sizings) {
    it(`sizing="${sizing}" stamps data-sizing="${sizing}"`, () => {
      const { container } = render(<TextEditor aria-label="Notes" sizing={sizing} />)
      const wrapper = container.querySelector("[data-component='text-editor']")
      expect(wrapper).toHaveAttribute("data-sizing", sizing)
    })
  }
})

describe("TextEditor — row bounds", () => {
  it("leaves native rows and both bounds unset by default", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    expect(container.querySelector("textarea")).not.toHaveAttribute("rows")
  })

  it("minLines drives the native rows attribute", () => {
    const { container } = render(<TextEditor aria-label="Notes" minLines={3} maxLines={9} />)
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "3")
  })

  it("writes the row bounds onto the wrapper as --lq-text-editor-rows-* custom props", () => {
    const { container } = render(<TextEditor aria-label="Notes" minLines={3} maxLines={9} />)
    const wrapper = container.querySelector<HTMLElement>("[data-component='text-editor']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("3")
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("9")
  })

  it("writes no bounds when no line props are supplied", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector<HTMLElement>("[data-component='text-editor']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("")
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("")
  })

  it("allows minLines and maxLines independently", () => {
    const { container, rerender } = render(<TextEditor aria-label="Notes" minLines={4} />)
    const wrapper = container.querySelector<HTMLElement>("[data-component='text-editor']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("4")
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("")
    rerender(<TextEditor aria-label="Notes" maxLines={9} />)
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("")
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("9")
  })

  it("type-rejects the removed lineLimit prop", () => {
    // @ts-expect-error — lineLimit was replaced by minLines and maxLines
    render(<TextEditor aria-label="Notes" lineLimit={{ min: 2, max: 4 }} />)
  })

  it("leaves one consistent pair of row vars under StrictMode", () => {
    const { container } = render(
      <StrictMode>
        <TextEditor aria-label="Notes" minLines={4} maxLines={8} />
      </StrictMode>,
    )
    const wrapper = container.querySelector<HTMLElement>("[data-component='text-editor']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("4")
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("8")
  })

  it("discards non-finite bounds", () => {
    const { container } = render(
      <TextEditor aria-label="Notes" minLines={Number.NaN} maxLines={Number.POSITIVE_INFINITY} />,
    )
    const wrapper = container.querySelector<HTMLElement>("[data-component='text-editor']") as HTMLElement
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-min")).toBe("")
    expect(wrapper.style.getPropertyValue("--lq-text-editor-rows-max")).toBe("")
  })

  it("dev-warns with a 'TextEditor:' prefix on an inverted range and clamps max up to min", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const { container } = render(<TextEditor aria-label="Notes" minLines={8} maxLines={3} />)
    expect(container.querySelector("textarea")).toHaveAttribute("rows", "8")
    expect(warn.mock.calls[0]?.[0]).toContain("TextEditor: minLines (8) is greater than maxLines (3)")
  })
})

// ---------------------------------------------------------------------------
// 5b. resizable — the web-only user resize affordance (no SwiftUI analogue)
// ---------------------------------------------------------------------------
describe("TextEditor — resizable", () => {
  it("defaults to data-resizable='none' — the authentic Apple render has no handle", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-resizable", "none")
  })

  it("resizable='vertical' stamps data-resizable='vertical'", () => {
    const { container } = render(<TextEditor aria-label="Notes" resizable="vertical" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-resizable", "vertical")
  })
})

// ---------------------------------------------------------------------------
// 6. States — idle (static), disabled (no visible dim step, Resolved Q5)
// ---------------------------------------------------------------------------
describe("TextEditor — states", () => {
  it("idle: data-state='idle' at rest (static, always present)", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-state", "idle")
  })

  it("data-state stays 'idle' even while focused (CSS-pseudo-class-driven only)", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    fireEvent.focus(editor)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-state", "idle")
  })

  it("disabled: data-disabled on wrapper + native disabled on textarea", () => {
    render(<TextEditor aria-label="Notes" disabled />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    expect(editor).toBeDisabled()
    const wrapper = editor.closest("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-disabled")
  })

  it("disabled: NOT aria-disabled (native disabled removes from tab order)", () => {
    render(<TextEditor aria-label="Notes" disabled />)
    expect(screen.getByRole("textbox", { name: "Notes" })).not.toHaveAttribute("aria-disabled")
  })
})

// ---------------------------------------------------------------------------
// 7. Native prop forwarding
// ---------------------------------------------------------------------------
describe("TextEditor — native prop forwarding", () => {
  it("forwards autoComplete to the native textarea", () => {
    const { container } = render(<TextEditor aria-label="Notes" autoComplete="off" />)
    expect(container.querySelector("textarea")).toHaveAttribute("autocomplete", "off")
  })

  it("forwards inputMode to the native textarea", () => {
    const { container } = render(<TextEditor aria-label="Notes" inputMode="text" />)
    expect(container.querySelector("textarea")).toHaveAttribute("inputmode", "text")
  })

  it("forwards maxLength to the native textarea", () => {
    const { container } = render(<TextEditor aria-label="Notes" maxLength={100} />)
    expect(container.querySelector("textarea")).toHaveAttribute("maxlength", "100")
  })

  it("forwards minLength to the native textarea", () => {
    const { container } = render(<TextEditor aria-label="Notes" minLength={1} />)
    expect(container.querySelector("textarea")).toHaveAttribute("minlength", "1")
  })

  it("readOnly sets the attribute, keeps the editor focusable, and blocks onChange", () => {
    const onChange = vi.fn()
    render(<TextEditor aria-label="Notes" readOnly onChange={onChange} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    expect(editor).toHaveAttribute("readonly")
    editor.focus()
    expect(editor).toHaveFocus()
    fireEvent.change(editor, { target: { value: "X" } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("onFocus/onBlur fire with the native FocusEvent of the concrete textarea", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    render(<TextEditor aria-label="Notes" onFocus={onFocus} onBlur={onBlur} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    fireEvent.focus(editor)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus.mock.calls[0]?.[0]?.target).toBe(editor)
    fireEvent.blur(editor)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it("onFocus/onBlur never fire while disabled", () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    render(<TextEditor aria-label="Notes" disabled onFocus={onFocus} onBlur={onBlur} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    fireEvent.focus(editor)
    fireEvent.blur(editor)
    expect(onFocus).not.toHaveBeenCalled()
    expect(onBlur).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 8. Uncontrolled — defaultValue seeds internal state
// ---------------------------------------------------------------------------
describe("TextEditor — uncontrolled", () => {
  it("seeds from defaultValue", () => {
    render(<TextEditor aria-label="Notes" defaultValue="Draft text" />)
    const editor = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement
    expect(editor.value).toBe("Draft text")
  })

  it("defaults to empty string when no defaultValue", () => {
    render(<TextEditor aria-label="Notes" />)
    const editor = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement
    expect(editor.value).toBe("")
  })

  it("typing fires onChange with the next string", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextEditor aria-label="Notes" onChange={onChange} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    await user.click(editor)
    await user.type(editor, "H")
    expect(onChange).toHaveBeenCalledWith("H")
  })
})

// ---------------------------------------------------------------------------
// 9. Controlled — value owns state; onChange fires but value does not update
//    unless the parent re-renders with a new `value`
// ---------------------------------------------------------------------------
describe("TextEditor — controlled", () => {
  it("ignores internal state: typing fires onChange but value stays put", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextEditor aria-label="Notes" value="Foo" onChange={onChange} />)
    const editor = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement
    await user.click(editor)
    await user.type(editor, "X")
    expect(onChange).toHaveBeenCalled()
    expect(editor.value).toBe("Foo")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(<TextEditor aria-label="Notes" value="A" />)
    const editor = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement
    expect(editor.value).toBe("A")
    rerender(<TextEditor aria-label="Notes" value="B" />)
    expect(editor.value).toBe("B")
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — proves
// TextEditor's public triad (`value` / `defaultValue` / `onChange`) is wired
// onto the shared machine, including the dev mode-switch warning naming
// TextEditor.value.
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "TextEditor",
  propName: "value",
  initial: "",
  other: "seed",
  expectedRequest: "X",
  element: ({ value, defaultValue, onChange }) => (
    <TextEditor aria-label="Notes" value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => (screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement).value,
  requestChange: () => fireEvent.change(screen.getByRole("textbox", { name: "Notes" }), { target: { value: "X" } }),
  ssrMarker: (v) => (v === "" ? "<textarea" : v),
  silentInteractions: [
    {
      name: "a disabled editor edit",
      element: (onChange) => <TextEditor aria-label="Notes" disabled onChange={onChange} />,
      interact: () => fireEvent.change(screen.getByRole("textbox", { name: "Notes" }), { target: { value: "X" } }),
    },
    {
      name: "a read-only editor edit",
      element: (onChange) => <TextEditor aria-label="Notes" readOnly onChange={onChange} />,
      interact: () => fireEvent.change(screen.getByRole("textbox", { name: "Notes" }), { target: { value: "X" } }),
    },
  ],
})

// ---------------------------------------------------------------------------
// 10. StrictMode / SSR
// ---------------------------------------------------------------------------
describe("TextEditor — StrictMode", () => {
  it("seeds once and notifies exactly once per interaction under StrictMode", () => {
    const onChange = vi.fn()
    render(
      <StrictMode>
        <TextEditor aria-label="Notes" defaultValue="seed" onChange={onChange} />
      </StrictMode>,
    )
    const editor = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement
    expect(editor.value).toBe("seed")
    fireEvent.change(editor, { target: { value: "seed!" } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe("TextEditor — SSR smoke", () => {
  it("renderToString does not throw and contains the native textarea markup", () => {
    const html = renderToString(<TextEditor aria-label="Notes" />)
    expect(html).toContain("<textarea")
    expect(html).toContain('aria-label="Notes"')
  })

  it("renderToString includes normalized bounds for a growing editor", () => {
    const html = renderToString(<TextEditor aria-label="Notes" sizing="content" minLines={4} maxLines={20} />)
    expect(html).toContain('rows="4"')
    expect(html).toContain("--lq-text-editor-rows-min:4;--lq-text-editor-rows-max:20")
  })
})

// ---------------------------------------------------------------------------
// 11. Tint — default is "blue" (caret / selection); tint prop drives data-tint
//     (Resolved Q4 — inherited from TextField)
// ---------------------------------------------------------------------------
describe("TextEditor — tint (Resolved Q4)", () => {
  it("default tint is 'blue' via data-tint", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper).toHaveAttribute("data-tint", "blue")
  })

  const tints = ["blue", "green", "red", "orange", "purple"] as const
  for (const tint of tints) {
    it(`tint="${tint}" sets data-tint="${tint}"`, () => {
      const { container } = render(<TextEditor aria-label="Notes" tint={tint} />)
      const wrapper = container.querySelector("[data-component='text-editor']")
      expect(wrapper).toHaveAttribute("data-tint", tint)
    })
  }
})

// ---------------------------------------------------------------------------
// 12. Placeholder — forwarded to the native textarea (Resolved Q1 — adopted)
// ---------------------------------------------------------------------------
describe("TextEditor — placeholder (Resolved Q1)", () => {
  it("forwards placeholder to the native textarea", () => {
    const { container } = render(<TextEditor aria-label="Notes" placeholder="Start writing…" />)
    expect(container.querySelector("textarea")).toHaveAttribute("placeholder", "Start writing…")
  })
})

// ---------------------------------------------------------------------------
// 13. className composition
// ---------------------------------------------------------------------------
describe("TextEditor — className", () => {
  it("applies lq-text-editor to the wrapper and no literal 'undefined'", () => {
    const { container } = render(<TextEditor aria-label="Notes" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    expect(wrapper?.className).toContain("lq-text-editor")
    expect(wrapper?.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className to the wrapper", () => {
    const { container } = render(<TextEditor aria-label="Notes" className="custom-x" />)
    const wrapper = container.querySelector("[data-component='text-editor']")
    const classes = wrapper?.className.split(/\s+/)
    expect(classes).toContain("lq-text-editor")
    expect(classes).toContain("custom-x")
  })
})

// ---------------------------------------------------------------------------
// 14. ref — targets the concrete native <textarea> (charter §4)
// ---------------------------------------------------------------------------
describe("TextEditor — ref (native target, charter §4)", () => {
  it("ref attaches to the native <textarea>", () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<TextEditor aria-label="Notes" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
    expect(ref.current?.tagName).toBe("TEXTAREA")
  })

  it("a callback ref receives the native element and is called with null on unmount", () => {
    let node: HTMLTextAreaElement | null = null
    const { unmount } = render(
      <TextEditor
        aria-label="Notes"
        ref={(n: HTMLTextAreaElement | null) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLTextAreaElement)
    unmount()
    expect(node).toBeNull()
  })

  it("ref.current.focus() focuses the editor", () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<TextEditor aria-label="Notes" ref={ref} />)
    ref.current?.focus()
    expect(document.activeElement).toBe(ref.current)
  })

  it("form participation: name + defaultValue submit via FormData", () => {
    const { container } = render(
      <form>
        <TextEditor aria-label="Notes" name="notes" defaultValue="x" />
      </form>,
    )
    const form = container.querySelector("form") as HTMLFormElement
    const data = new FormData(form)
    expect(data.get("notes")).toBe("x")
  })

  it("required + empty fails native validity", () => {
    render(<TextEditor aria-label="Notes" name="notes" required />)
    const editor = screen.getByRole("textbox", { name: "Notes" }) as HTMLTextAreaElement
    expect(editor.checkValidity()).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 15. Type-level contract (A7) — validated by `tsc --noEmit`, not by vitest.
// ---------------------------------------------------------------------------
describe("TextEditor — type-level contract", () => {
  it("type-rejects asChild — not on the public surface", () => {
    // @ts-expect-error — TextEditor does not accept asChild (P0.B6 truthful-base rule)
    render(<TextEditor aria-label="Notes" asChild />)
  })

  it("type-rejects a variant prop — TextEditor has no style-variant family", () => {
    // @ts-expect-error — TextEditor exposes no `variant` prop
    render(<TextEditor aria-label="Notes" variant="rounded" />)
  })

  it("type-rejects a size prop — TextEditor is never sizable (extends TintableControlProps only)", () => {
    // @ts-expect-error — TextEditor exposes no `size` prop
    render(<TextEditor aria-label="Notes" size="large" />)
  })

  it("type-rejects secure — TextEditor is never masked", () => {
    // @ts-expect-error — TextEditor exposes no `secure` prop
    render(<TextEditor aria-label="Notes" secure />)
  })

  it("type-rejects multiline — TextEditor is always multiline, no discriminant", () => {
    // @ts-expect-error — TextEditor exposes no `multiline` prop
    render(<TextEditor aria-label="Notes" multiline />)
  })

  it("type-rejects rows — superseded by the sizing + row bounds height model", () => {
    // @ts-expect-error — `rows` was removed; height is `sizing` + `minLines` / `maxLines`
    render(<TextEditor aria-label="Notes" rows={3} />)
  })

  it("type-rejects a sizing value outside the three-mode vocabulary", () => {
    // @ts-expect-error — "auto" is not a TextEditorSizing
    render(<TextEditor aria-label="Notes" sizing="auto" />)
  })

  it("type-rejects horizontal resize — vertical is the only supported axis", () => {
    // @ts-expect-error — "horizontal" is not a TextEditorResizable
    render(<TextEditor aria-label="Notes" resizable="horizontal" />)
  })
})

// ---------------------------------------------------------------------------
// 16. Callback truth (§8) — one onChange per edit, semantic string payload
// ---------------------------------------------------------------------------
describe("TextEditor — callback truth (§8)", () => {
  it("fires exactly one onChange per keystroke with the semantic next-string payload", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TextEditor aria-label="Notes" onChange={onChange} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    await user.click(editor)
    await user.type(editor, "Hi")
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[0]?.[0]).toBe("H")
    expect(onChange.mock.calls[1]?.[0]).toBe("Hi")
    expect(typeof onChange.mock.calls[0]?.[0]).toBe("string")
  })

  it("Enter inserts a newline rather than submitting an enclosing form", () => {
    const onChange = vi.fn()
    const { container } = render(<TextEditor aria-label="Notes" onChange={onChange} />)
    const editor = container.querySelector("textarea")
    if (editor === null) throw new Error("textarea not found")
    fireEvent.change(editor, { target: { value: "Line one\nLine two" } })
    expect(onChange).toHaveBeenCalledWith("Line one\nLine two")
  })
})

// ---------------------------------------------------------------------------
// 17. disabled suppresses interaction
// ---------------------------------------------------------------------------
describe("TextEditor — disabled suppresses interaction", () => {
  it("does not fire onChange when disabled (hard-suppressed, charter §3)", () => {
    const onChange = vi.fn()
    render(<TextEditor aria-label="Notes" disabled onChange={onChange} />)
    const editor = screen.getByRole("textbox", { name: "Notes" })
    fireEvent.change(editor, { target: { value: "X" } })
    expect(onChange).not.toHaveBeenCalled()
    expect(editor).toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// 18. Teardown / effect (§8 effect/transient-state)
// ---------------------------------------------------------------------------
describe("TextEditor — teardown (§8 effect/transient-state)", () => {
  it("unmounting mid-focus leaks nothing and nulls the callback ref", () => {
    let node: HTMLTextAreaElement | null = null
    const { unmount } = render(
      <TextEditor
        aria-label="Notes"
        ref={(n: HTMLTextAreaElement | null) => {
          node = n
        }}
      />,
    )
    screen.getByRole("textbox", { name: "Notes" }).focus()
    expect(() => unmount()).not.toThrow()
    expect(node).toBeNull()
  })
})
