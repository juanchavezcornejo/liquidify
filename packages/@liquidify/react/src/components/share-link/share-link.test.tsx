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
import userEvent from "@testing-library/user-event"
import type { FormEvent, MouseEvent } from "react"
import { createRef, StrictMode } from "react"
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
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
  })

  it("renders the decorative share glyph", () => {
    const { container } = render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    expect(container.querySelector('svg[data-icon="share"]')).toBeInTheDocument()
  })

  it("defaults to variant='automatic'", () => {
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", "automatic")
  })
})

// ---------------------------------------------------------------------------
// 2. Custom label + icon slots — children / leadingIcon / trailingIcon suppress
//    the default glyph.
// ---------------------------------------------------------------------------
describe("ShareLink — custom label", () => {
  it("children replace the default label and suppress the share glyph", () => {
    const { container } = render(
      <ShareLink aria-label="Send photo" item="x">
        Send photo
      </ShareLink>,
    )
    expect(screen.getByRole("button", { name: "Send photo" })).toBeInTheDocument()
    expect(container.querySelector('svg[data-icon="share"]')).not.toBeInTheDocument()
  })

  it("a supplied leadingIcon suppresses the default glyph but keeps text", () => {
    render(
      <ShareLink aria-label="Share" item="x" leadingIcon={<span data-testid="glyph" />}>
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
      <ShareLink aria-label="Send" item="x" trailingIcon={<span data-testid="trail" />}>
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
    render(<ShareLink aria-label={"Share"} item="x" variant={variant} />)
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant)
  })

  it("forwards size", () => {
    render(<ShareLink aria-label={"Share"} item="x" size="large" />)
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "large")
  })

  it("forwards tint", () => {
    render(<ShareLink aria-label={"Share"} item="x" variant="translucent" tint="red" />)
    expect(screen.getByRole("button")).toHaveAttribute("data-tint", "red")
  })

  it("forwards disabled as the native button disabled attribute", () => {
    // ShareLink composes a glass Link with no href — an ACTION — so the root is a
    // native <button>, carrying the native `disabled` attribute.
    render(<ShareLink aria-label={"Share"} item="x" disabled />)
    expect(screen.getByRole("button")).toBeDisabled()
  })

  it("forwards the ref to the rendered <button>", () => {
    // A share is an action (no href), so Link renders a native <button>.
    const ref = createRef<HTMLButtonElement>()
    render(<ShareLink aria-label={"Share"} item="x" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it("merges className onto the Button surface", () => {
    render(<ShareLink aria-label={"Share"} item="x" className="extra" />)
    expect(screen.getByRole("button")).toHaveClass("extra")
  })
})

// ---------------------------------------------------------------------------
// 4. Web Share invocation — payload shape, success, cancel, fallback.
// ---------------------------------------------------------------------------
describe("ShareLink — Web Share", () => {
  it("shares an absolute-URL item as { url }", () => {
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ url: "https://liquidify.dev" })
  })

  it("shares a non-URL item as { text }", () => {
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink aria-label={"Share"} item="hello world" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ text: "hello world" })
  })

  it("maps subject → title and message → text", () => {
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" subject="Liquidify" message="look" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ url: "https://liquidify.dev", title: "Liquidify", text: "look" })
  })

  it("a message alongside a non-URL item is appended to, not clobbering, item's text", () => {
    // item is required and has no `url` field to fall back to when it isn't a
    // URL — message must not overwrite item's content in the `text` field.
    const share = stubShare(() => Promise.resolve())
    render(<ShareLink aria-label={"Share"} item="hello world" message="look at this" />)
    fireEvent.click(screen.getByRole("button"))
    expect(share).toHaveBeenCalledWith({ text: "look at this\n\nhello world" })
  })

  it("fires onShare(item) after a successful native share", async () => {
    stubShare(() => Promise.resolve())
    const onShare = vi.fn()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />)
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onShare).toHaveBeenCalledWith("https://liquidify.dev"))
  })

  it("swallows a cancelled share (AbortError) without calling onShare", async () => {
    stubShare(() => Promise.reject(new DOMException("cancelled", "AbortError")))
    const onShare = vi.fn()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />)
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
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} onError={onError} />)
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(failure))
    expect(onShare).not.toHaveBeenCalled()
  })

  it("surfaces a non-AbortError rejection via globalThis.reportError when no onError is given", async () => {
    const failure = new Error("permission denied")
    stubShare(() => Promise.reject(failure))
    const onShare = vi.fn()
    // The documented no-`onError` fallback reports the failure to the global
    // error-reporting path instead of leaving it as an untrackable unhandled
    // promise rejection (which would non-deterministically fail the runner).
    const reportError = vi.spyOn(globalThis, "reportError").mockImplementation(() => {})
    try {
      render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />)
      fireEvent.click(screen.getByRole("button"))
      await vi.waitFor(() => expect(reportError).toHaveBeenCalledWith(failure))
      expect(onShare).not.toHaveBeenCalled()
    } finally {
      reportError.mockRestore()
    }
  })

  it("falls back to onShare(item) when navigator.share is unavailable", () => {
    clearShare()
    const onShare = vi.fn()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />)
    fireEvent.click(screen.getByRole("button"))
    expect(onShare).toHaveBeenCalledWith("https://liquidify.dev")
  })

  it("no-op (no throw) when navigator.share is unavailable and no onShare given", () => {
    clearShare()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    expect(() => fireEvent.click(screen.getByRole("button"))).not.toThrow()
  })

  it("falls back to onShare(item) when navigator itself is absent (share-link.tsx:247)", () => {
    // A non-browser (SSR-equivalent) global has no `navigator` at all; the
    // `typeof navigator === "undefined"` guard must resolve `nav` to undefined
    // and take the consumer-fallback path rather than throwing.
    const onShare = vi.fn()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />)
    vi.stubGlobal("navigator", undefined)
    try {
      fireEvent.click(screen.getByRole("button"))
    } finally {
      vi.unstubAllGlobals()
    }
    expect(onShare).toHaveBeenCalledWith("https://liquidify.dev")
  })
})

// ---------------------------------------------------------------------------
// 5. Accessibility — no axe violations in the default render.
// ---------------------------------------------------------------------------
describe("ShareLink — a11y", () => {
  it("has no axe violations", async () => {
    const { container } = render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 6. Activation convention (docs/api-conventions.md §1 / §8 callback truth).
//    onClick receives the native event once before sharing. preventDefault()
//    cancels sharing; completion remains a separate notification.
// ---------------------------------------------------------------------------
describe("ShareLink — onClick activation (charter §1)", () => {
  it("onClick fires (event-bearing) on click", () => {
    const share = stubShare(() => Promise.resolve())
    const actionClick = vi.fn()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onClick={actionClick} />)
    fireEvent.click(screen.getByRole("button"))
    expect(actionClick).toHaveBeenCalledTimes(1)
    expect(actionClick).toHaveBeenCalledWith(expect.objectContaining({ type: "click" }))
    expect(share).toHaveBeenCalledTimes(1)
  })

  it("onClick fires exactly once per interaction (single click ⇒ one call)", () => {
    stubShare(() => Promise.resolve())
    const actionClick = vi.fn()
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onClick={actionClick} />)
    fireEvent.click(screen.getByRole("button"))
    expect(actionClick).toHaveBeenCalledTimes(1)
  })

  it("composed click handlers receive the native button event", () => {
    stubShare(() => Promise.resolve())
    const order: string[] = []
    let sawButtonTarget = false
    const onClick = vi.fn((event: MouseEvent<HTMLButtonElement>) => {
      order.push("onClick")
      sawButtonTarget = event.currentTarget instanceof HTMLButtonElement
    })
    const actionClick = vi.fn(() => order.push("onClick"))
    render(
      <ShareLink
        aria-label={"Share"}
        item="https://liquidify.dev"
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
      />,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(order).toEqual(["onClick", "onClick"])
    expect(sawButtonTarget).toBe(true)
  })

  it("click cancellation stops a secondary operation and sharing", () => {
    const share = stubShare(() => Promise.resolve())
    const actionClick = vi.fn()
    const onShare = vi.fn()
    render(
      <ShareLink
        aria-label={"Share"}
        item="https://liquidify.dev"
        onClick={(event) => {
          event.preventDefault()
          if (!event.defaultPrevented) actionClick()
        }}
        onShare={onShare}
      />,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(actionClick).not.toHaveBeenCalled()
    expect(share).not.toHaveBeenCalled()
    expect(onShare).not.toHaveBeenCalled()
  })

  it("full ordering: composed click handlers → navigator.share → onShare(item) completion", async () => {
    const order: string[] = []
    stubShare(() => {
      order.push("share")
      return Promise.resolve()
    })
    const onClick = vi.fn((_event: MouseEvent<HTMLButtonElement>) => order.push("onClick"))
    const actionClick = vi.fn(() => order.push("onClick"))
    const onShare = vi.fn(() => order.push("onShare"))
    render(
      <ShareLink
        aria-label={"Share"}
        item="https://liquidify.dev"
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
        onShare={onShare}
      />,
    )
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onShare).toHaveBeenCalled())
    expect(order).toEqual(["onClick", "onClick", "share", "onShare"])
  })

  it("onShare still fires on successful native share independent of onClick (completion vs activation)", async () => {
    stubShare(() => Promise.resolve())
    const onShare = vi.fn()
    // No onClick supplied at all — onShare (completion) must still fire.
    render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />)
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onShare).toHaveBeenCalledWith("https://liquidify.dev"))
  })
})

// ---------------------------------------------------------------------------
// 7. Callback truth on disabled (charter §8 "disabling emits nothing").
// ---------------------------------------------------------------------------
describe("ShareLink — disabled emits nothing (charter §8)", () => {
  it("disabled click fires none of onClick / navigator.share / onShare", () => {
    const share = stubShare(() => Promise.resolve())
    const onClick = vi.fn()
    const actionClick = vi.fn()
    const onShare = vi.fn()
    render(
      <ShareLink
        aria-label={"Share"}
        item="https://liquidify.dev"
        disabled
        onClick={(event) => {
          onClick(event)
          if (!event.defaultPrevented) actionClick()
        }}
        onShare={onShare}
      />,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(onClick).not.toHaveBeenCalled()
    expect(actionClick).not.toHaveBeenCalled()
    expect(share).not.toHaveBeenCalled()
    expect(onShare).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 8. Ref / native (charter §4, §8 ref/native contract).
// ---------------------------------------------------------------------------
describe("ShareLink — ref / native (charter §4)", () => {
  it("ref REJECTS a ref typed to an unrelated element (compile-time)", () => {
    const divRef = createRef<HTMLDivElement>()
    // @ts-expect-error — ShareLink's ref targets HTMLButtonElement (charter §4), not HTMLDivElement.
    render(<ShareLink aria-label={"Share"} item="x" ref={divRef} />)
  })

  it("Enter/Space activate the composed <button>, and it never submits an enclosing <form>", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault())
    const actionClick = vi.fn()
    stubShare(() => Promise.resolve())
    render(
      <form onSubmit={onSubmit}>
        <ShareLink aria-label={"Share"} item="https://liquidify.dev" onClick={actionClick} />
      </form>,
    )
    const button = screen.getByRole("button")
    button.focus()
    await user.keyboard("{Enter}")
    await user.keyboard(" ")
    expect(actionClick).toHaveBeenCalledTimes(2)
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 9. Accessibility — decorative glyph lock (spec-drift finding).
// ---------------------------------------------------------------------------
describe("ShareLink — decorative glyph aria-hidden (spec lock)", () => {
  it("the default share glyph carries aria-hidden='true', so the accessible name is exactly 'Share'", () => {
    const { container } = render(<ShareLink aria-label={"Share"} item="https://liquidify.dev" />)
    const glyph = container.querySelector('svg[data-icon="share"]')
    expect(glyph).toHaveAttribute("aria-hidden", "true")
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. Teardown / async completion after unmount (charter §8/§9).
// ---------------------------------------------------------------------------
describe("ShareLink — teardown / async completion", () => {
  it("unmounting after click but before navigator.share settles does not throw and does not call onShare/onError", async () => {
    let resolveShare: () => void = () => {}
    stubShare(
      () =>
        new Promise<void>((resolve) => {
          resolveShare = resolve
        }),
    )
    const onShare = vi.fn()
    const onError = vi.fn()
    const { unmount } = render(
      <ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} onError={onError} />,
    )
    fireEvent.click(screen.getByRole("button"))
    expect(() => unmount()).not.toThrow()
    resolveShare()
    await Promise.resolve()
    await Promise.resolve()
    expect(onShare).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it("StrictMode double-mount: a single click results in exactly one navigator.share call and one onShare", async () => {
    const share = stubShare(() => Promise.resolve())
    const onShare = vi.fn()
    render(
      <StrictMode>
        <ShareLink aria-label={"Share"} item="https://liquidify.dev" onShare={onShare} />
      </StrictMode>,
    )
    fireEvent.click(screen.getByRole("button"))
    await vi.waitFor(() => expect(onShare).toHaveBeenCalledTimes(1))
    expect(share).toHaveBeenCalledTimes(1)
  })
})

it("requires an explicit accessible name for every custom share surface", () => {
  const defaultSurface = <ShareLink aria-label={"Share"} item="file.txt" />
  const customSurface = (
    <ShareLink item="file.txt" aria-label="Send file">
      Send file
    </ShareLink>
  )
  // @ts-expect-error — custom visible content requires its explicit action name.
  const missingTextLabel = <ShareLink item="file.txt">Send file</ShareLink>
  // @ts-expect-error — custom icon slots require their explicit action name.
  const missingIconLabel = <ShareLink item="file.txt" leadingIcon={<span />} />
  expect([defaultSurface, customSurface, missingTextLabel, missingIconLabel]).toHaveLength(4)
})
