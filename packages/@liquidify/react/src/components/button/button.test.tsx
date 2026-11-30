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
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { renderSsrAndHydrate } from "../../test-utils/ssr-harness"
import { assertNoLeaks, renderStrictModeTeardown } from "../../test-utils/strictmode-teardown"
import { Button, type ButtonVariant } from "./button"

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
    render(<Button aria-label="Click me">Click me</Button>)
    const btn = screen.getByRole("button", { name: "Click me" })
    expect(btn.tagName).toBe("BUTTON")
    expect(btn).toHaveAttribute("type", "button")
  })

  it("uses children as the accessible name", () => {
    render(<Button aria-label="Save changes">Save changes</Button>)
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Default variant is automatic (SwiftUI-literal default)
// ---------------------------------------------------------------------------
describe("Button — default variant", () => {
  it("default variant is automatic via data-variant attribute", () => {
    render(<Button aria-label="Action">Action</Button>)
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
      render(
        <Button aria-label="Action" variant={variant}>
          Action
        </Button>,
      )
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
      render(
        <Button aria-label="Action" role={role}>
          Action
        </Button>,
      )
      expect(screen.getByRole("button")).toHaveAttribute("data-role", role)
    })
  }

  it("omits data-role when no role is given (neutral button)", () => {
    render(<Button aria-label="Action">Action</Button>)
    expect(screen.getByRole("button")).not.toHaveAttribute("data-role")
  })

  it("role is rendered as data-role, never the DOM role attribute", () => {
    // `role` here is Button's SwiftUI action-role prop (rendered as data-role),
    // NOT the DOM ARIA role — which is exactly what this test asserts. Biome
    // cannot tell a custom component's `role` prop from the aria role attribute.
    render(
      // biome-ignore lint/a11y/useValidAriaRole: custom-component prop, not an ARIA role
      <Button aria-label="Action" role="destructive">
        Action
      </Button>,
    )
    // getByRole("button") still resolves → the implicit button role is intact.
    expect(screen.getByRole("button")).not.toHaveAttribute("role")
  })
})

// ---------------------------------------------------------------------------
// 4. Size prop sets data-size; default is regular (ADR-0018)
// ---------------------------------------------------------------------------
describe("Button — size prop", () => {
  it("default size is regular via data-size attribute", () => {
    render(<Button aria-label="Action">Action</Button>)
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "regular")
  })

  const sizes = ["small", "regular", "large"] as const
  for (const size of sizes) {
    it(`size="${size}" sets data-size="${size}"`, () => {
      render(
        <Button aria-label="Action" size={size}>
          Action
        </Button>,
      )
      expect(screen.getByRole("button")).toHaveAttribute("data-size", size)
    })
  }
})

// ---------------------------------------------------------------------------
// 5. disabled prop — native disabled, NOT aria-disabled
// ---------------------------------------------------------------------------
describe("Button — disabled state (native disabled, not aria-disabled)", () => {
  it("disabled prop sets the native disabled attribute", () => {
    render(
      <Button aria-label="Delete" disabled>
        Delete
      </Button>,
    )
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled()
  })

  it("disabled prop does NOT set aria-disabled", () => {
    render(
      <Button aria-label="Delete" disabled>
        Delete
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Delete" })
    expect(btn).not.toHaveAttribute("aria-disabled")
  })
})

// ---------------------------------------------------------------------------
// 6. loading prop — aria-busy, onClick suppression, spinner
// ---------------------------------------------------------------------------
describe("Button — loading state", () => {
  it("loading prop sets aria-busy='true'", () => {
    render(
      <Button loadingLabel={"Loading"} aria-label="Save" loading>
        Save
      </Button>,
    )
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true")
  })

  it("loading prop renders a spinner element with data-spinner or role='status'", () => {
    const { container } = render(
      <Button loadingLabel={"Loading"} aria-label="Save" loading>
        Save
      </Button>,
    )
    // The spinner must be present in the DOM — either via [data-spinner] or role="status".
    // Scoped to the render container to avoid cross-test bleed.
    const spinner = container.querySelector("[data-spinner]") ?? screen.queryByRole("status")
    expect(spinner).toBeInTheDocument()
  })

  it("loading prop suppresses onClick", () => {
    const onClick = vi.fn()
    render(
      <Button loadingLabel={"Loading"} aria-label="Save" loading onClick={onClick}>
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
    render(
      <Button aria-label="Click" onClick={onClick}>
        Click
      </Button>,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("calls onClick on Space activation", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button aria-label="Go" onClick={onClick}>
        Go
      </Button>,
    )
    // .focus() returns void — no await needed; the no-op `await` masked the
    // signature for readers.
    screen.getByRole("button", { name: "Go" }).focus()
    await user.keyboard(" ")
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("calls onClick on Enter activation", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button aria-label="Go" onClick={onClick}>
        Go
      </Button>,
    )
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
    render(<Button aria-label="Action">Action</Button>)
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
      <Button aria-label="Delete" disabled onClick={onClick}>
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
      <Button loadingLabel={"Loading"} aria-label="Save" loading onClick={onClick}>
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
    render(<Button aria-label="Plain">Plain</Button>)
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
    render(
      <Button aria-label="Labeled" className="custom-x">
        Labeled
      </Button>,
    )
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
    render(<Button aria-label="Continue">Continue</Button>)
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
        <Button aria-label="Continue">Continue</Button>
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
        <Button aria-label="Continue">Continue</Button>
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
      <Button aria-label="Continue" asChild>
        <a href="/next">Continue</a>
      </Button>,
    )
    const link = screen.getByRole("link", { name: "Continue" })
    expect(link.tagName).toBe("A")
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("merges the glass surface props onto the consumer element", () => {
    render(
      <Button aria-label="Continue" asChild>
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
      <Button aria-label="Continue" asChild className="cta">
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
      <Button aria-label="Continue" asChild ref={ref}>
        <a href="/next">Continue</a>
      </Button>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    expect(ref.current?.getAttribute("href")).toBe("/next")
  })

  it("forwards a ref OBJECT to the native button element", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Button aria-label="Go" ref={ref}>
        Go
      </Button>,
    )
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
      <Button aria-label="Go" asChild disabled onClick={onClick}>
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
      <Button aria-label="Go" asChild disabled>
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
      <Button aria-label="Go" asChild disabled>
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
      <Button aria-label="Go" asChild onClick={onClick}>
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
    render(
      <Button aria-label="Go" disabled>
        Go
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Go" })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute("data-disabled")
  })

  it("does NOT stamp data-disabled when enabled", () => {
    render(<Button aria-label="Go">Go</Button>)
    expect(screen.getByRole("button", { name: "Go" })).not.toHaveAttribute("data-disabled")
  })
})

// ---------------------------------------------------------------------------
// Ref / event typing (charter §4, docs/api-conventions.md) — ButtonProps is a
// discriminated union on `asChild`: the native arm targets `Ref<HTMLButtonElement>`
// / `MouseEvent<HTMLButtonElement>`, the asChild arm follows the merged child's
// element instead. Superseded the old single-widened-type assertion this block
// replaces (P0.B4 pre-Phase-3 contract: onClick was MouseEvent<HTMLElement> in
// every mode) — that assertion is now FALSE for the native arm and is deleted
// rather than edited to fit, per the migration table.
// ---------------------------------------------------------------------------
describe("Button — ref/event typing (charter §4)", () => {
  it("native mode: ref.current is truthfully an HTMLButtonElement", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Button aria-label="Go" ref={ref}>
        Go
      </Button>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it("asChild mode: ref.current is truthfully the merged child's own element", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Button aria-label="Go" asChild ref={ref}>
        <a href="/x">Go</a>
      </Button>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
  })

  it("native mode: ref REJECTS a ref typed to an unrelated element (compile-time)", () => {
    const divRef = createRef<HTMLDivElement>()
    render(
      // @ts-expect-error — native-mode ref targets HTMLButtonElement, not HTMLDivElement
      <Button aria-label="Go" ref={divRef}>
        Go
      </Button>,
    )
  })

  it("native mode: onClick parameter is typed MouseEvent<HTMLButtonElement> (compile-time)", () => {
    render(
      <Button
        aria-label="Go"
        onClick={(event) => {
          // `.type` exists on HTMLButtonElement but not the wider HTMLElement —
          // this line only typechecks once `event.currentTarget` narrows.
          const buttonType: string = event.currentTarget.type
          void buttonType
        }}
      >
        Go
      </Button>,
    )
  })

  it("asChild mode: onClick parameter stays MouseEvent<HTMLElement> (compile-time)", () => {
    render(
      <Button
        aria-label="Go"
        asChild
        onClick={(event) => {
          // @ts-expect-error — the asChild arm's onClick stays MouseEvent<HTMLElement>;
          // `.type` is an HTMLButtonElement-only member, not available here.
          const buttonType: string = event.currentTarget.type
          void buttonType
        }}
      >
        <a href="/x">Go</a>
      </Button>,
    )
  })
})

// See spec.md for the breaking callback migration.
describe("Button — click cancellation and unavailable states", () => {
  it("event.preventDefault() inside onClick does not invent a held phase (native mode)", () => {
    const onPress = vi.fn()
    render(
      <Button aria-label="Go" onPress={onPress} onClick={(event) => event.preventDefault()}>
        Go
      </Button>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(onPress).not.toHaveBeenCalled()
  })

  it("event.preventDefault() inside onClick suppresses the glass data-pop stamp (variant=glass)", () => {
    // A cancelled native click never arms the glass pop or invents held state.
    const onPress = vi.fn()
    render(
      <Button aria-label="Go" variant="glass" onPress={onPress} onClick={(event) => event.preventDefault()}>
        Go
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Go" })
    fireEvent.click(btn)
    expect(btn).not.toHaveAttribute("data-pop")
    expect(onPress).not.toHaveBeenCalled()
  })

  it("asChild: preventDefault in owner onClick does not invent held state and suppresses the child's own handler", () => {
    const onPress = vi.fn()
    const childClick = vi.fn()
    render(
      <Button aria-label="Go" asChild onPress={onPress} onClick={(event) => event.preventDefault()}>
        <a href="/x" onClick={childClick}>
          Go
        </a>
      </Button>,
    )
    fireEvent.click(screen.getByRole("link", { name: "Go" }))
    expect(onPress).not.toHaveBeenCalled()
    expect(childClick).not.toHaveBeenCalled()
  })

  it("disabled: click fires neither onPress nor onClick — emits nothing", () => {
    const onClick = vi.fn()
    const onPress = vi.fn()
    render(
      <Button aria-label="Go" disabled onClick={onClick} onPress={onPress}>
        Go
      </Button>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(onClick).not.toHaveBeenCalled()
    expect(onPress).not.toHaveBeenCalled()
  })

  it("loading: click fires neither onPress nor onClick; element stays focusable", () => {
    const onClick = vi.fn()
    const onPress = vi.fn()
    render(
      <Button loadingLabel={"Loading"} aria-label="Go" loading onClick={onClick} onPress={onPress}>
        Go
      </Button>,
    )
    // `loading` renders a nested status spinner, which folds into the accname
    // computation — match by role alone (as the pre-existing loading tests do)
    // rather than `{ name: "Go" }`.
    const btn = screen.getByRole("button")
    fireEvent.click(btn)
    expect(onClick).not.toHaveBeenCalled()
    expect(onPress).not.toHaveBeenCalled()
    btn.focus()
    expect(btn).toHaveFocus()
  })

  it("asChild + disabled: onPress, owner onClick, and child onClick are all silent; navigation defaultPrevented", () => {
    const onClick = vi.fn()
    const onPress = vi.fn()
    const childClick = vi.fn()
    render(
      <Button aria-label="Go" asChild disabled onClick={onClick} onPress={onPress}>
        <a href="/x" onClick={childClick}>
          Go
        </a>
      </Button>,
    )
    const link = screen.getByText("Go").closest("a") as HTMLAnchorElement
    const clickEvent = createEvent.click(link)
    fireEvent(link, clickEvent)
    expect(onClick).not.toHaveBeenCalled()
    expect(onPress).not.toHaveBeenCalled()
    expect(childClick).not.toHaveBeenCalled()
    expect(clickEvent.defaultPrevented).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Stories drift (inventory specDrift, audit §11) — the Storybook variant
// control must offer every ButtonVariant value, not a stale hardcoded subset.
// ---------------------------------------------------------------------------
describe("Button — stories drift (variant coverage)", () => {
  it("argTypes.variant.options covers the full ButtonVariant union", async () => {
    const meta = (await import("./button.stories")).default
    const options = (meta.argTypes?.variant as { options?: readonly ButtonVariant[] } | undefined)?.options
    const expected: readonly ButtonVariant[] = [
      "automatic",
      "plain",
      "bordered",
      "borderedProminent",
      "borderless",
      "glass",
      "glassProminent",
      "translucent",
    ]
    expect(options).toEqual(expected)
  })
})

// ---------------------------------------------------------------------------
// Disabled shapes (docs/api-conventions.md §3) — Shape N (native, default) vs
// Shape A (asChild). Universal invariants (data-disabled, hard suppression,
// "disabling emits nothing") are covered above; this block pins the two
// shapes' distinguishing mechanics.
// ---------------------------------------------------------------------------
describe("Button — disabled shapes (charter §3)", () => {
  it("Shape N (native, default): removed from the tab order, no aria-disabled", () => {
    render(
      <Button aria-label="Go" disabled>
        Go
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Go" })
    expect(btn).toBeDisabled()
    expect(btn).not.toHaveAttribute("aria-disabled")
    expect(btn).toHaveAttribute("data-disabled")
  })

  it("Shape A (asChild): STAYS focusable (Tab reaches it), aria-disabled + data-disabled", () => {
    render(
      <Button aria-label="Go" asChild disabled>
        <a href="/x">Go</a>
      </Button>,
    )
    const link = screen.getByText("Go").closest("a") as HTMLAnchorElement
    link.focus()
    expect(link).toHaveFocus()
    expect(link).toHaveAttribute("aria-disabled", "true")
    expect(link).toHaveAttribute("data-disabled")
  })

  it("glass/glassProminent + disabled: click does not stamp data-pop", () => {
    render(
      <Button aria-label="Go" variant="glass" disabled>
        Go
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Go" })
    fireEvent.click(btn)
    expect(btn).not.toHaveAttribute("data-pop")
  })

  it("glass/glassProminent + loading: click does not stamp data-pop", () => {
    render(
      <Button loadingLabel={"Loading"} aria-label="Go" variant="glassProminent" loading>
        Go
      </Button>,
    )
    // `loading` renders a nested status spinner, which folds into the accname
    // computation — match by role alone rather than `{ name: "Go" }`.
    const btn = screen.getByRole("button")
    fireEvent.click(btn)
    expect(btn).not.toHaveAttribute("data-pop")
  })
})

// ---------------------------------------------------------------------------
// Form containment + programmatic activation (testPlan item 14) — Button pins
// `type="button"`, so it must never submit an enclosing <form>; and a real
// DOM click dispatched through the forwarded ref runs the same activation
// pipeline as a pointer click (onClick exactly once).
// ---------------------------------------------------------------------------
describe("Button — form containment + programmatic activation", () => {
  it("never submits an enclosing <form> (type='button' pinned)", () => {
    const onSubmit = vi.fn()
    render(
      <form onSubmit={onSubmit}>
        <Button aria-label="Go">Go</Button>
      </form>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("programmatic .click() via the forwarded ref fires onClick exactly once", () => {
    const ref = createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    render(
      <Button aria-label="Go" ref={ref} onClick={onClick}>
        Go
      </Button>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
    ref.current?.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// Invalid asChild child structure (testPlan item 16 / P0.B4) — asChild demands
// exactly one valid React element child. Anything else (text node, multiple
// children) throws the Slot single-element error in EVERY build — production
// included; there is no silent-null prod fallback (see shared/slot.tsx).
// ---------------------------------------------------------------------------
describe("Button — invalid asChild child structure (P0.B4)", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("throws the dev-mode error on a text-node child (NODE_ENV=development)", () => {
    vi.stubEnv("NODE_ENV", "development")
    expect(() =>
      render(
        <Button aria-label="plain text" asChild>
          plain text
        </Button>,
      ),
    ).toThrow(/single React element child/)
  })

  it("throws the dev-mode error on multiple element children (NODE_ENV=development)", () => {
    vi.stubEnv("NODE_ENV", "development")
    expect(() =>
      render(
        <Button aria-label="A B" asChild>
          <a href="/x">A</a>
          <a href="/y">B</a>
        </Button>,
      ),
    ).toThrow(/single React element child/)
  })

  it("still throws on a text-node child in a production build (documented prod behavior)", () => {
    vi.stubEnv("NODE_ENV", "production")
    expect(() =>
      render(
        <Button aria-label="plain text" asChild>
          plain text
        </Button>,
      ),
    ).toThrow(/single React element child/)
  })

  it("still throws on multiple element children in a production build", () => {
    vi.stubEnv("NODE_ENV", "production")
    expect(() =>
      render(
        <Button aria-label="A B" asChild>
          <a href="/x">A</a>
          <a href="/y">B</a>
        </Button>,
      ),
    ).toThrow(/single React element child/)
  })
})

// ---------------------------------------------------------------------------
// Controlled matrix (docs/api-conventions.md §9 / audit matrix): N/A. Button
// is a stateless command control — no value/checked/open triad, no items — so
// there is nothing for the controlled/collection matrix to cover. Recorded
// explicitly here (rather than silently skipped) so the matrix audit trail is
// complete for this component.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Effect / teardown (audit §8 effect contract, §9) — Button registers no
// global listeners, timers, or observers of its own, so both harnesses assert
// zero leaks; the SSR harness asserts no server/client hydration mismatch.
// ---------------------------------------------------------------------------
describe("Button — StrictMode teardown", () => {
  it("leaves no leaked listeners/timers/observers/captures after unmount", () => {
    assertNoLeaks(
      renderStrictModeTeardown(
        <Button aria-label="Save" onClick={() => {}}>
          Save
        </Button>,
      ),
    )
  })
})

describe("Button — StrictMode double-mount activation", () => {
  it("a single click fires onClick exactly once with no duplicate data-pop churn", () => {
    // React 19 StrictMode double-mounts effects in dev; activation must stay
    // at-most-once per click regardless — one onClick, and exactly one
    // remove → reflow → re-add data-pop cycle (a doubled handler would stamp
    // the pop attribute twice and restart the swell mid-flight).
    const onClick = vi.fn()
    render(
      <StrictMode>
        <Button aria-label="Save" variant="glass" onClick={onClick}>
          Save
        </Button>
      </StrictMode>,
    )
    const btn = screen.getByRole("button", { name: "Save" })
    const setSpy = vi.spyOn(btn, "setAttribute")
    const removeSpy = vi.spyOn(btn, "removeAttribute")
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(setSpy.mock.calls.filter(([name]) => name === "data-pop")).toHaveLength(1)
    expect(removeSpy.mock.calls.filter(([name]) => name === "data-pop")).toHaveLength(1)
    expect(btn).toHaveAttribute("data-pop")
  })
})

describe("Button — SSR", () => {
  it("renders via renderToString and hydrates with no server/client mismatch", () => {
    const result = renderSsrAndHydrate(
      <Button aria-label="Save" onClick={() => {}}>
        Save
      </Button>,
    )
    try {
      expect(result.html).toContain("<button")
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })

  it("asChild arm: renderToString emits the merged <a> root with data-variant markup", () => {
    const result = renderSsrAndHydrate(
      <Button aria-label="Go" asChild variant="glass">
        <a href="/next">Go</a>
      </Button>,
    )
    try {
      expect(result.html).toContain("<a")
      expect(result.html).not.toContain("<button")
      expect(result.html).toContain('data-variant="glass"')
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })

  it("loading arm: renderToString emits aria-busy + data-variant markup", () => {
    const result = renderSsrAndHydrate(
      <Button loadingLabel={"Loading"} aria-label="Save" loading variant="bordered">
        Save
      </Button>,
    )
    try {
      expect(result.html).toContain('aria-busy="true"')
      expect(result.html).toContain('data-variant="bordered"')
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })

  it("disabled arm: renderToString emits native disabled + data-disabled markup", () => {
    const result = renderSsrAndHydrate(
      <Button aria-label="Save" disabled>
        Save
      </Button>,
    )
    try {
      expect(result.html).toContain('disabled=""')
      expect(result.html).toContain('data-disabled="true"')
      expect(result.html).toContain('data-variant="automatic"')
      expect(result.mismatches).toEqual([])
    } finally {
      result.unmount()
    }
  })
})

// ---------------------------------------------------------------------------
// glass click "pop" — the one-shot swell restart fires only on glass variants
// ---------------------------------------------------------------------------
describe("Button — glass click pop", () => {
  it("stamps data-pop on click for a glass variant (restarts the swell)", () => {
    const onClick = vi.fn()
    render(
      <Button aria-label="Pop" variant="glass" onClick={onClick}>
        Pop
      </Button>,
    )
    const btn = screen.getByRole("button", { name: "Pop" })
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(btn).toHaveAttribute("data-pop")
  })

  it("does NOT stamp data-pop for a non-glass variant", () => {
    render(
      <Button aria-label="Plain" variant="bordered">
        Plain
      </Button>,
    )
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
    render(
      <Button aria-label="Save" leadingIcon={<svg data-testid="lead" />}>
        Save
      </Button>,
    )
    const row = screen.getByRole("button", { name: "Save" }).querySelector(".lq-button-content")
    expect(row?.firstElementChild).toHaveAttribute("data-testid", "lead")
    expect(row?.textContent).toBe("Save")
  })

  it("renders a trailing icon after the label", () => {
    render(
      <Button aria-label="Next" trailingIcon={<svg data-testid="trail" />}>
        Next
      </Button>,
    )
    const row = screen.getByRole("button", { name: "Next" }).querySelector(".lq-button-content")
    expect(row?.lastElementChild).toHaveAttribute("data-testid", "trail")
  })

  it("is icon-only (data-icon-only) when given an icon and no children", () => {
    render(<Button leadingIcon={<svg />} aria-label="Add" />)
    const btn = screen.getByRole("button", { name: "Add" })
    expect(btn).toHaveAttribute("data-icon-only", "true")
  })

  it("does not stamp data-icon-only when a label is present", () => {
    render(
      <Button aria-label="Has text" leadingIcon={<svg />}>
        Has text
      </Button>,
    )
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
    const { container } = render(<Button aria-label="Continue">Continue</Button>)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

describe("Button explicit native semantics", () => {
  it("renders an anchor with native attributes, content slots and a concrete ref", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Button
        aria-label="Guide"
        as="a"
        href="#target"
        ref={ref}
        id="download"
        download="guide.pdf"
        leadingIcon={<span aria-hidden="true">Icon</span>}
      >
        Guide
      </Button>,
    )
    expect(ref.current).toBe(screen.getByRole("link", { name: "Guide" }))
    expect(ref.current).toHaveAttribute("href", "#target")
    expect(ref.current).toHaveAttribute("download", "guide.pdf")
    expect(ref.current).not.toHaveAttribute("type")
  })

  it.each(["disabled", "loading"] as const)("suppresses anchor activation when %s", (state) => {
    const onClick = vi.fn()
    const onPress = vi.fn()
    render(
      <Button
        loadingLabel="Loading"
        as="a"
        href="#target"
        {...{ [state]: true }}
        aria-label="Guide"
        onClick={onClick}
        onPress={onPress}
      >
        Guide
      </Button>,
    )
    const anchor = screen.getByRole("link")
    expect(fireEvent.click(anchor)).toBe(false)
    expect(onClick).not.toHaveBeenCalled()
    expect(onPress).not.toHaveBeenCalled()
    expect(anchor).not.toHaveAttribute("disabled")
    expect(anchor).toHaveAttribute(state === "disabled" ? "aria-disabled" : "aria-busy", "true")
  })

  it("preserves cancellation and native button form attributes", () => {
    const onPress = vi.fn()
    render(
      <Button aria-label="Guide" as="a" href="#target" onClick={(event) => event.preventDefault()} onPress={onPress}>
        Guide
      </Button>,
    )
    expect(fireEvent.click(screen.getByRole("link"))).toBe(false)
    expect(onPress).not.toHaveBeenCalled()
    render(
      <Button aria-label="Save" as="button" type="submit" name="intent" value="save" form="editor">
        Save
      </Button>,
    )
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "submit")
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("form", "editor")
  })
})

// Required labels are a public TypeScript contract, including native/Slot alternatives.
describe("Button required accessible names", () => {
  it("requires aria-label in every root arm even when aria-labelledby is supplied", () => {
    const native = <Button aria-label="Save">Save</Button>
    const anchor = (
      <Button as="a" href="#save" aria-label="Save">
        Save
      </Button>
    )
    const slotted = (
      <Button asChild aria-label="Save">
        <a href="#save">Save</a>
      </Button>
    )
    // @ts-expect-error — visible text does not replace the required prop.
    const missingNative = <Button>Save</Button>
    const missingAnchor = (
      // @ts-expect-error — anchor attributes must not reintroduce optional naming.
      <Button as="a" href="#save">
        Save
      </Button>
    )
    const missingSlot = (
      // @ts-expect-error — a child's label does not satisfy the parent's prop contract.
      <Button asChild>
        <a href="#save" aria-label="Save">
          Save
        </a>
      </Button>
    )
    // @ts-expect-error — native naming precedence does not weaken the type contract.
    const labelledByOnly = <Button aria-labelledby="save-label">Save</Button>
    const anchorLabelledByOnly = (
      // @ts-expect-error — anchor roots also require aria-label alongside labelledby.
      <Button as="a" href="#save" aria-labelledby="save-label">
        Save
      </Button>
    )
    const slotLabelledByOnly = (
      // @ts-expect-error — Slot roots also require aria-label alongside labelledby.
      <Button asChild aria-labelledby="save-label">
        <a href="#save">Save</a>
      </Button>
    )
    expect([
      native,
      anchor,
      slotted,
      missingNative,
      missingAnchor,
      missingSlot,
      labelledByOnly,
      anchorLabelledByOnly,
      slotLabelledByOnly,
    ]).toHaveLength(9)
  })

  it("preserves labelledby precedence, Slot child naming and an unfocusable loading status", async () => {
    const user = userEvent.setup()
    const { container } = render(
      <>
        <span id="action-label">Save document</span>
        <Button loadingLabel={"Loading"} aria-label="Save" aria-labelledby="action-label" loading>
          Save
        </Button>
        <Button asChild aria-label="Open document">
          <a href="#document" aria-label="Open shared document">
            Open document
          </a>
        </Button>
        <button type="button">Next action</button>
      </>,
    )
    expect(screen.getByRole("button", { name: "Save document" })).toHaveAttribute("aria-busy", "true")
    expect(screen.getByRole("link", { name: "Open shared document" })).toBeInTheDocument()
    expect(screen.getByRole("status")).not.toHaveAttribute("tabindex")
    await user.tab()
    expect(screen.getByRole("button", { name: "Save document" })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole("link", { name: "Open shared document" })).toHaveFocus()
    expect(container.querySelector("[data-spinner]")).not.toHaveFocus()
  })
})
