/**
 * Unit suite for the Link component (LQ-721).
 *
 * Link **always renders a native `<a>`**. Its `variant` selects the surface:
 * `"inline"` (the default) is a Text-like inline anchor (class `lq-link`, no
 * glass, no size); the glass variants (`bordered`, `borderedProminent`, `glass`,
 * … — the full ButtonVariant set) render the composed Button's Liquid Glass
 * surface, carrying `size`, the `leadingIcon` / `trailingIcon` slots, and press
 * motion — merged onto an `<a>` when it navigates (has `href`), or a native
 * `<button>` when it acts (no `href`, e.g. ShareLink's surface).
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `variant` default in link.tsx from
 * `"inline"` to `"bordered"` — the "defaults to the inline surface" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Link } from "./link"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Inline surface — the default. A Text-like anchor, no glass, no size.
// ---------------------------------------------------------------------------
describe("Link — inline surface (default)", () => {
  it("defaults to the inline surface — a bare .lq-link anchor, no glass capsule", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    const link = screen.getByRole("link", { name: "Apple Developer" })
    expect(link.tagName).toBe("A")
    expect(link).toHaveClass("lq-link")
    expect(link.className).not.toContain("lq-button")
    expect(link).not.toHaveAttribute("data-variant")
    expect(link).toHaveAttribute("href", "https://liquidify.dev")
  })

  it("flows inline (renders no PressableSurface content row)", () => {
    render(<Link href="https://liquidify.dev">docs</Link>)
    const link = screen.getByRole("link", { name: "docs" })
    expect(link.querySelector(".lq-button-content")).toBeNull()
    expect(link.querySelector(".lq-pressable-content")).toBeNull()
  })

  it("recolours via data-tint on the inline anchor", () => {
    render(
      <Link href="https://liquidify.dev" tint="red">
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-tint", "red")
  })

  it("carries no data-tint when tint is omitted", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(screen.getByRole("link")).not.toHaveAttribute("data-tint")
  })
})

// ---------------------------------------------------------------------------
// 2. Glass surface — the composed Button, merged onto the <a>.
// ---------------------------------------------------------------------------
describe("Link — glass surface (variant set)", () => {
  it("renders the composed Button's glass class + data-variant on the anchor", () => {
    render(
      <Link href="https://liquidify.dev" variant="bordered">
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
      <Link href="https://liquidify.dev" variant={variant}>
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-variant", variant)
  })

  it.each(["small", "regular", "large"] as const)("forwards size='%s' via data-size (glass only)", (size) => {
    render(
      <Link href="https://liquidify.dev" variant="bordered" size={size}>
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-size", size)
  })

  it("renders leadingIcon and trailingIcon inside the anchor's content row", () => {
    render(
      <Link
        href="https://liquidify.dev"
        variant="bordered"
        leadingIcon={<Icon name="safari" />}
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
        leadingIcon={<Icon name="safari" />}
        aria-label="Open Safari"
      />,
    )
    expect(screen.getByRole("link", { name: "Open Safari" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Action mode — a glass Link with no href is a native <button> (an action,
//    not a navigation).
// ---------------------------------------------------------------------------
describe("Link — action mode (glass, no href)", () => {
  it("renders a native <button> when a glass variant has no href", () => {
    render(
      <Link variant="automatic" onPress={() => {}}>
        Share
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Share" })
    expect(btn.tagName).toBe("BUTTON")
    expect(btn).not.toHaveAttribute("href")
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("fires onClick then onPress on click", () => {
    const onClick = vi.fn()
    const onPress = vi.fn()
    render(
      <Link variant="automatic" onClick={onClick} onPress={onPress}>
        Go
      </Link>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(onPress).toHaveBeenCalledOnce()
  })

  it("uses the native disabled attribute and suppresses handlers in action mode", () => {
    const onPress = vi.fn()
    render(
      <Link variant="automatic" disabled onPress={onPress}>
        Nope
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Nope" })
    expect(btn).toBeDisabled()
    fireEvent.click(btn)
    expect(onPress).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 4. Disabled (navigation mode) — a native anchor has no `disabled`, so the
//    link is aria-disabled and its navigation + handlers are prevented.
// ---------------------------------------------------------------------------
describe("Link — disabled (navigation mode)", () => {
  it("marks the anchor aria-disabled and prevents navigation + handlers", () => {
    const onPress = vi.fn()
    render(
      <Link href="https://liquidify.dev" disabled onPress={onPress}>
        Nope
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Nope" })
    expect(link).toHaveAttribute("aria-disabled", "true")
    const event = new MouseEvent("click", { bubbles: true, cancelable: true })
    link.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(onPress).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 5. target / rel — the pairing is never independently settable.
// ---------------------------------------------------------------------------
describe("Link — target & rel", () => {
  it("carries no target/rel by default (same-tab)", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    const link = screen.getByRole("link")
    expect(link).not.toHaveAttribute("target")
    expect(link).not.toHaveAttribute("rel")
  })

  it('target="_blank" auto-derives rel="noopener noreferrer" and the a11y suffix', () => {
    render(
      <Link href="https://liquidify.dev" target="_blank">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link", { name: "Apple Developer (opens in new tab)" })
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
    expect(document.querySelector(".lq-link-visually-hidden")).toBeInTheDocument()
  })

  it('a non-"_blank" target carries no rel', () => {
    render(
      <Link href="https://liquidify.dev" target="_self">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link")
    expect(link).toHaveAttribute("target", "_self")
    expect(link).not.toHaveAttribute("rel")
  })

  it("renders no visually-hidden suffix when target is not _blank", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(document.querySelector(".lq-link-visually-hidden")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. children, onClick / onPress passthrough — no implicit preventDefault().
// ---------------------------------------------------------------------------
describe("Link — onClick / onPress", () => {
  it("fires both onClick and onPress, in order, when both are supplied", () => {
    const calls: string[] = []
    render(
      <Link href="https://liquidify.dev" onClick={() => calls.push("click")} onPress={() => calls.push("press")}>
        Apple Developer
      </Link>,
    )
    fireEvent.click(screen.getByRole("link"))
    expect(calls).toEqual(["click", "press"])
  })

  it("does not call preventDefault() internally — navigation is not implicitly swallowed", () => {
    render(
      <Link href="https://liquidify.dev" onClick={() => {}}>
        Apple Developer
      </Link>,
    )
    const event = new MouseEvent("click", { bubbles: true, cancelable: true })
    screen.getByRole("link").dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 7. className merging & ref forwarding — always an <a>.
// ---------------------------------------------------------------------------
describe("Link — className & ref", () => {
  it("merges className onto the inline anchor", () => {
    render(
      <Link href="https://liquidify.dev" className="extra">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveClass("extra")
  })

  it("merges className onto the glass anchor", () => {
    render(
      <Link href="https://liquidify.dev" variant="bordered" className="extra">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveClass("extra")
  })

  it("forwards a ref to the <a> in the inline surface", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link href="https://liquidify.dev" ref={ref}>
        Apple Developer
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    expect(ref.current?.getAttribute("href")).toBe("https://liquidify.dev")
  })

  it("forwards a ref to the <a> in the glass surface", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link href="https://liquidify.dev" variant="bordered" ref={ref}>
        Apple Developer
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
  })
})

// ---------------------------------------------------------------------------
// 8. Accessibility — no axe violations; icon-only glass without aria-label fails.
// ---------------------------------------------------------------------------
describe("Link — a11y", () => {
  it("has no axe violations on the inline surface", async () => {
    const { container } = render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no axe violations on the bordered/tinted glass surface", async () => {
    const { container } = render(
      <Link href="https://liquidify.dev" variant="bordered" tint="blue">
        Documentation
      </Link>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("an icon-only glass Link without aria-label fails an axe assertion", async () => {
    const { container } = render(
      <Link href="https://liquidify.dev" variant="bordered" leadingIcon={<Icon name="safari" />} />,
    )
    const violations = await runAxeUnit(container)
    expect(violations.length).toBeGreaterThan(0)
  })
})
