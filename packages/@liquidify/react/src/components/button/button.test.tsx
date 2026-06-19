/**
 * Failing-first unit suite for the Button component (LQ-416).
 *
 * Tests are derived from spec.md (LQ-412) and the WAI-ARIA Button pattern
 * in tmp/refs/button.md. Every test in this file is intentionally RED against
 * the scaffold stub (button.tsx throws "not yet implemented"). The
 * implementation in LQ-417 makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, 85% branch.
 *
 * Mutation probe (ADR-0002): flip `variant = "automatic"` to `"bordered"` in
 * the button.tsx default arg — the "default variant is automatic" test goes red.
 * Verified red, then reverted; probe trailer recorded on this commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - \@testing-library/user-event (keyboard activation tests)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 *
 * WAAPI note: jsdom does not implement HTMLElement.prototype.animate or
 * getAnimations. A minimal polyfill is installed in beforeEach so tests
 * referencing those APIs are syntactically real and will exercise the spy
 * once the implementation wires the WAAPI call. waapi_present.py must see
 * `.animate(` / `getAnimations(` / `Animation` in this file.
 */

/// <reference types="@testing-library/jest-dom" />
import { Backdrop, Material } from "@liquidify/glass"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Button } from "./button"

// ---------------------------------------------------------------------------
// WAAPI polyfill — jsdom does not implement animate / getAnimations.
// Both are installed on HTMLElement.prototype in beforeEach with
// configurable: true and removed symmetrically in afterEach so no test
// inherits prototype state from a previous test.
//
// Per-element animation tracking via WeakMap: previously the shim returned a
// fake Animation any time `animateSpy.mock.calls.length > 0`, which meant
// element A's .animate() call would make element B's .getAnimations() lie.
// The WeakMap keys animations to the element they were scheduled on, so a
// cross-element query never bleeds.
// ---------------------------------------------------------------------------
type AnimateSpy = ReturnType<typeof vi.fn> & ((keyframes: unknown, options?: unknown) => Animation)

let animateSpy: AnimateSpy
let animations: WeakMap<HTMLElement, Animation[]>

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
  animations = new WeakMap()
  // animateSpy mirrors the real spec: returns an Animation and records it
  // against `this` (the element .animate() was invoked on) so
  // getAnimations() can produce the per-element list.
  animateSpy = vi.fn(function (this: HTMLElement) {
    const a = { id: "", currentTime: 0, playState: "running", cancel: () => {} } as unknown as Animation
    const list = animations.get(this) ?? []
    list.push(a)
    animations.set(this, list)
    return a
  }) as AnimateSpy

  // Always install both polyfills as configurable properties so afterEach
  // can delete them cleanly regardless of jsdom version.
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    writable: true,
    value: animateSpy,
  })

  Object.defineProperty(HTMLElement.prototype, "getAnimations", {
    configurable: true,
    writable: true,
    value(this: HTMLElement) {
      return animations.get(this) ?? []
    },
  })
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  Reflect.deleteProperty(HTMLElement.prototype, "animate")
  Reflect.deleteProperty(HTMLElement.prototype, "getAnimations")
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// 1. DOM root is <button type="button"> and children is the accessible name
// ---------------------------------------------------------------------------
describe("Button — DOM root", () => {
  it("renders a <button type='button'> element", () => {
    render(<Button>Click me</Button>)
    const btn = screen.getByRole("button", { name: "Click me" })
    expect(btn.tagName).toBe("BUTTON")
    expect(btn).toHaveAttribute("type", "button")
  })

  it("uses children as the accessible name", () => {
    render(<Button>Save changes</Button>)
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Default variant is automatic (SwiftUI-literal default)
// ---------------------------------------------------------------------------
describe("Button — default variant", () => {
  it("default variant is automatic via data-variant attribute", () => {
    render(<Button>Action</Button>)
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", "automatic")
  })
})

// ---------------------------------------------------------------------------
// 3. Variant prop sets data-variant — one per SwiftUI buttonStyle
// ---------------------------------------------------------------------------
describe("Button — variant prop", () => {
  const variants = [
    "automatic",
    "plain",
    "bordered",
    "borderedProminent",
    "borderless",
    "glass",
    "glassProminent",
  ] as const

  for (const variant of variants) {
    it(`variant="${variant}" sets data-variant="${variant}"`, () => {
      render(<Button variant={variant}>Action</Button>)
      expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant)
    })
  }
})

// ---------------------------------------------------------------------------
// 3b. Role prop sets data-role — orthogonal to variant (SwiftUI Button(role:))
// ---------------------------------------------------------------------------
describe("Button — role prop", () => {
  const roles = ["destructive", "cancel"] as const

  for (const role of roles) {
    it(`role="${role}" sets data-role="${role}"`, () => {
      render(<Button role={role}>Action</Button>)
      expect(screen.getByRole("button")).toHaveAttribute("data-role", role)
    })
  }

  it("omits data-role when no role is given (neutral button)", () => {
    render(<Button>Action</Button>)
    expect(screen.getByRole("button")).not.toHaveAttribute("data-role")
  })

  it("role is rendered as data-role, never the DOM role attribute", () => {
    // `role` here is Button's SwiftUI action-role prop (rendered as data-role),
    // NOT the DOM ARIA role — which is exactly what this test asserts. Biome
    // cannot tell a custom component's `role` prop from the aria role attribute.
    // biome-ignore lint/a11y/useValidAriaRole: custom-component prop, not an ARIA role
    render(<Button role="destructive">Action</Button>)
    // getByRole("button") still resolves → the implicit button role is intact.
    expect(screen.getByRole("button")).not.toHaveAttribute("role")
  })
})

// ---------------------------------------------------------------------------
// 4. Size prop sets data-size; default is regular (ADR-0018)
// ---------------------------------------------------------------------------
describe("Button — size prop", () => {
  it("default size is regular via data-size attribute", () => {
    render(<Button>Action</Button>)
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "regular")
  })

  const sizes = ["small", "regular", "large"] as const
  for (const size of sizes) {
    it(`size="${size}" sets data-size="${size}"`, () => {
      render(<Button size={size}>Action</Button>)
      expect(screen.getByRole("button")).toHaveAttribute("data-size", size)
    })
  }
})

// ---------------------------------------------------------------------------
// 5. disabled prop — native disabled, NOT aria-disabled
// ---------------------------------------------------------------------------
describe("Button — disabled state (native disabled, not aria-disabled)", () => {
  it("disabled prop sets the native disabled attribute", () => {
    render(<Button disabled>Delete</Button>)
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled()
  })

  it("disabled prop does NOT set aria-disabled", () => {
    render(<Button disabled>Delete</Button>)
    const btn = screen.getByRole("button", { name: "Delete" })
    expect(btn).not.toHaveAttribute("aria-disabled")
  })
})

// ---------------------------------------------------------------------------
// 6. loading prop — aria-busy, onClick suppression, spinner
// ---------------------------------------------------------------------------
describe("Button — loading state", () => {
  it("loading prop sets aria-busy='true'", () => {
    render(<Button loading>Save</Button>)
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true")
  })

  it("loading prop renders a spinner element with data-spinner or role='status'", () => {
    const { container } = render(<Button loading>Save</Button>)
    // The spinner must be present in the DOM — either via [data-spinner] or role="status".
    // Scoped to the render container to avoid cross-test bleed.
    const spinner = container.querySelector("[data-spinner]") ?? screen.queryByRole("status")
    expect(spinner).toBeInTheDocument()
  })

  it("loading prop suppresses onClick", () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(onClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 7. onClick fires on pointer click, Space, and Enter in default state
// ---------------------------------------------------------------------------
describe("Button — interaction in default state", () => {
  it("calls onClick on pointer click", () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click</Button>)
    fireEvent.click(screen.getByRole("button"))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("calls onClick on Space activation", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    // .focus() returns void — no await needed; the no-op `await` masked the
    // signature for readers.
    screen.getByRole("button", { name: "Go" }).focus()
    await user.keyboard(" ")
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("calls onClick on Enter activation", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    screen.getByRole("button", { name: "Go" }).focus()
    await user.keyboard("{Enter}")
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// 8. focused state — keyboard focus ring (spec § States)
// ---------------------------------------------------------------------------
describe("Button — focused state (keyboard focus ring)", () => {
  it("button is focusable and receives keyboard focus", () => {
    render(<Button>Action</Button>)
    const btn = screen.getByRole("button")
    btn.focus()
    expect(btn).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 9. onClick suppressed when disabled
// ---------------------------------------------------------------------------
describe("Button — onClick suppressed when disabled", () => {
  it("does not call onClick when disabled", () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Delete
      </Button>,
    )
    // A disabled <button> does not fire click events from fireEvent.click
    fireEvent.click(screen.getByRole("button", { name: "Delete" }))
    expect(onClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 9. onClick suppressed when loading
// ---------------------------------------------------------------------------
describe("Button — onClick suppressed when loading", () => {
  it("does not call onClick when loading", () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(onClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 10. className composition — no literal "undefined" suffix when glassProps
//     emits no className. Guards the post-review concat fix (PR #101).
// ---------------------------------------------------------------------------
describe("Button — className composition", () => {
  it("does not append the literal 'undefined' when no className prop is set", () => {
    render(<Button>Plain</Button>)
    const btn = screen.getByRole("button", { name: "Plain" })
    // The class list must include `lq-button` and contain no `undefined`
    // token. A template-literal concat (`\`lq-button ${glassProps.className}\``)
    // would produce `lq-button undefined` when the glass props omit className.
    expect(btn.className).toContain("lq-button")
    expect(btn.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer-supplied className onto the rendered <button>", () => {
    // Contract: a className passed by the consumer reaches the DOM root so
    // app-level overrides (extra spacing, theming hooks, test selectors) work.
    // useGlass merges `className` into glassProps.className; this test locks
    // that contract against future refactors of either side.
    render(<Button className="custom-x">Labeled</Button>)
    const btn = screen.getByRole("button", { name: "Labeled" })
    const classes = btn.className.split(/\s+/)
    expect(classes).toContain("lq-button")
    expect(classes).toContain("custom-x")
  })
})

// ---------------------------------------------------------------------------
// 10b. Glass surface contract (ADR-0007) — every surface stamps
//      data-glass-material / data-glass-perf so the platform blur + perf
//      filter resolve. Button calls useGlass() directly, so the attrs must
//      flow from useGlass, not GlassPrimitive.
// ---------------------------------------------------------------------------
describe("Button — glass surface contract (ADR-0007)", () => {
  it("stamps data-glass-material and data-glass-perf on the rendered button", () => {
    render(<Button>Continue</Button>)
    const btn = screen.getByRole("button", { name: "Continue" })
    expect(btn).toHaveAttribute("data-glass-material", "regular")
    expect(btn).toHaveAttribute("data-glass-perf", "low")
  })

  // A Button bypasses GlassPrimitive, but it must still inherit the Backdrop
  // subtree perf budget (ADR-0006 / LQ-425) the same way a GlassPrimitive does
  // — otherwise primitive and Button siblings under one root stamp different
  // perf. The override chain is prop > backdrop-derived > "low".
  it("inherits the Backdrop-derived perf budget without an explicit prop", () => {
    render(
      <Backdrop type="high">
        <Button>Continue</Button>
      </Backdrop>,
    )
    const btn = screen.getByRole("button", { name: "Continue" })
    expect(btn).toHaveAttribute("data-glass-perf", "high")
  })

  // The <Material default> provider scopes the material for its subtree; a
  // Button with no explicit material inherits it (prop ?? context ?? regular).
  it("inherits the Material provider default", () => {
    render(
      <Material default="frosted">
        <Button>Continue</Button>
      </Material>,
    )
    const btn = screen.getByRole("button", { name: "Continue" })
    expect(btn).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// asChild / Slot composition (D4) — merge the glass surface onto the consumer's
// own element instead of rendering a <button>.
// ---------------------------------------------------------------------------
describe("Button asChild (D4)", () => {
  it("renders the consumer element instead of a button", () => {
    render(
      <Button asChild>
        <a href="/next">Continue</a>
      </Button>,
    )
    const link = screen.getByRole("link", { name: "Continue" })
    expect(link.tagName).toBe("A")
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("merges the glass surface props onto the consumer element", () => {
    render(
      <Button asChild>
        <a href="/next">Continue</a>
      </Button>,
    )
    const link = screen.getByRole("link", { name: "Continue" })
    expect(link).toHaveAttribute("data-glass-material", "regular")
    expect(link.className).toContain("lq-glass")
    expect(link.className).toContain("lq-button")
  })

  it("preserves the consumer's own className alongside the merged classes", () => {
    render(
      <Button asChild className="cta">
        <a href="/next" className="brand">
          Continue
        </a>
      </Button>,
    )
    const link = screen.getByRole("link", { name: "Continue" })
    expect(link.className).toContain("brand")
    expect(link.className).toContain("lq-button")
  })

  it("forwards a ref to the merged consumer element", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Button asChild ref={ref}>
        <a href="/next">Continue</a>
      </Button>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    expect(ref.current?.getAttribute("href")).toBe("/next")
  })
})

// ---------------------------------------------------------------------------
// 11. WAAPI — motion tokens wired; assert animate call after interaction
// ---------------------------------------------------------------------------
describe("Button — WAAPI motion (--lq-duration-fast / --lq-duration-snappy)", () => {
  it("schedules an Animation after a hover interaction via Element.prototype.animate", () => {
    render(<Button>Hover me</Button>)
    const btn = screen.getByRole("button")

    // Trigger the hover/mouseenter to cause the implementation to call
    // element.animate() with the motion tokens.
    fireEvent.mouseEnter(btn)

    // Either: the implementation called .animate() directly (spy captures it),
    // or it triggered it via a transition-end that getAnimations() reflects.
    // We accept either form so jsdom limitations do not produce false negatives.
    const animateCalled = animateSpy.mock.calls.length > 0
    const animationsPresent = btn.getAnimations().length > 0

    // At least one WAAPI mechanism must be active after the hover.
    expect(animateCalled || animationsPresent).toBe(true)
  })

  it("does NOT schedule the hover pulse while loading (HIG: busy state suppresses affordance)", () => {
    render(<Button loading>Saving</Button>)
    const btn = screen.getByRole("button")
    fireEvent.mouseEnter(btn)
    expect(animateSpy).not.toHaveBeenCalled()
  })

  it("does NOT schedule the hover pulse while disabled (HIG: disabled = no interactive feedback)", () => {
    render(<Button disabled>Off</Button>)
    const btn = screen.getByRole("button")
    fireEvent.mouseEnter(btn)
    expect(animateSpy).not.toHaveBeenCalled()
  })

  it("does NOT schedule the hover pulse when prefers-reduced-motion: reduce", () => {
    // jsdom does not parse media queries; stub matchMedia so the reduce
    // branch in handleMouseEnter is exercised. Restored by vi.restoreAllMocks
    // in afterEach, so no test bleed.
    const mm = vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query === "(prefers-reduced-motion: reduce)",
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    )
    render(<Button>Hover</Button>)
    const btn = screen.getByRole("button")
    fireEvent.mouseEnter(btn)
    expect(animateSpy).not.toHaveBeenCalled()
    mm.mockRestore()
  })
})
