/**
 * Unit suite for the Overlay primitive (LQ-721).
 *
 * Overlay is the shared presentation + behaviour scaffold both Alert (and
 * future centered modal surfaces) build on: a portalled full-screen scrim with
 * a single child centered, an open/defaultOpen/onOpenChange controlled triad,
 * Escape + scrim-pointerdown dismissal, a modal focus trap that restores focus
 * to the invoker on close, and a `color-scheme` re-stamp so the scrim's
 * `light-dark()` scrim colour resolves outside the `<Theme>` DOM subtree.
 *
 * The WAI-ARIA dialog contract (`role="dialog"`, `aria-modal`, `aria-label*`)
 * lives on the composed {@link Modal} card, NOT on Overlay's content host — see
 * `modal.test.tsx`. Overlay's panel is a semantics-free focus/trap region.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `if (dismissible)` guard in
 * `requestClose` (always close) — the "dismissible=false ignores Escape"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { Theme } from "@liquidify/glass"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { type ReactElement, StrictMode, useState } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Overlay } from "./overlay"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Open / closed rendering
// ---------------------------------------------------------------------------
describe("Overlay — open/closed rendering", () => {
  it("renders nothing when closed (defaultOpen omitted)", () => {
    render(
      <Overlay>
        <p>body</p>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })

  it("renders the scrim + content panel when defaultOpen", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay-scrim")).toBeInTheDocument()
    expect(document.querySelector(".lq-overlay-panel")).toBeInTheDocument()
  })

  it("portals into document.body", () => {
    const { container } = render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    // Nothing in the component's own container — it all lives in body.
    expect(container.querySelector(".lq-overlay")).not.toBeInTheDocument()
    expect(document.body.querySelector(".lq-overlay")).toBeInTheDocument()
  })

  it("renders its children inside the panel", () => {
    render(
      <Overlay defaultOpen>
        <p>hello body</p>
      </Overlay>,
    )
    const panel = document.querySelector(".lq-overlay-panel")
    expect(panel).toHaveTextContent("hello body")
  })

  it("marks the open root data-state='open'", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay")).toHaveAttribute("data-state", "open")
  })

  it("merges a custom className onto the root", () => {
    render(
      <Overlay defaultOpen className="my-overlay">
        <p>body</p>
      </Overlay>,
    )
    const root = document.querySelector(".lq-overlay")
    expect(root).toHaveClass("lq-overlay")
    expect(root).toHaveClass("my-overlay")
  })
})

// ---------------------------------------------------------------------------
// 2. Accessibility surface
// ---------------------------------------------------------------------------
describe("Overlay — a11y", () => {
  it("panel is a semantics-free focus host (no dialog role; the Modal card owns that)", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    const panel = document.querySelector(".lq-overlay-panel")
    expect(panel).toHaveAttribute("tabindex", "-1")
    expect(panel).not.toHaveAttribute("role")
    expect(panel).not.toHaveAttribute("aria-modal")
  })

  it("scrim is aria-hidden", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay-scrim")).toHaveAttribute("aria-hidden", "true")
  })
})

// ---------------------------------------------------------------------------
// 3. Controlled / uncontrolled open state
// ---------------------------------------------------------------------------
describe("Overlay — controlled/uncontrolled", () => {
  it("uncontrolled: Escape actually closes (internal state)", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Escape" })
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })

  it("uncontrolled: fires onOpenChange(false) on Escape", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen onOpenChange={onOpenChange}>
        <p>body</p>
      </Overlay>,
    )
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("controlled: Escape fires onOpenChange but the parent owns visibility", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay open onOpenChange={onOpenChange}>
        <p>body</p>
      </Overlay>,
    )
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open prop is still true → still rendered.
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()
  })

  it("works without an onOpenChange handler", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    expect(() => fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Escape" })).not.toThrow()
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Dismissal paths
// ---------------------------------------------------------------------------
describe("Overlay — dismissal", () => {
  it("scrim pointer-down closes", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen onOpenChange={onOpenChange}>
        <p>body</p>
      </Overlay>,
    )
    fireEvent.pointerDown(document.querySelector(".lq-overlay-scrim") as Element)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })

  it("pointer-down inside the panel does NOT close", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen onOpenChange={onOpenChange}>
        <button type="button">inside</button>
      </Overlay>,
    )
    fireEvent.pointerDown(document.querySelector(".lq-overlay-panel") as Element)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()
  })

  it("dismissible={false} ignores Escape", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen dismissible={false} onOpenChange={onOpenChange}>
        <p>body</p>
      </Overlay>,
    )
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()
  })

  it("dismissible={false} ignores scrim pointer-down", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen dismissible={false} onOpenChange={onOpenChange}>
        <p>body</p>
      </Overlay>,
    )
    fireEvent.pointerDown(document.querySelector(".lq-overlay-scrim") as Element)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("a non-dismiss key (not Escape/Tab) is ignored", () => {
    const onOpenChange = vi.fn()
    render(
      <Overlay defaultOpen onOpenChange={onOpenChange}>
        <button type="button">inside</button>
      </Overlay>,
    )
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "a" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Focus management
// ---------------------------------------------------------------------------
describe("Overlay — focus", () => {
  it("moves focus to the first focusable child on open", () => {
    render(
      <Overlay defaultOpen>
        <button type="button">first</button>
        <button type="button">second</button>
      </Overlay>,
    )
    expect(document.activeElement).toHaveTextContent("first")
  })

  it("focuses the panel itself when there is no focusable child", () => {
    render(
      <Overlay defaultOpen>
        <p>just text</p>
      </Overlay>,
    )
    expect(document.activeElement).toBe(document.querySelector(".lq-overlay-panel"))
  })

  it("restores focus to the invoker on close", () => {
    const outside = document.createElement("button")
    outside.textContent = "invoker"
    document.body.appendChild(outside)
    outside.focus()

    const { rerender } = render(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    rerender(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(document.activeElement).toHaveTextContent("inside")

    rerender(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })
})

// ---------------------------------------------------------------------------
// 6. Focus trap (Tab cycling)
// ---------------------------------------------------------------------------
describe("Overlay — focus trap", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  const TwoButtons = (): ReactElement => (
    <Overlay defaultOpen>
      <button type="button">first</button>
      <button type="button">last</button>
    </Overlay>
  )

  it("Tab on the last focusable wraps to the first", () => {
    render(<TwoButtons />)
    const last = document.body.querySelector("button:last-of-type") as HTMLElement
    last.focus()
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Tab" })
    expect(document.activeElement).toHaveTextContent("first")
  })

  it("Shift+Tab on the first focusable wraps to the last", () => {
    render(<TwoButtons />)
    const first = document.body.querySelector("button") as HTMLElement
    first.focus()
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Tab", shiftKey: true })
    expect(document.activeElement).toHaveTextContent("last")
  })

  it("Tab in the middle of the ring advances without relying on browser defaults", () => {
    render(
      <Overlay defaultOpen>
        <button type="button">a</button>
        <button type="button">b</button>
        <button type="button">c</button>
      </Overlay>,
    )
    const b = document.body.querySelectorAll("button")[1] as HTMLElement
    b.focus()
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Tab" })
    // jsdom has no native Tab action, matching browsers that skip these controls.
    expect(document.activeElement).toHaveTextContent("c")
  })

  it("Tab with no focusable children keeps focus on the panel", () => {
    render(
      <Overlay defaultOpen>
        <p>just text</p>
      </Overlay>,
    )
    const panel = document.querySelector(".lq-overlay-panel")
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Tab" })
    expect(document.activeElement).toBe(panel)
  })
})

// ---------------------------------------------------------------------------
// 6b. Background inert (modal "hide others")
// ---------------------------------------------------------------------------
describe("Overlay — background inert", () => {
  it("makes background siblings inert + aria-hidden while open, restoring on close", () => {
    const bg = document.createElement("div")
    bg.textContent = "background"
    document.body.appendChild(bg)

    const { rerender } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    // The portal root itself is NOT inert.
    expect(document.querySelector(".lq-overlay")).not.toHaveAttribute("inert")

    rerender(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
    bg.remove()
  })
})

// ---------------------------------------------------------------------------
// 6c. Hide-others isolation — reference-counted, snapshot-restoring
//     (audit §5 P0.B5 / §16.10: the failing nested-overlay/pre-inert suite is
//     written FIRST and is the permanent regression guard for the manager).
// ---------------------------------------------------------------------------
describe("Overlay — hide-others isolation (P0.B5)", () => {
  /** Append a plain background div to <body>; caller removes it. */
  const addBackground = (): HTMLElement => {
    const bg = document.createElement("div")
    bg.textContent = "background"
    document.body.appendChild(bg)
    return bg
  }

  /** Two sibling overlays portalled to body, individually switchable. */
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  const Stack = ({ a, b }: { readonly a: boolean; readonly b: boolean }): ReactElement => (
    <>
      <Overlay open={a} className="ov-a">
        <button type="button">a</button>
      </Overlay>
      <Overlay open={b} className="ov-b">
        <button type="button">b</button>
      </Overlay>
    </>
  )

  it("a body child already inert + aria-hidden before open keeps BOTH after close", () => {
    const bg = addBackground()
    bg.setAttribute("inert", "")
    bg.setAttribute("aria-hidden", "true")

    const { rerender } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    rerender(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    // The overlay never owned these attributes — closing must not strip them.
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    bg.remove()
  })

  it("a pre-existing aria-hidden='false' is restored to 'false', not removed", () => {
    const bg = addBackground()
    bg.setAttribute("aria-hidden", "false")

    const { rerender } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    rerender(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(bg).toHaveAttribute("aria-hidden", "false")
    expect(bg).not.toHaveAttribute("inert")
    bg.remove()
  })

  it("stacked overlays: closing the top one keeps the background hidden for the bottom", () => {
    const bg = addBackground()
    const { rerender } = render(<Stack a b={false} />)
    rerender(<Stack a b />)
    expect(bg).toHaveAttribute("inert")

    // Close the top (b) — the bottom (a) is still open, so the page must stay hidden.
    rerender(<Stack a b={false} />)
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    expect(document.querySelector(".ov-a")).not.toHaveAttribute("inert")

    // Final owner releases — everything restored.
    rerender(<Stack a={false} b={false} />)
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
    bg.remove()
  })

  it("stacked overlays: closing the bottom one first keeps the background hidden for the top", () => {
    const bg = addBackground()
    const { rerender } = render(<Stack a b={false} />)
    rerender(<Stack a b />)

    // Close the bottom (a) while the top (b) stays open.
    rerender(<Stack a={false} b />)
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    expect(document.querySelector(".ov-b")).not.toHaveAttribute("inert")

    rerender(<Stack a={false} b={false} />)
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
    bg.remove()
  })

  it("an overlay's own portal root is never stamped inert by another overlay", () => {
    const bg = addBackground()
    const { rerender } = render(<Stack a b={false} />)
    rerender(<Stack a b />)
    // Both roots are live overlay owners — neither may be inert (overlay.tsx:191
    // stamped the other overlay's root before the manager existed).
    expect(document.querySelector(".ov-a")).not.toHaveAttribute("inert")
    expect(document.querySelector(".ov-a")).not.toHaveAttribute("aria-hidden")
    expect(document.querySelector(".ov-b")).not.toHaveAttribute("inert")
    expect(document.querySelector(".ov-b")).not.toHaveAttribute("aria-hidden")
    rerender(<Stack a={false} b={false} />)
    bg.remove()
  })

  it("nested-in-JSX overlays: closing the inner one keeps the page hidden for the outer", () => {
    const bg = addBackground()
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Nested = ({ inner }: { readonly inner: boolean }): ReactElement => (
      <Overlay open className="ov-outer">
        <button type="button">outer</button>
        <Overlay open={inner} className="ov-inner">
          <button type="button">inner</button>
        </Overlay>
      </Overlay>
    )
    const { rerender } = render(<Nested inner={false} />)
    rerender(<Nested inner />)
    expect(bg).toHaveAttribute("inert")
    expect(document.querySelector(".ov-outer")).not.toHaveAttribute("inert")

    rerender(<Nested inner={false} />)
    // The outer overlay is still open — its isolation must survive the inner close.
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    expect(document.querySelector(".ov-outer")).not.toHaveAttribute("inert")
    bg.remove()
  })

  it("StrictMode: a pre-hidden child survives a full open/close cycle", () => {
    const bg = addBackground()
    bg.setAttribute("inert", "")
    bg.setAttribute("aria-hidden", "true")

    const { rerender } = render(
      <StrictMode>
        <Overlay open>
          <button type="button">inside</button>
        </Overlay>
      </StrictMode>,
    )
    expect(bg).toHaveAttribute("inert")
    rerender(
      <StrictMode>
        <Overlay open={false}>
          <button type="button">inside</button>
        </Overlay>
      </StrictMode>,
    )
    // StrictMode double-invokes effects — the snapshot must not capture the
    // overlay's own stamp as "pre-existing".
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    bg.remove()
  })

  it("StrictMode: a clean child is hidden while open and fully restored on close", () => {
    const bg = addBackground()
    const { rerender } = render(
      <StrictMode>
        <Overlay open>
          <button type="button">inside</button>
        </Overlay>
      </StrictMode>,
    )
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    rerender(
      <StrictMode>
        <Overlay open={false}>
          <button type="button">inside</button>
        </Overlay>
      </StrictMode>,
    )
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
    bg.remove()
  })

  it("unmounting an open overlay (portal removed mid-lifetime) restores a pre-hidden child exactly", () => {
    const bg = addBackground()
    bg.setAttribute("inert", "")

    const { unmount } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    unmount()
    expect(bg).toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
    bg.remove()
  })

  it("a background element removed from the DOM while open does not break close", () => {
    const bg = addBackground()
    const { rerender } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(bg).toHaveAttribute("inert")
    bg.remove()
    expect(() =>
      rerender(
        <Overlay open={false}>
          <button type="button">inside</button>
        </Overlay>,
      ),
    ).not.toThrow()
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })

  it("an element mounted mid-lifetime and hidden only by a later overlay does not lose the shared background's isolation on that overlay's close", () => {
    const bg = addBackground()
    const { rerender } = render(<Stack a b={false} />)
    // `late` mounts while a is already open; opening b reconciles both owners.
    const late = document.createElement("div")
    late.textContent = "late"
    document.body.appendChild(late)

    rerender(<Stack a b />)
    expect(late).toHaveAttribute("inert")

    rerender(<Stack a b={false} />)
    // b's release must not strip a's ownership of the shared background.
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
    // `late` now belongs to every remaining owner after reconciliation, so it
    // stays isolated while a remains modal.
    expect(late).toHaveAttribute("inert")
    expect(late).toHaveAttribute("aria-hidden", "true")

    rerender(<Stack a={false} b={false} />)
    expect(bg).not.toHaveAttribute("inert")
    late.remove()
    bg.remove()
  })
})

// ---------------------------------------------------------------------------
// 7. Theme color-scheme re-stamp (portal escapes the <Theme> subtree)
// ---------------------------------------------------------------------------
describe("Overlay — theme re-stamp", () => {
  it("stamps the enclosing <Theme> scheme on the portalled root", () => {
    render(
      <Theme type="dark">
        <Overlay defaultOpen>
          <p>body</p>
        </Overlay>
      </Theme>,
    )
    expect((document.querySelector(".lq-overlay") as HTMLElement).style.colorScheme).toBe("dark")
  })

  it("maps a system Theme to 'light dark'", () => {
    render(
      <Theme type="system">
        <Overlay defaultOpen>
          <p>body</p>
        </Overlay>
      </Theme>,
    )
    expect((document.querySelector(".lq-overlay") as HTMLElement).style.colorScheme).toBe("light dark")
  })

  it("sets no color-scheme when there is no enclosing <Theme>", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    expect((document.querySelector(".lq-overlay") as HTMLElement).style.colorScheme).toBe("")
  })
})

// ---------------------------------------------------------------------------
// 8. Controlled open prop drives mount/unmount
// ---------------------------------------------------------------------------
describe("Overlay — controlled open prop", () => {
  it("mounts when open flips false→true and unmounts on true→false", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Harness = (): ReactElement => {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            open
          </button>
          <Overlay open={open} onOpenChange={setOpen}>
            <button type="button">inside</button>
          </Overlay>
        </>
      )
    }
    render(<Harness />)
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
    fireEvent.click(document.body.querySelector("button") as Element)
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()
    fireEvent.keyDown(document.querySelector(".lq-overlay") as Element, { key: "Escape" })
    // jsdom has no matchMedia → the synchronous-unmount path (no exit animation).
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. Exit animation (stays mounted while data-state="closed" animates out)
// ---------------------------------------------------------------------------
describe("Overlay — exit animation", () => {
  // Where matchMedia exists AND reduced-motion is off, close is deferred: the
  // node renders data-state="closed" (the exit keyframes) and unmounts only on
  // the panel's animationend.
  const stubMatchMedia = (prefersReduced: boolean): void => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: prefersReduced,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia
  }

  afterEach(() => {
    // Restore jsdom's default (no matchMedia) so the other suites keep taking
    // the synchronous-unmount path.
    window.matchMedia = undefined as unknown as typeof window.matchMedia
  })

  it("keeps the node mounted as data-state='closed' until the panel's animationend, then unmounts", () => {
    stubMatchMedia(false)
    const { rerender } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay")).toHaveAttribute("data-state", "open")

    const originalOverlay = document.querySelector(".lq-overlay")
    const originalButton = document.querySelector(".lq-overlay button")

    rerender(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    const overlay = document.querySelector(".lq-overlay")
    expect(overlay).toBe(originalOverlay)
    expect(overlay?.querySelector("button")).toBe(originalButton)
    expect(overlay).toBeInTheDocument()
    expect(overlay).toHaveAttribute("data-state", "closed")

    // A child's animation ending must NOT unmount (guarded on e.target === panel).
    fireEvent.animationEnd(document.body.querySelector("button") as Element)
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()

    // The panel's own animation ending unmounts it.
    fireEvent.animationEnd(document.querySelector(".lq-overlay-panel") as Element)
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })

  it("prefers-reduced-motion unmounts immediately (no exit animation to await)", () => {
    stubMatchMedia(true)
    const { rerender } = render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    rerender(
      <Overlay open={false}>
        <button type="button">inside</button>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })

  it("ignores the enter animation's animationend while still open", () => {
    stubMatchMedia(false)
    render(
      <Overlay open>
        <button type="button">inside</button>
      </Overlay>,
    )
    fireEvent.animationEnd(document.querySelector(".lq-overlay-panel") as Element)
    expect(document.querySelector(".lq-overlay")).toBeInTheDocument()
  })
})

describe("Overlay — navigation and nested ownership", () => {
  it("excludes inert and hidden screen controls from the focus ring", () => {
    render(
      <Overlay defaultOpen>
        <button type="button">First</button>
        <div inert>
          <button type="button">Inactive</button>
        </div>
        <button type="button">Last</button>
        <div aria-hidden="true">
          <button type="button">Hidden</button>
        </div>
      </Overlay>,
    )
    const buttons = Array.from(document.querySelectorAll("button"))
    buttons[2]?.focus()
    fireEvent.keyDown(document, { key: "Tab" })
    expect(buttons[0]).toHaveFocus()
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true })
    expect(buttons[2]).toHaveFocus()
  })
  it("dismisses only the frontmost overlay on Escape or outside pointer", () => {
    const outer = vi.fn(),
      inner = vi.fn()
    render(
      <Overlay open onOpenChange={outer}>
        <button type="button">Outer</button>
        <Overlay open onOpenChange={inner}>
          <button type="button">Inner</button>
        </Overlay>
      </Overlay>,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(inner).toHaveBeenCalledWith(false)
    expect(outer).not.toHaveBeenCalled()
    inner.mockClear()
    fireEvent.pointerDown(document.body)
    expect(inner).toHaveBeenCalledWith(false)
    expect(outer).not.toHaveBeenCalled()
  })
})

it("contains repeated forward and reverse traversal while skipping unavailable controls", () => {
  const { container } = render(
    <Overlay defaultOpen>
      <div role="dialog" aria-label="Navigation">
        {/* biome-ignore lint/a11y/noPositiveTabindex: Verifies native positive-tabindex ordering supplied by a consumer. */}
        <button type="button" tabIndex={2}>
          Second priority
        </button>
        {/* biome-ignore lint/a11y/noPositiveTabindex: Verifies native positive-tabindex ordering supplied by a consumer. */}
        <button type="button" tabIndex={1}>
          First priority
        </button>
        <button type="button" disabled>
          Disabled
        </button>
        <button type="button" tabIndex={-1}>
          Programmatic only
        </button>
        <div hidden>
          <button type="button">Hidden</button>
        </div>
        <div aria-hidden="true">
          <button type="button">Inactive</button>
        </div>
        <button type="button">Ordinary</button>
        <input type="radio" name="choice" aria-label="First choice" />
        <input type="radio" name="choice" aria-label="Selected choice" defaultChecked />
      </div>
    </Overlay>,
  )
  const dialog = document.querySelector('[role="dialog"]') as HTMLElement
  const allowed = ["First priority", "Second priority", "Ordinary", "Selected choice"]
  for (const backwards of [false, true]) {
    for (let index = 0; index < 30; index++) {
      const event = new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: backwards,
        bubbles: true,
        cancelable: true,
      })
      document.activeElement?.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(dialog.contains(document.activeElement)).toBe(true)
      const active = document.activeElement as HTMLElement
      expect(allowed).toContain(active.getAttribute("aria-label") ?? active.textContent)
    }
  }
  expect(container).not.toContainElement(document.querySelector(".lq-overlay"))
  expect(container.querySelector("[data-lq-overlay-owner]")).toHaveAttribute("hidden")
  expect(container.children).toHaveLength(1)
})

it("keeps contenteditable and disclosure summaries in the native focus sequence", () => {
  render(
    <Overlay defaultOpen>
      <button type="button">Start</button>
      {/* biome-ignore lint/a11y/useSemanticElements: Exercises a rich editor host rather than a text input. */}
      {/* biome-ignore lint/a11y/useFocusableInteractive: Native contenteditable hosts are sequentially focusable without tabindex. */}
      <div role="textbox" contentEditable suppressContentEditableWarning aria-label="Editor">
        Edit here
        <div contentEditable suppressContentEditableWarning>
          Nested editor
        </div>
      </div>
      <details>
        <summary>Details</summary>
        <button type="button">Closed detail action</button>
      </details>
      <button type="button">End</button>
    </Overlay>,
  )
  const editor = document.querySelector('[aria-label="Editor"]') as HTMLElement
  const summary = document.querySelector("summary") as HTMLElement
  fireEvent.keyDown(document, { key: "Tab" })
  expect(editor).toHaveFocus()
  fireEvent.keyDown(document, { key: "Tab" })
  expect(summary).toHaveFocus()
  fireEvent.keyDown(document, { key: "Tab" })
  expect(document.activeElement).toHaveTextContent("End")
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true })
  expect(summary).toHaveFocus()
})

it.each(["audio", "video", "iframe", "object", "embed"] as const)(
  "includes the native %s host in sequential focus",
  (tag) => {
    const host = document.createElement(tag)
    if (tag === "audio" || tag === "video") host.setAttribute("controls", "")
    // Media internals and frame documents are browser-owned; jsdom can verify
    // that the trap reaches the host without trying to emulate their controls.
    const focus = vi.spyOn(host, "focus").mockImplementation(() => {})
    const { unmount } = render(
      <Overlay defaultOpen>
        <button type="button">Start</button>
        <div data-native-host />
        <button type="button">End</button>
      </Overlay>,
    )
    document.querySelector("[data-native-host]")?.append(host)
    fireEvent.keyDown(document, { key: "Tab" })
    expect(focus).toHaveBeenCalledOnce()
    expect(document.activeElement).toHaveTextContent("End")
    unmount()
  },
)

it("lets a descendant consume Escape without dismissing either overlay", () => {
  const outer = vi.fn(),
    inner = vi.fn()
  render(
    <Overlay open onOpenChange={outer}>
      <Overlay open onOpenChange={inner}>
        <input
          aria-label="Draft"
          onKeyDown={(event) => {
            if (event.key === "Escape") event.preventDefault()
          }}
        />
      </Overlay>
    </Overlay>,
  )
  fireEvent.keyDown(document.querySelector("input") as HTMLInputElement, { key: "Escape" })
  expect(inner).not.toHaveBeenCalled()
  expect(outer).not.toHaveBeenCalled()
})

it("skips controls hidden by ancestor CSS and non-primary summaries", () => {
  const stylesheet = document.createElement("style")
  stylesheet.textContent = ".test-hidden-ancestor { display: none; }"
  document.head.append(stylesheet)
  try {
    render(
      <Overlay defaultOpen>
        <button type="button">Start</button>
        <div className="test-hidden-ancestor">
          <button type="button">CSS hidden</button>
        </div>
        <details open>
          <summary>Primary summary</summary>
          <summary>Secondary summary</summary>
        </details>
        <button type="button">End</button>
      </Overlay>,
    )
    fireEvent.keyDown(document, { key: "Tab" })
    expect(document.activeElement).toHaveTextContent("Primary summary")
    fireEvent.keyDown(document, { key: "Tab" })
    expect(document.activeElement).toHaveTextContent("End")
  } finally {
    stylesheet.remove()
  }
})

it("retains focus on the modal panel when every media host rejects focus", () => {
  render(
    <Overlay defaultOpen>
      <div data-unloaded-media />
    </Overlay>,
  )
  const host = document.createElement("object")
  const focus = vi.spyOn(host, "focus").mockImplementation(() => {})
  document.querySelector("[data-unloaded-media]")?.append(host)
  fireEvent.keyDown(document, { key: "Tab" })
  expect(focus).toHaveBeenCalledOnce()
  expect(document.querySelector(".lq-overlay-panel")).toHaveFocus()
})

it("emits open content inline during server rendering without a document portal", () => {
  const html = renderToString(
    <Overlay open>
      <p>Server dialog content</p>
    </Overlay>,
  )
  expect(html).toContain("Server dialog content")
  expect(html).toContain("lq-overlay-panel")
  expect(document.querySelector(".lq-overlay")).toBeNull()
})
