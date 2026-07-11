/**
 * Unit suite for the Link component (LQ-721).
 *
 * Link is polymorphic over its root: given an `href` it is a navigation trigger
 * — a native `<a href>` merged with the composed Button's glass via `asChild`;
 * given no `href` it is an action trigger — a native `<button>` (the shape
 * ShareLink composes for its share action). These tests cover both modes, the
 * full variant set + size axis forwarded to Button, the `leadingIcon` /
 * `trailingIcon` slots (icon-only requires `aria-label`), `disabled` semantics
 * per mode, `target="_blank"` → `rel` + visually-hidden suffix pairing, the
 * `onClick`/`onPress` passthrough, ref forwarding, and a11y.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `variant` default in link.tsx from
 * `"plain"` to `"bordered"` — the "defaults variant to plain" test goes red.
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
// 1. Navigation mode (href present) — native <a href>, never a <button>.
// ---------------------------------------------------------------------------
describe("Link — navigation mode (href present)", () => {
  it("renders a native <a href> element, not a button", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    const link = screen.getByRole("link", { name: "Apple Developer" })
    expect(link.tagName).toBe("A")
    expect(link).toHaveAttribute("href", "https://liquidify.dev")
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("renders a native <a href> on the bordered variant too", () => {
    render(
      <Link href="https://liquidify.dev" variant="bordered">
        Documentation
      </Link>,
    )
    expect(screen.getByRole("link", { name: "Documentation" }).tagName).toBe("A")
  })
})

// ---------------------------------------------------------------------------
// 2. Action mode (no href) — native <button>, the ShareLink composition shape.
// ---------------------------------------------------------------------------
describe("Link — action mode (no href)", () => {
  it("renders a native <button>, not a link, when href is omitted", () => {
    render(<Link onPress={() => {}}>Share</Link>)
    const btn = screen.getByRole("button", { name: "Share" })
    expect(btn.tagName).toBe("BUTTON")
    expect(btn).not.toHaveAttribute("href")
    expect(screen.queryByRole("link")).toBeNull()
  })

  it("fires onClick then onPress on activation", () => {
    const onClick = vi.fn()
    const onPress = vi.fn()
    render(
      <Link onClick={onClick} onPress={onPress}>
        Go
      </Link>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go" }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(onPress).toHaveBeenCalledOnce()
  })
})

// ---------------------------------------------------------------------------
// 3. Variant — default plain, full ButtonVariant set forwarded to data-variant.
// ---------------------------------------------------------------------------
describe("Link — variant", () => {
  it("defaults variant to plain via data-variant", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(screen.getByRole("link")).toHaveAttribute("data-variant", "plain")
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
  ] as const)("forwards variant='%s' to the merged anchor", (variant) => {
    render(
      <Link href="https://liquidify.dev" variant={variant}>
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-variant", variant)
  })

  it("carries Button's glass surface class on bordered", () => {
    render(
      <Link href="https://liquidify.dev" variant="bordered">
        Documentation
      </Link>,
    )
    expect(screen.getByRole("link").className).toContain("lq-button")
  })
})

// ---------------------------------------------------------------------------
// 4. Size — small · regular · large forwarded to the composed Button.
// ---------------------------------------------------------------------------
describe("Link — size", () => {
  it.each(["small", "regular", "large"] as const)("forwards size='%s' via data-size", (size) => {
    render(
      <Link href="https://liquidify.dev" size={size}>
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-size", size)
  })

  it("forwards size in action mode too", () => {
    render(
      <Link size="large" onPress={() => {}}>
        Share
      </Link>,
    )
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "large")
  })
})

// ---------------------------------------------------------------------------
// 5. Tint — forwarded verbatim to the composed Button's data-tint.
// ---------------------------------------------------------------------------
describe("Link — tint", () => {
  it("forwards tint to the merged anchor", () => {
    render(
      <Link href="https://liquidify.dev" variant="bordered" tint="red">
        Visit
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveAttribute("data-tint", "red")
  })

  it("carries no data-tint attribute when tint is omitted", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(screen.getByRole("link")).not.toHaveAttribute("data-tint")
  })
})

// ---------------------------------------------------------------------------
// 6. Icon slots — leading / trailing / icon-only, in both modes.
// ---------------------------------------------------------------------------
describe("Link — icon slots", () => {
  it("renders leadingIcon and trailingIcon inside the anchor", () => {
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
    expect(link.querySelector('[data-icon="safari"]')).not.toBeNull()
    expect(link.querySelector('[data-icon="share"]')).not.toBeNull()
  })

  it("renders an icon-only anchor named from aria-label", () => {
    render(<Link href="https://liquidify.dev" leadingIcon={<Icon name="safari" />} aria-label="Open Safari" />)
    expect(screen.getByRole("link", { name: "Open Safari" })).toBeInTheDocument()
  })

  it("renders an icon-only action trigger named from aria-label", () => {
    render(<Link leadingIcon={<Icon name="share" />} aria-label="Share" onPress={() => {}} />)
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Disabled — native on the <button>; aria-disabled + inert on the <a>.
// ---------------------------------------------------------------------------
describe("Link — disabled", () => {
  it("sets the native disabled attribute in action mode and suppresses handlers", () => {
    const onPress = vi.fn()
    render(
      <Link disabled onPress={onPress}>
        Nope
      </Link>,
    )
    const btn = screen.getByRole("button", { name: "Nope" })
    expect(btn).toBeDisabled()
    fireEvent.click(btn)
    expect(onPress).not.toHaveBeenCalled()
  })

  it("marks the anchor aria-disabled and prevents navigation + handlers in nav mode", () => {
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
// 8. target / rel — the pairing is never independently settable.
// ---------------------------------------------------------------------------
describe("Link — target & rel", () => {
  it("carries no target/rel by default (same-tab)", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    const link = screen.getByRole("link")
    expect(link).not.toHaveAttribute("target")
    expect(link).not.toHaveAttribute("rel")
  })

  it('target="_blank" auto-derives rel="noopener noreferrer"', () => {
    render(
      <Link href="https://liquidify.dev" target="_blank">
        Apple Developer
      </Link>,
    )
    const link = screen.getByRole("link", { name: /Apple Developer/ })
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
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

  it('appends a visually-hidden "(opens in new tab)" suffix folded into the accessible name', () => {
    render(
      <Link href="https://liquidify.dev" target="_blank">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link", { name: "Apple Developer (opens in new tab)" })).toBeInTheDocument()
    expect(document.querySelector(".lq-link-visually-hidden")).toBeInTheDocument()
  })

  it("renders no visually-hidden suffix when target is not _blank", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(document.querySelector(".lq-link-visually-hidden")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. children — both init shapes: string title, and an icon+text node.
// ---------------------------------------------------------------------------
describe("Link — children", () => {
  it("renders a string title", () => {
    render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(screen.getByText("Apple Developer")).toBeInTheDocument()
  })

  it("renders an icon+text node and names itself from the visible text", () => {
    render(
      <Link href="https://liquidify.dev">
        <span data-testid="glyph" aria-hidden="true" />
        Documentation
      </Link>,
    )
    expect(screen.getByTestId("glyph")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Documentation" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. onClick / onPress passthrough — no implicit preventDefault().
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
// 11. className merging & ref forwarding.
// ---------------------------------------------------------------------------
describe("Link — className & ref", () => {
  it("merges className onto the merged anchor", () => {
    render(
      <Link href="https://liquidify.dev" className="extra">
        Apple Developer
      </Link>,
    )
    expect(screen.getByRole("link")).toHaveClass("extra")
  })

  it("forwards a ref to the rendered <a> element in nav mode", () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link href="https://liquidify.dev" ref={ref}>
        Apple Developer
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    expect(ref.current?.getAttribute("href")).toBe("https://liquidify.dev")
  })

  it("forwards a ref to the rendered <button> element in action mode", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Link ref={ref} onPress={() => {}}>
        Share
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })
})

// ---------------------------------------------------------------------------
// 12. Accessibility — no axe violations by default; icon-only without
//     aria-label fails (WCAG 2.1 SC 1.1.1).
// ---------------------------------------------------------------------------
describe("Link — a11y", () => {
  it("has no axe violations with a string title", async () => {
    const { container } = render(<Link href="https://liquidify.dev">Apple Developer</Link>)
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no axe violations on the bordered/tinted surface", async () => {
    const { container } = render(
      <Link href="https://liquidify.dev" variant="bordered" tint="blue">
        Documentation
      </Link>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("an icon-only Link without aria-label fails an axe assertion", async () => {
    const { container } = render(
      <Link href="https://liquidify.dev">
        <span data-testid="glyph" aria-hidden="true" />
      </Link>,
    )
    const violations = await runAxeUnit(container)
    expect(violations.length).toBeGreaterThan(0)
  })
})
