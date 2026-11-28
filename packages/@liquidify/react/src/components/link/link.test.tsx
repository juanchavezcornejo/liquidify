/**
 * Unit suite for the Link component (LQ-721; Phase 3 migration LQ-747 —
 * `docs/api-conventions.md`).
 *
 * `LinkProps` is a discriminated union on `href`: {@link LinkNavigationProps}
 * (an `<a>`, navigates — inline surface, or a glass variant merged via
 * `asChild`) vs {@link LinkActionProps} (a native `<button>`, acts — the shape
 * ShareLink composes). `ref`, `onClick`'s event type, and the anchor-only
 * `target` follow that discriminant. onClick receives the native event once;
 * preventDefault() cancels default effects.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `variant` default in link.tsx from
 * `"inline"` to `"bordered"` — the "defaults to the inline surface" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, createEvent)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, expectTypeOf, vi, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import type { MouseEvent, Ref } from "react"
import { createRef, StrictMode } from "react"
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { ControlGroup } from "../control-group/control-group"
import { Link, type LinkActionProps, type LinkNavigationProps } from "./link"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Inline surface — the default. A Text-like anchor, no glass, no size.
// ---------------------------------------------------------------------------
describe("Link — inline surface (default)", () => {
  it("defaults to the inline surface — a bare .lq-link anchor, no glass capsule", () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Apple Developer" })
    expect(link.tagName).toBe("A")
    expect(link).toHaveClass("lq-link")
    expect(link.className).not.toContain("lq-button")
    expect(link).not.toHaveAttribute("data-variant")
    expect(link).toHaveAttribute("href", "https://liquidify.dev")
  })

  it("flows inline (renders no PressableSurface content row)", () => {
    render(
      <Link aria-label="docs" href="https://liquidify.dev">
        docs
      </Link>,
    )
    const link = screen.getByRole("link", { name: "docs" })
    expect(link.querySelector(".lq-button-content")).toBeNull()
    expect(link.querySelector(".lq-pressable-content")).toBeNull()
  })

  it("recolours via data-tint on the inline anchor", () => {
    render(
      <Link aria-label="Visit" href="https://liquidify.dev" tint="red">
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-tint", "red")
  })

  it("carries no data-tint when tint is omitted", () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link")).not.toHaveAttribute("data-tint")
  })
})

// ---------------------------------------------------------------------------
// 2. Glass surface — the composed Button, merged onto the <a>.
// ---------------------------------------------------------------------------
describe("Link — glass surface (variant set)", () => {
  it("renders the composed Button's glass class + data-variant on the anchor", () => {
    render(
      <Link aria-label="Documentation" href="https://liquidify.dev" variant="bordered">
        Documentation
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Documentation" })
    expect(link.tagName).toBe("A")
    expect(link.className).toContain("lq-button")
    expect(link).toHaveAttribute("data-variant", "bordered")
    expect(link).not.toHaveClass("lq-link")
  })

  it.each([
    "automatic",
    "plain",
    "bordered",
    "borderedProminent",
    "borderless",
    "glass",
    "glassProminent",
    "translucent",
  ] as const)("forwards glass variant='%s' to data-variant", (variant) => {
    render(
      <Link aria-label="Visit" href="https://liquidify.dev" variant={variant}>
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-variant", variant)
  })

  it.each(["small", "regular", "large"] as const)("forwards size='%s' via data-size (glass only)", (size) => {
    render(
      <Link aria-label="Visit" href="https://liquidify.dev" variant="bordered" size={size}>
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-size", size)
  })

  it("renders leadingIcon and trailingIcon inside the anchor's content row", () => {
    render(
      <Link
        aria-label="Documentation"
        href="https://liquidify.dev"
        variant="bordered"
        leadingIcon={<Icon glyph={<path />} name="safari" />}
        trailingIcon={<Icon name="share" />}
      >
        Documentation
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Documentation" })
    expect(link.querySelector(".lq-button-content")).not.toBeNull()
    expect(link.querySelector('[data-icon="safari"]')).not.toBeNull()
    expect(link.querySelector('[data-icon="share"]')).not.toBeNull()
  })

  it("names an icon-only glass Link from aria-label", () => {
    render(
      <Link
        href="https://liquidify.dev"
        variant="bordered"
        leadingIcon={<Icon glyph={<path />} name="safari" />}
        aria-label="Open Safari"
      />,
    )
    expect(screen.getByRole("link", { name: "Open Safari" })).toBeInTheDocument()
  })

  // T12 [spec-drift fix] — data-icon-only is stamped on the glass-navigation
  // anchor exactly when there is no visible text and at least one icon slot
  // (mirrors Button's own icon-only stamping); now documented in spec Anatomy.
  it("stamps data-icon-only on an icon-only glass-navigation anchor", () => {
    render(
      <Link
        href="https://liquidify.dev"
        variant="bordered"
        leadingIcon={<Icon glyph={<path />} name="safari" />}
        aria-label="Open Safari"
      />,
    )
    expect(screen.getByRole("link", { name: "Open Safari" })).toHaveAttribute("data-icon-only")
  })

  it("does not stamp data-icon-only on a labelled glass-navigation anchor", () => {
    render(
      <Link
        aria-label="Documentation"
        href="https://liquidify.dev"
        variant="bordered"
        leadingIcon={<Icon glyph={<path />} name="safari" />}
      >
        Documentation
      </Link>,
    )
    expect(screen.getByRole("link", { name: "Documentation" })).not.toHaveAttribute("data-icon-only")
  })
})

// ---------------------------------------------------------------------------
// 3. Action mode — a glass Link with no href is a native <button> (an action,
//    not a navigation).
// ---------------------------------------------------------------------------
describe("Link — action mode (glass, no href)", () => {
  it("renders a native <button> when a glass variant has no href", () => {
    render(
      <Link aria-label="Share" variant="automatic" onClick={() => {}}>
        Share
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Share" })
    expect(btn.tagName).toBe("BUTTON")
    expect(btn).not.toHaveAttribute("href")
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("uses the native disabled attribute and suppresses handlers in action mode", () => {
    const actionClick = vi.fn()
    render(
      <Link aria-label="Nope" variant="automatic" disabled onClick={actionClick}>
        Nope
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Nope" })
    expect(btn).toBeDisabled()
    fireEvent.click(btn)
    expect(actionClick).not.toHaveBeenCalled()
  })

  // T7 — Shape N purity (docs/api-conventions.md §3): the native tab-order
  // control carries `disabled` + `data-disabled`, and NO `aria-disabled`
  // (redundant with the native semantic).
  it("Shape N: disabled action button carries native disabled + data-disabled, never aria-disabled", () => {
    render(
      <Link aria-label="Nope" variant="automatic" disabled>
        Nope
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Nope" })
    expect(btn).toBeDisabled()
    expect(btn).toHaveAttribute("data-disabled")
    expect(btn).not.toHaveAttribute("aria-disabled")
  })

  // T11 — keyboard semantics: a native <button> activates on Enter AND Space;
  // a disabled one activates on neither.
  it("activates onClick via Enter and Space (native <button> semantics)", () => {
    const actionClick = vi.fn()
    render(
      <Link aria-label="Go" variant="automatic" onClick={actionClick}>
        Go
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Go" })
    fireEvent.keyDown(btn, { key: "Enter", code: "Enter" })
    fireEvent.click(btn) // jsdom does not synthesize the native Enter→click activation
    fireEvent.keyDown(btn, { key: " ", code: "Space" })
    fireEvent.keyUp(btn, { key: " ", code: "Space" })
    fireEvent.click(btn) // jsdom does not synthesize the native Space→click activation
    expect(actionClick).toHaveBeenCalledTimes(2)
  })

  it("does not activate a disabled action button via Enter or Space", () => {
    const actionClick = vi.fn()
    render(
      <Link aria-label="Go" variant="automatic" disabled onClick={actionClick}>
        Go
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Go" })
    fireEvent.keyDown(btn, { key: "Enter", code: "Enter" })
    fireEvent.keyDown(btn, { key: " ", code: "Space" })
    expect(actionClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 4. Disabled (navigation mode, inline) — a native anchor has no `disabled`,
//    so the link is aria-disabled and its navigation + handlers are prevented.
// ---------------------------------------------------------------------------
describe("Link — disabled (navigation mode, inline)", () => {
  it("marks the anchor aria-disabled and prevents navigation + handlers", () => {
    const actionClick = vi.fn()
    render(
      <Link aria-label="Nope" href="https://liquidify.dev" disabled onClick={actionClick}>
        Nope
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Nope" })
    expect(link).toHaveAttribute("aria-disabled", "true")
    const event = new MouseEvent("click", { bubbles: true, cancelable: true })
    link.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(actionClick).not.toHaveBeenCalled()
  })

  it("stamps data-disabled on the disabled inline anchor (universal styling hook)", () => {
    render(
      <Link aria-label="Nope" href="https://liquidify.dev" disabled>
        Nope
      </Link>,
    )
    expect(screen.getByRole("link", { name: "Nope" })).toHaveAttribute("data-disabled")
  })

  it("carries no data-disabled when enabled", () => {
    render(
      <Link aria-label="Yep" href="https://liquidify.dev">
        Yep
      </Link>,
    )
    expect(screen.getByRole("link", { name: "Yep" })).not.toHaveAttribute("data-disabled")
  })
})

// ---------------------------------------------------------------------------
// 5. Disabled (navigation mode, glass) — the [P2-audit] fix: `disabled` now
//    reaches the composed Button in asChild mode, so the glass anchor dims,
//    hard-suppresses motion, and stays focusable (Shape A).
// ---------------------------------------------------------------------------
describe("Link — disabled (navigation mode, glass)", () => {
  it("T1: stamps aria-disabled + data-disabled, fires neither callback, prevents navigation, stays focusable", () => {
    const onClick = vi.fn()
    const actionClick = vi.fn()
    render(
      <Link
        aria-label="Nope"
        href="https://liquidify.dev"
        variant="bordered"
        disabled
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
      >
        Nope
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Nope" })
    expect(link).toHaveAttribute("aria-disabled", "true")
    expect(link).toHaveAttribute("data-disabled")

    const clickEvent = createEvent.click(link)
    fireEvent(link, clickEvent)
    expect(onClick).not.toHaveBeenCalled()
    expect(actionClick).not.toHaveBeenCalled()
    expect(clickEvent.defaultPrevented).toBe(true)

    link.focus()
    expect(link).toHaveFocus()
    expect(link.tabIndex).not.toBe(-1)
  })

  it("T2: suppresses the glass click 'pop' press-state attribute Button uses", () => {
    render(
      <Link aria-label="Nope" href="https://liquidify.dev" variant="glass" disabled>
        Nope
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Nope" })
    fireEvent.click(link)
    expect(link).not.toHaveAttribute("data-pop")
  })

  it("does not leak an invalid disabled attribute onto the anchor", () => {
    render(
      <Link aria-label="Nope" href="https://liquidify.dev" variant="bordered" disabled>
        Nope
      </Link>,
    )
    expect(screen.getByRole("link", { name: "Nope" })).not.toHaveAttribute("disabled")
  })
})

// ---------------------------------------------------------------------------
// 6. target / rel — the pairing is never independently settable.
// ---------------------------------------------------------------------------
describe("Link — target & rel", () => {
  it("carries no target/rel by default (same-tab)", () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link")
    expect(link).not.toHaveAttribute("target")
    expect(link).not.toHaveAttribute("rel")
  })

  it('target="_blank" auto-derives rel="noopener noreferrer" and uses the supplied a11y suffix', () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev" target="_blank" newTabLabel="(opens in new tab)">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Apple Developer (opens in new tab)" })
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
    expect(document.querySelector(".lq-link-visually-hidden")).not.toBeInTheDocument()
  })

  it('a non-"_blank" target carries no rel', () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev" target="_self">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link")
    expect(link).toHaveAttribute("target", "_self")
    expect(link).not.toHaveAttribute("rel")
  })

  it("renders no visually-hidden suffix when target is not _blank", () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev">
        Apple Developer
      </Link>,
    )
    expect(document.querySelector(".lq-link-visually-hidden")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Native click events, caller composition, and cancellation.
// ---------------------------------------------------------------------------
describe("Link — activation contract (onClick)", () => {
  it("does not call preventDefault() internally — navigation is not implicitly swallowed", () => {
    // Observe defaultPrevented at the moment the consumer's onClick runs: if the
    // component swallowed navigation it would already be prevented here. Asserted
    // at handler time rather than on the post-dispatch event because the test
    // harness installs a global navigation suppressor (vitest.setup.ts) that
    // prevents the default at the document bubble phase — jsdom cannot navigate,
    // and the un-suppressed async attempt crashes the worker on some Node
    // versions. That suppressor runs strictly after this handler.
    let preventedWhenHandlerRan: boolean | undefined
    render(
      <Link
        aria-label="Apple Developer"
        href="https://liquidify.dev"
        onClick={(event) => {
          preventedWhenHandlerRan = event.defaultPrevented
        }}
      >
        Apple Developer
      </Link>,
    )
    fireEvent.click(screen.getByRole("link"))
    expect(preventedWhenHandlerRan).toBe(false)
  })

  // T3 — callback truth: onClick is event-bearing (called with a click event).
  it("T3: onClick fires exactly once, with a click event, on a glass action Link", () => {
    const actionClick = vi.fn()
    render(
      <Link aria-label="Go" variant="automatic" onClick={actionClick}>
        Go
      </Link>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(actionClick).toHaveBeenCalledOnce()
    expect(actionClick).toHaveBeenCalledWith(expect.objectContaining({ type: "click" }))
  })

  it("T3: onClick fires exactly once, with a click event, on a navigation Link", () => {
    const actionClick = vi.fn()
    render(
      <Link aria-label="Go" href="https://liquidify.dev" onClick={actionClick}>
        Go
      </Link>,
    )
    fireEvent.click(screen.getByRole("link", { name: "Go" }))
    expect(actionClick).toHaveBeenCalledOnce()
    expect(actionClick).toHaveBeenCalledWith(expect.objectContaining({ type: "click" }))
  })

  // T4 — caller-composed operations retain order in both modes.
  it("T4: composed click handlers preserve caller order, once each (navigation mode)", () => {
    const calls: string[] = []
    render(
      <Link
        aria-label="Apple Developer"
        href="https://liquidify.dev"
        onClick={(event) => {
          calls.push("click")
          if (!event.defaultPrevented) calls.push("press")
        }}
      >
        Apple Developer
      </Link>,
    )
    fireEvent.click(screen.getByRole("link"))
    expect(calls).toEqual(["click", "press"])
  })

  it("T4: composed click handlers preserve caller order, once each (action mode)", () => {
    const calls: string[] = []
    render(
      <Link
        aria-label="Go"
        variant="automatic"
        onClick={(event) => {
          calls.push("click")
          if (!event.defaultPrevented) calls.push("press")
        }}
      >
        Go
      </Link>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(calls).toEqual(["click", "press"])
  })

  // T5 — caller cancellation stops subsequent work and native navigation.
  it("T5: click cancellation stops secondary work and navigation (navigation mode)", () => {
    const actionClick = vi.fn()
    render(
      <Link
        aria-label="Apple Developer"
        href="https://liquidify.dev"
        onClick={(event) => {
          event.preventDefault()
          if (!event.defaultPrevented) actionClick()
        }}
      >
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link")
    const clickEvent = createEvent.click(link)
    fireEvent(link, clickEvent)
    expect(actionClick).not.toHaveBeenCalled()
    expect(clickEvent.defaultPrevented).toBe(true)
  })

  it("T5: click cancellation stops secondary work (action mode)", () => {
    const actionClick = vi.fn()
    render(
      <Link
        aria-label="Go"
        variant="automatic"
        onClick={(event) => {
          event.preventDefault()
          if (!event.defaultPrevented) actionClick()
        }}
      >
        Go
      </Link>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(actionClick).not.toHaveBeenCalled()
  })

  // T6 — disabled emits nothing, on every surface (audit §8).
  it("T6: disabled emits nothing — inline navigation", () => {
    const onClick = vi.fn()
    const actionClick = vi.fn()
    render(
      <Link
        aria-label="Nope"
        href="https://liquidify.dev"
        disabled
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
      >
        Nope
      </Link>,
    )
    fireEvent.click(screen.getByRole("link", { name: "Nope" }))
    expect(onClick).not.toHaveBeenCalled()
    expect(actionClick).not.toHaveBeenCalled()
  })

  it("T6: disabled emits nothing — glass navigation", () => {
    const onClick = vi.fn()
    const actionClick = vi.fn()
    render(
      <Link
        aria-label="Nope"
        href="https://liquidify.dev"
        variant="bordered"
        disabled
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
      >
        Nope
      </Link>,
    )
    fireEvent.click(screen.getByRole("link", { name: "Nope" }))
    expect(onClick).not.toHaveBeenCalled()
    expect(actionClick).not.toHaveBeenCalled()
  })

  it("T6: disabled emits nothing — glass action", () => {
    const onClick = vi.fn()
    const actionClick = vi.fn()
    render(
      <Link
        aria-label="Nope"
        variant="automatic"
        disabled
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
      >
        Nope
      </Link>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Nope" }))
    expect(onClick).not.toHaveBeenCalled()
    expect(actionClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 8. className merging & ref forwarding.
// ---------------------------------------------------------------------------
describe("Link — className & ref", () => {
  it("merges className onto the inline anchor", () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev" className="extra">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveClass("extra")
  })

  it("merges className onto the glass anchor", () => {
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev" variant="bordered" className="extra">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveClass("extra")
  })

  it("merges className onto the action button", () => {
    render(
      <Link aria-label="Go" variant="bordered" className="extra">
        Go
      </Link>,
    )
    expect(screen.getByRole("button")).toHaveClass("extra")
  })

  it("forwards a ref to the <a> in the inline surface", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev" ref={ref}>
        Apple Developer
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    expect(ref.current?.getAttribute("href")).toBe("https://liquidify.dev")
  })

  it("forwards a ref to the <a> in the glass surface", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev" variant="bordered" ref={ref}>
        Apple Developer
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
  })

  // T9 — ref/native truth (charter §4 rule 4): action mode's ref receives the
  // real <button>, never an <a>.
  it("T9: forwards a ref to the <button> in action mode", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Link aria-label="Go" variant="bordered" ref={ref}>
        Go
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  // T10 — base props reach the rendered root in every mode, never silently
  // dropped (P0.B6 class).
  it("T10: aria-label reaches the root in every mode", () => {
    render(<Link href="https://liquidify.dev" aria-label="Inline label" />)
    expect(screen.getByRole("link", { name: "Inline label" })).toBeInTheDocument()
    cleanup()

    render(<Link href="https://liquidify.dev" variant="bordered" aria-label="Glass nav label" />)
    expect(screen.getByRole("link", { name: "Glass nav label" })).toBeInTheDocument()
    cleanup()

    render(
      <Link variant="bordered" aria-label="Glass action label">
        {undefined}
      </Link>,
    )
    expect(screen.getByRole("button", { name: "Glass action label" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. StrictMode / teardown — Link owns no timers or listeners of its own, so
//    a StrictMode double-render + unmount must be silent (T13).
// ---------------------------------------------------------------------------
describe("Link — StrictMode / teardown", () => {
  it("T13: renders and unmounts under StrictMode with handlers attached, with no stray calls", () => {
    const onClick = vi.fn()
    const actionClick = vi.fn()
    const { unmount } = render(
      <StrictMode>
        <Link
          aria-label="Apple Developer"
          href="https://liquidify.dev"
          onClick={(event) => {
            onClick(event)
            if (!event.defaultPrevented) actionClick()
          }}
        >
          Apple Developer
        </Link>
      </StrictMode>,
    )
    expect(() => unmount()).not.toThrow()
    expect(onClick).not.toHaveBeenCalled()
    expect(actionClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 10. Type contracts (charter §4/§6) — compile-time, enforced by
//     `pnpm run typecheck` (tsc --noEmit). `expectTypeOf` assertions run as
//     harmless no-ops under `vitest run`; a `@ts-expect-error` line fails
//     typecheck if the guarded error stops occurring (the contract regressed).
// ---------------------------------------------------------------------------
describe("Link — type contracts", () => {
  it("onClick receives the concrete native event on both modes (T16)", () => {
    expectTypeOf<NonNullable<LinkNavigationProps["onClick"]>>().parameters.toEqualTypeOf<
      [MouseEvent<HTMLAnchorElement>]
    >()
    expectTypeOf<NonNullable<LinkActionProps["onClick"]>>().parameters.toEqualTypeOf<[MouseEvent<HTMLButtonElement>]>()
  })

  it("onClick's event type follows the discriminant (T15)", () => {
    expectTypeOf<NonNullable<LinkNavigationProps["onClick"]>>()
      .parameter(0)
      .toEqualTypeOf<MouseEvent<HTMLAnchorElement>>()
    expectTypeOf<NonNullable<LinkActionProps["onClick"]>>().parameter(0).toEqualTypeOf<MouseEvent<HTMLButtonElement>>()
  })

  it("ref follows the discriminant (T15)", () => {
    expectTypeOf<LinkNavigationProps["ref"]>().toEqualTypeOf<Ref<HTMLAnchorElement> | undefined>()
    expectTypeOf<LinkActionProps["ref"]>().toEqualTypeOf<Ref<HTMLButtonElement> | undefined>()
  })

  it("action mode excludes anchor-only props — target without href is a type error (T14)", () => {
    // @ts-expect-error — `target` is not assignable on the href-less action arm.
    const bad: LinkActionProps = { target: "_blank" }
    expect(bad).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 11. Accessibility — no axe violations; icon-only glass without aria-label fails.
// ---------------------------------------------------------------------------
describe("Link — a11y", () => {
  it("has no axe violations on the inline surface", async () => {
    const { container } = render(
      <Link aria-label="Apple Developer" href="https://liquidify.dev">
        Apple Developer
      </Link>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no axe violations on the bordered/tinted glass surface", async () => {
    const { container } = render(
      <Link aria-label="Documentation" href="https://liquidify.dev" variant="bordered" tint="blue">
        Documentation
      </Link>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("an icon-only glass Link without aria-label fails an axe assertion", async () => {
    const { container } = render(
      // @ts-expect-error — untyped callers can still omit the required accessible name.
      <Link href="https://liquidify.dev" variant="bordered" leadingIcon={<Icon glyph={<path />} name="safari" />} />,
    )
    const violations = await runAxeUnit(container)
    expect(violations.length).toBeGreaterThan(0)
  })
})

describe("Link explicit semantics", () => {
  it.each(["inline", "bordered"] as const)("forwards native anchor props for %s", (variant) => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link aria-label="Guide" as="a" href="#guide" variant={variant} ref={ref} id="guide" download="guide.pdf">
        Guide
      </Link>,
    )
    expect(ref.current).toBe(screen.getByRole("link"))
    expect(ref.current).toHaveAttribute("id", "guide")
    expect(ref.current).toHaveAttribute("download", "guide.pdf")
  })

  it.each(["inline", "bordered"] as const)("renders %s actions as native buttons", (variant) => {
    const ref = createRef<HTMLButtonElement>()
    const actionClick = vi.fn()
    const { rerender } = render(
      <Link aria-label="Action" as="button" variant={variant} ref={ref} name="action" onClick={actionClick}>
        Action
      </Link>,
    )
    expect(ref.current).toBe(screen.getByRole("button"))
    expect(ref.current).toHaveAttribute("type", "button")
    expect(ref.current).toHaveAttribute("name", "action")
    fireEvent.click(screen.getByRole("button"))
    expect(actionClick).toHaveBeenCalledOnce()
    rerender(
      <Link aria-label="Action" as="button" variant={variant} disabled onClick={actionClick}>
        Action
      </Link>,
    )
    expect(screen.getByRole("button")).toBeDisabled()
    fireEvent.click(screen.getByRole("button"))
    expect(actionClick).toHaveBeenCalledOnce()
  })
})

describe("Link caller-supplied new-tab explicit names", () => {
  for (const variant of ["inline", "bordered", "glass"] as const) {
    it(`${variant} appends the supplied announcement to an explicit name once`, () => {
      const view = render(
        <Link
          href="/docs"
          target="_blank"
          newTabLabel="(opens in new tab)"
          variant={variant}
          aria-label="Documentation"
        >
          Docs
        </Link>,
      )
      const link = screen.getByRole("link", { name: "Documentation (opens in new tab)" })
      expect(link).toHaveAttribute("aria-label", "Documentation (opens in new tab)")
      expect(link).toHaveAttribute("rel", "noopener noreferrer")
      view.rerender(
        <Link
          href="/docs"
          target="_blank"
          newTabLabel="(opens in new tab)"
          variant={variant}
          aria-label="Documentation (opens in new tab)"
        >
          Docs
        </Link>,
      )
      expect(link).toHaveAccessibleName("Documentation (opens in new tab)")
      expect(link).toHaveAttribute("aria-label", "Documentation (opens in new tab)")
      view.rerender(
        <Link href="/docs" target="_self" variant={variant} aria-label="Documentation">
          Docs
        </Link>,
      )
      expect(link).toHaveAccessibleName("Documentation")
      expect(link).not.toHaveAttribute("rel")
    })
    it(`${variant} retains content naming, caller-labelledby precedence, and disabled cancellation`, () => {
      const press = vi.fn()
      const view = render(
        <Link aria-label="Docs" href="/docs" target="_blank" newTabLabel="(opens in new tab)" variant={variant}>
          Docs
        </Link>,
      )
      expect(screen.getByRole("link")).toHaveAccessibleName("Docs (opens in new tab)")
      view.rerender(
        <>
          <span id="p3-external-name">External name</span>
          <Link
            href="/docs"
            target="_blank"
            newTabLabel="(opens in new tab)"
            variant={variant}
            aria-labelledby="p3-external-name"
            aria-label="Documentation"
            disabled
            onClick={press}
          >
            <span aria-hidden="true">ⓘ</span>
          </Link>
        </>,
      )
      const link = screen.getByRole("link", { name: "External name" })
      expect(link).toHaveAttribute("aria-disabled", "true")
      expect(link).toHaveAttribute("rel", "noopener noreferrer")
      const event = createEvent.click(link, { bubbles: true, cancelable: true })
      fireEvent(link, event)
      expect(event.defaultPrevented).toBe(true)
      expect(press).not.toHaveBeenCalled()
    })
    it(`${variant} keeps an empty explicit label from hiding visible link text`, () => {
      render(
        <Link href="/docs" target="_blank" newTabLabel="(opens in new tab)" variant={variant} aria-label={String()}>
          Docs
        </Link>,
      )
      expect(screen.getByRole("link")).toHaveAccessibleName("Docs (opens in new tab)")
    })
  }
})

it("requires an explicit accessible name for action and navigation roots", () => {
  // @ts-expect-error — a navigation label is required even with visible text.
  const navigation = <Link href="#document">Read document</Link>
  // @ts-expect-error — actions require the same explicit label as their Button.
  const action = <Link variant="glass">Save document</Link>
  expect([navigation, action]).toHaveLength(2)
})

const variants = ["inline", "bordered", "glass"] as const

describe("Link native semantics and localized new-tab names", () => {
  for (const variant of variants) {
    it(`${variant}: forwards native action role, ref and form attributes`, () => {
      const ref = createRef<HTMLButtonElement>()
      const click = vi.fn()
      render(
        <Link
          variant={variant}
          role="menuitem"
          aria-label="Save"
          ref={ref}
          type="submit"
          form="draft"
          name="operation"
          value="save"
          onClick={click}
        >
          Save
        </Link>,
      )
      const button = screen.getByRole("menuitem", { name: "Save" })
      expect(button.tagName).toBe("BUTTON")
      expect(button).not.toHaveAttribute("data-role")
      expect(button).toHaveAttribute("type", "submit")
      expect(button).toHaveAttribute("form", "draft")
      expect(button).toHaveAttribute("name", "operation")
      expect(button).toHaveAttribute("value", "save")
      expect(ref.current).toBe(button)
      fireEvent.click(button)
      expect(click).toHaveBeenCalledOnce()
    })
    it(`${variant}: omitted/blank notice leaves the name unchanged and keeps secure rel`, () => {
      for (const newTabLabel of [undefined, "", "   "]) {
        const view = render(
          <Link variant={variant} href="#guide" target="_blank" aria-label="Guía" newTabLabel={newTabLabel}>
            Guía
          </Link>,
        )
        const link = screen.getByRole("link", { name: "Guía" })
        expect(link).toHaveAttribute("rel", "noopener noreferrer")
        expect(link).not.toHaveAttribute("newTabLabel")
        expect(view.container.querySelector(".lq-link-visually-hidden")).toBeNull()
        view.unmount()
      }
    })
    it(`${variant}: trims supplied notices, deduplicates names and follows target updates`, () => {
      const view = render(
        <Link
          variant={variant}
          href="#guide"
          target="_blank"
          aria-label="Guía"
          newTabLabel="  (se abre en otra pestaña)  "
        >
          Guía
        </Link>,
      )
      const link = screen.getByRole("link", { name: "Guía (se abre en otra pestaña)" })
      expect(view.container.querySelector(".lq-link-visually-hidden")).toBeNull()
      view.rerender(
        <Link
          variant={variant}
          href="#guide"
          target="_blank"
          aria-label="Guía (se abre en otra pestaña)"
          newTabLabel="(se abre en otra pestaña)"
        >
          Guía
        </Link>,
      )
      expect(link).toHaveAccessibleName("Guía (se abre en otra pestaña)")
      view.rerender(
        <Link variant={variant} href="#guide" target="_self" aria-label="Guía" newTabLabel="(se abre en otra pestaña)">
          Guía
        </Link>,
      )
      expect(link).toHaveAccessibleName("Guía")
      expect(link).not.toHaveAttribute("rel")
      expect(view.container.querySelector(".lq-link-visually-hidden")).toBeNull()
    })
    it(`${variant}: preserves content naming, labelledby precedence and disabled cancellation`, () => {
      const click = vi.fn()
      const view = render(
        // biome-ignore lint/a11y/useValidAriaValues: Verify empty aria-label falls back to content naming.
        <Link variant={variant} href="#guide" target="_blank" aria-label="" newTabLabel="(nouvel onglet)">
          Guide
        </Link>,
      )
      expect(screen.getByRole("link")).toHaveAccessibleName("Guide (nouvel onglet)")
      view.rerender(
        <>
          <span id="localized-name">Guide externe</span>
          <Link
            variant={variant}
            href="#guide"
            target="_blank"
            aria-label="Guide"
            aria-labelledby="localized-name"
            newTabLabel="(nouvel onglet)"
            disabled
            onClick={click}
          >
            Guide
          </Link>
        </>,
      )
      const link = screen.getByRole("link", { name: "Guide externe" })
      const event = createEvent.click(link, { bubbles: true, cancelable: true })
      fireEvent(link, event)
      expect(event.defaultPrevented).toBe(true)
      expect(click).not.toHaveBeenCalled()
    })
  }
  for (const variant of ["bordered", "glass"] as const) {
    it(`${variant}: all empty child values retain icon-only geometry while zero is visible`, () => {
      for (const child of [false, null, undefined, ""]) {
        const view = render(
          <Link
            href="#guide"
            variant={variant}
            size="large"
            aria-label="Guide"
            leadingIcon={<svg aria-hidden="true" />}
          >
            {child}
          </Link>,
        )
        expect(screen.getByRole("link")).toHaveAttribute("data-icon-only", "true")
        view.unmount()
      }
      render(
        <Link href="#guide" variant={variant} aria-label="Zero" leadingIcon={<svg aria-hidden="true" />}>
          {0}
        </Link>,
      )
      expect(screen.getByRole("link")).not.toHaveAttribute("data-icon-only")
      expect(screen.getByRole("link")).toHaveTextContent("0")
    })
    it(`${variant}: group-disabled native actions stay disabled without aria-disabled`, () => {
      const click = vi.fn()
      const view = render(
        <ControlGroup disabled aria-label="Commands">
          <Link variant={variant} role="menuitem" aria-label="Save" disabled={false} onClick={click}>
            Save
          </Link>
        </ControlGroup>,
      )
      const button = screen.getByRole("menuitem", { name: "Save" })
      expect(button).toHaveAttribute("disabled")
      expect(button).toHaveAttribute("data-disabled")
      expect(button).not.toHaveAttribute("aria-disabled")
      fireEvent.click(button)
      expect(click).not.toHaveBeenCalled()
      view.unmount()
    })
    it(`${variant}: React 19 ref cleanup balances through StrictMode and replacement`, () => {
      let attaches = 0,
        detaches = 0
      const ref = (node: HTMLButtonElement | null) => {
        if (node) {
          attaches++
          return () => {
            detaches++
          }
        }
      }
      const other = (node: HTMLButtonElement | null) => {
        if (node) {
          attaches++
          return () => {
            detaches++
          }
        }
      }
      const view = render(
        <StrictMode>
          <Link variant={variant} role="menuitem" ref={ref} aria-label="Save">
            Save
          </Link>
        </StrictMode>,
      )
      view.rerender(
        <StrictMode>
          <Link variant={variant} role="menuitem" ref={other} aria-label="Save">
            Save
          </Link>
        </StrictMode>,
      )
      view.unmount()
      expect(attaches).toBeGreaterThan(0)
      expect(detaches).toBe(attaches)
    })
  }
})

it("rejects newTabLabel on action Links and keeps it an optional string on navigation", () => {
  const navigation = <Link href="#docs" aria-label="Docs" newTabLabel="(new tab)" />
  const omitted = <Link href="#docs" aria-label="Docs" />
  // @ts-expect-error new-tab notices belong only to navigation.
  const action = <Link aria-label="Save" newTabLabel="(new tab)" />
  // @ts-expect-error the optional label accepts strings, not booleans.
  const invalid = <Link href="#docs" aria-label="Docs" newTabLabel={true} />
  expect([navigation, omitted, action, invalid]).toHaveLength(4)
})
