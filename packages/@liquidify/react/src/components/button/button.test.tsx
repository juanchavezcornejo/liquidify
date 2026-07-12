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
 * Interaction motion is pure CSS now (hover scale + press clear-fade in
 * styles.css), so Button schedules no Element.animate() — there is no WAAPI
 * to assert, and `waapi_present` treats the component as motion-exempt.
 */

/// <reference types="@testing-library/jest-dom" />
import { Backdrop, Material } from "@liquidify/glass"
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, type MouseEvent as ReactMouseEvent } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Button, type ButtonProps } from "./button"

// ---------------------------------------------------------------------------
// Per-test setup: pin the platform (some rendering is platform-scoped) and
// clean up the DOM + any spies between tests.
// ---------------------------------------------------------------------------
beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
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
    "translucent",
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

  it("forwards a ref OBJECT to the native button element", () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Button ref={ref}>Go</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })
})

// ---------------------------------------------------------------------------
// disabled hard-suppression in asChild mode (P0.B4) — the native `disabled`
// attribute cannot exist on an <a>, so Button itself must suppress activation:
// no onClick, defaultPrevented (no navigation), and a non-interactive surface.
// ---------------------------------------------------------------------------
describe("Button — disabled + asChild hard-suppression (P0.B4)", () => {
  it("does NOT fire onClick and prevents navigation when disabled with an <a> child", () => {
    const onClick = vi.fn()
    render(
      <Button asChild disabled onClick={onClick}>
        <a href="/x">Go</a>
      </Button>,
    )
    const link = screen.getByText("Go").closest("a") as HTMLAnchorElement
    const clickEvent = createEvent.click(link)
    fireEvent(link, clickEvent)
    expect(onClick).not.toHaveBeenCalled()
    expect(clickEvent.defaultPrevented).toBe(true)
  })

  it("does NOT fire the child's own onClick when disabled", () => {
    const childClick = vi.fn()
    render(
      <Button asChild disabled>
        <a href="/x" onClick={childClick}>
          Go
        </a>
      </Button>,
    )
    fireEvent.click(screen.getByText("Go"))
    expect(childClick).not.toHaveBeenCalled()
  })

  it("renders the disabled asChild root non-interactive (aria-disabled, data-disabled, no invalid `disabled` attribute)", () => {
    render(
      <Button asChild disabled>
        <a href="/x">Go</a>
      </Button>,
    )
    const link = screen.getByText("Go").closest("a") as HTMLAnchorElement
    expect(link).toHaveAttribute("aria-disabled", "true")
    expect(link).toHaveAttribute("data-disabled")
    // `disabled` is invalid on a non-form element — it must NOT leak onto the <a>.
    expect(link).not.toHaveAttribute("disabled")
  })

  it("fires onClick normally in asChild mode when NOT disabled", () => {
    const onClick = vi.fn()
    render(
      <Button asChild onClick={onClick}>
        <a href="/x">Go</a>
      </Button>,
    )
    fireEvent.click(screen.getByRole("link", { name: "Go" }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// data-disabled styling hook (P0.B4) — `.lq-button:disabled` can never match
// an <a>, so Button stamps `data-disabled` on its root in EVERY mode and CSS
// carries a `.lq-button[data-disabled]` fallback.
// ---------------------------------------------------------------------------
describe("Button — data-disabled styling hook (P0.B4)", () => {
  it("stamps data-disabled on the native button root when disabled", () => {
    render(<Button disabled>Go</Button>)
    const btn = screen.getByRole("button", { name: "Go" })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute("data-disabled")
  })

  it("does NOT stamp data-disabled when enabled", () => {
    render(<Button>Go</Button>)
    expect(screen.getByRole("button", { name: "Go" })).not.toHaveAttribute("data-disabled")
  })
})

// ---------------------------------------------------------------------------
// Polymorphic owner event typing (P0.B4) — with asChild the rendered element
// is not necessarily a <button>, so the owner onClick must not be hard-typed
// to MouseEvent<HTMLButtonElement>. (Type-level assertion — enforced by
// `pnpm typecheck`, a no-op at runtime.)
// ---------------------------------------------------------------------------
describe("Button — polymorphic onClick typing (P0.B4)", () => {
  it("owner onClick accepts a MouseEvent<HTMLElement> (not hard-typed to HTMLButtonElement)", () => {
    type OwnerEvent = Parameters<NonNullable<ButtonProps["onClick"]>>[0]
    // If OwnerEvent is MouseEvent<HTMLButtonElement>, MouseEvent<HTMLElement>
    // does not extend it and this assignment is a compile error.
    const accepts: ReactMouseEvent<HTMLElement> extends OwnerEvent ? true : false = true
    expect(accepts).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// glass click "pop" — the one-shot swell restart fires only on glass variants
// ---------------------------------------------------------------------------
describe("Button — glass click pop", () => {
  it("stamps data-pop on click for a glass variant (restarts the swell)", () => {
    const onClick = vi.fn()
    render(
      <Button variant="glass" onClick={onClick}>
        Pop
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Pop" })
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(btn).toHaveAttribute("data-pop")
  })

  it("does NOT stamp data-pop for a non-glass variant", () => {
    render(<Button variant="bordered">Plain</Button>)
    const btn = screen.getByRole("button", { name: "Plain" })
    fireEvent.click(btn)
    expect(btn).not.toHaveAttribute("data-pop")
  })
})

// ---------------------------------------------------------------------------
// Button — icon slots (leadingIcon, trailingIcon, icon-only mode, accessible name)
// ---------------------------------------------------------------------------
describe("Button — icon slots", () => {
  it("renders a leading icon before the label", () => {
    render(<Button leadingIcon={<svg data-testid="lead" />}>Save</Button>)
    const row = screen.getByRole("button", { name: "Save" }).querySelector(".lq-button-content")
    expect(row?.firstElementChild).toHaveAttribute("data-testid", "lead")
    expect(row?.textContent).toBe("Save")
  })

  it("renders a trailing icon after the label", () => {
    render(<Button trailingIcon={<svg data-testid="trail" />}>Next</Button>)
    const row = screen.getByRole("button", { name: "Next" }).querySelector(".lq-button-content")
    expect(row?.lastElementChild).toHaveAttribute("data-testid", "trail")
  })

  it("is icon-only (data-icon-only) when given an icon and no children", () => {
    render(<Button leadingIcon={<svg />} aria-label="Add" />)
    const btn = screen.getByRole("button", { name: "Add" })
    expect(btn).toHaveAttribute("data-icon-only", "true")
  })

  it("does not stamp data-icon-only when a label is present", () => {
    render(<Button leadingIcon={<svg />}>Has text</Button>)
    expect(screen.getByRole("button", { name: "Has text" })).not.toHaveAttribute("data-icon-only")
  })
})

// ---------------------------------------------------------------------------
// Accessibility — unit-tier axe assertion (LQ-70B / B11). The default labelled
// render must carry no blocking axe violations under the HIG-warn policy
// (ADR-0005 demotes color-contrast to a stderr warning).
// ---------------------------------------------------------------------------
describe("Button — accessibility (axe, unit)", () => {
  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Button>Continue</Button>)
    expect(await runAxeUnit(container)).toEqual([])
  })
})
