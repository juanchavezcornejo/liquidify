/**
 * Unit suite for the ShareLink component (LQ-721).
 *
 * Tests are derived from spec.md — the SwiftUI `ShareLink` surface (default
 * label, custom label, icon slots), the Button prop forwarding, and the Web
 * Share behaviour (URL-vs-text payload split, success → onShare, AbortError /
 * rejection swallow, no-`navigator.share` fallback).
 *
 * Coverage targets (ADR-0002): 100% line, 85% branch.
 *
 * Mutation probe (ADR-0002): flip the `isAbsoluteUrl` return from `true` to
 * `false` — the "URL item shares as url" test goes red (payload becomes
 * `{ text }`). Verified red, then reverted; probe trailer recorded on the
 * test commit.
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
import { runAxeUnit } from "../../test-utils/axe-unit"
import { ShareLink } from "./share-link"

// Install a `navigator.share` spy returning `impl`, and restore the original
// descriptor afterwards. jsdom's navigator has no `share`, so we define it.
const stubShare = (impl: () => Promise<void>) => {
  const spy = vi.fn(impl)
  Object.defineProperty(navigator, "share", { value: spy, configurable: true, writable: true })
  return spy
}

const clearShare = () => {
  // Remove the property so the fallback branch (`nav?.share` falsy) is exercised.
  Reflect.deleteProperty(navigator as unknown as Record<string, unknown>, "share")
}

afterEach(() => {
  clearShare()
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// 1. Default label — the SwiftUI ShareLink(item:) look: share glyph + "Share".
// ---------------------------------------------------------------------------
describe("ShareLink — default label", () => {
  it("renders a button named 'Share'", () => {
    render(<ShareLink item="https://liquidify.dev" />)
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
  })

  it("renders the decorative share glyph", () => {
    const { container } = render(<ShareLink item="https://liquidify.dev" />)
    expect(container.querySelector('svg[data-icon="share"]')).toBeInTheDocument()
  })

  it("defaults to variant='automatic'", () => {
    render(<ShareLink item="https://liquidify.dev" />)
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", "automatic")
  })
})

// ---------------------------------------------------------------------------
// 2. Custom label + icon slots — children / leadingIcon / trailingIcon suppress
//    the default glyph.
// ---------------------------------------------------------------------------
describe("ShareLink — custom label", () => {
  it("children replace the default label and suppress the share glyph", () => {
    const { container } = render(<ShareLink item="x">Send photo</ShareLink>)
    expect(screen.getByRole("button", { name: "Send photo" })).toBeInTheDocument()
    expect(container.querySelector('svg[data-icon="share"]')).not.toBeInTheDocument()
  })

  it("a supplied leadingIcon suppresses the default glyph but keeps text", () => {
    render(
      <ShareLink item="x" leadingIcon={<span data-testid="glyph" />}>
        Share
      </ShareLink>,
    )
    expect(screen.getByTestId("glyph")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
  })

  it("icon-only (no children + leadingIcon + aria-label) names the button via aria-label", () => {
    render(<ShareLink item="x" leadingIcon={<span data-testid="glyph" />} aria-label="Share" />)
    const button = screen.getByRole("button", { name: "Share" })
    expect(button).toBeInTheDocument()
    expect(button).toHaveTextContent("")
  })

  it("forwards a trailingIcon", () => {
    render(
      <ShareLink item="x" trailingIcon={<span data-testid="trail" />}>
        Send
      </ShareLink>,
    )
    expect(screen.getByTestId("trail")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Prop forwarding to Button — variant / size / tint / disabled / ref.
// ---------------------------------------------------------------------------
describe("ShareLink — Button prop forwarding", () => {
  it.each(["glass", "glassProminent", "translucent", "bordered"] as const)("forwards variant='%s'", (variant) => {
    render(<ShareLink item="x" variant={variant} />)
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant)
  })

  it("forwards size", () => {
    render(<ShareLink item="x" size="large" />)
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "large")
  })

  it("forwards tint", () => {
    render(<ShareLink item="x" variant="translucent" tint="red" />)
    expect(screen.getByRole("button")).toHaveAttribute("data-tint", "red")
  })

  it("forwards disabled as the native button disabled attribute", () => {
    // ShareLink composes a glass Link with no href — an ACTION — so the root is a
    // native <button>, carrying the native `disabled` attribute.
    render(<ShareLink item="x" disabled />)
    expect(screen.getByRole("button")).toBeDisabled()
  })

  it("forwards the ref to the rendered <button>", () => {
    // A share is an action (no href), so Link renders a native <button>.
    const ref = createRef<HTMLButtonElement>()
    render(<ShareLink item="x" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it("merges className onto the Button surface", () => {
    render(<ShareLink item="x" className="extra" />)
    expect(screen.getByRole("button")).toHaveClass("extra")
  })
})

// ---------------------------------------------------------------------------
// 4. Web Share invocation — payload shape, success, cancel, fallback.
// ---------------------------------------------------------------------------
describe("ShareLink — Web Share", () => {
  it("shares an absolute-URL item as { url }", () => {
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink item="https://liquidify.dev" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ url: "https://liquidify.dev" })
  })

  it("shares a non-URL item as { text }", () => {
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink item="hello world" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ text: "hello world" })
  })

  it("maps subject → title and message → text", () => {
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink item="https://liquidify.dev" subject="Liquidify" message="look" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ url: "https://liquidify.dev", title: "Liquidify", text: "look" })
  })

  it("a message alongside a non-URL item is appended to, not clobbering, item's text", () => {
    // item is required and has no `url` field to fall back to when it isn't a
    // URL — message must not overwrite item's content in the `text` field.
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink item="hello world" message="look at this" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ text: "look at this\n\nhello world" })
  })

  it("fires onShare(item) after a successful native share", async () => {
    stubShare(() => Promise.resolve())
    const onShare = vi.fn()
    render(<ShareLink item="https://liquidify.dev" onShare={onShare} />)
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onShare).toHaveBeenCalledWith("https://liquidify.dev"))
  })

  it("swallows a cancelled share (AbortError) without calling onShare", async () => {
    stubShare(() => Promise.reject(new DOMException("cancelled", "AbortError")))
    const onShare = vi.fn()
    render(<ShareLink item="https://liquidify.dev" onShare={onShare} />)
    fireEvent.click(screen.getByRole("button"))
    // Let the rejected promise settle; onShare must NOT fire.
    await Promise.resolve()
    await Promise.resolve()
    expect(onShare).not.toHaveBeenCalled()
  })

  it("surfaces a non-AbortError rejection via onError, without calling onShare", async () => {
    const failure = new Error("permission denied")
    stubShare(() => Promise.reject(failure))
    const onShare = vi.fn()
    const onError = vi.fn()
    render(<ShareLink item="https://liquidify.dev" onShare={onShare} onError={onError} />)
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(failure))
    expect(onShare).not.toHaveBeenCalled()
  })

  it("rethrows a non-AbortError rejection as an unhandled rejection when no onError is given", async () => {
    const failure = new Error("permission denied")
    stubShare(() => Promise.reject(failure))
    const onShare = vi.fn()
    const seen: unknown[] = []
    const onUnhandled = (reason: unknown) => seen.push(reason)
    process.on("unhandledRejection", onUnhandled)
    try {
      render(<ShareLink item="https://liquidify.dev" onShare={onShare} />)
      fireEvent.click(screen.getByRole("button"))
      await vi.waitFor(() => expect(seen).toContain(failure))
      expect(onShare).not.toHaveBeenCalled()
    } finally {
      process.off("unhandledRejection", onUnhandled)
    }
  })

  it("falls back to onShare(item) when navigator.share is unavailable", () => {
    clearShare()
    const onShare = vi.fn()
    render(<ShareLink item="https://liquidify.dev" onShare={onShare} />)
    fireEvent.click(screen.getByRole("button"))
    expect(onShare).toHaveBeenCalledWith("https://liquidify.dev")
  })

  it("no-op (no throw) when navigator.share is unavailable and no onShare given", () => {
    clearShare()
    render(<ShareLink item="https://liquidify.dev" />)
    expect(() => fireEvent.click(screen.getByRole("button"))).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 5. Accessibility — no axe violations in the default render.
// ---------------------------------------------------------------------------
describe("ShareLink — a11y", () => {
  it("has no axe violations", async () => {
    const { container } = render(<ShareLink item="https://liquidify.dev" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})
