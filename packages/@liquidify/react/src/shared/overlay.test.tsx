/**
 * Unit suite for the Overlay primitive (LQ-721).
 *
 * Overlay is the shared modal scaffold both Alert (and future centered modal
 * surfaces) build on: a portalled full-screen scrim with a single child
 * centered, an open/defaultOpen/onOpenChange controlled triad, Escape +
 * scrim-pointerdown dismissal, a modal focus trap that restores focus to the
 * invoker on close, and a `color-scheme` re-stamp so the scrim's `light-dark()`
 * scrim colour resolves outside the `<Theme>` DOM subtree.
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
import { type ReactElement, useState } from "react"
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

  it("renders the scrim + dialog panel when defaultOpen", () => {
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
  it("panel is a modal dialog", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    const panel = document.querySelector(".lq-overlay-panel")
    expect(panel).toHaveAttribute("role", "dialog")
    expect(panel).toHaveAttribute("aria-modal", "true")
    expect(panel).toHaveAttribute("tabindex", "-1")
  })

  it("scrim is aria-hidden", () => {
    render(
      <Overlay defaultOpen>
        <p>body</p>
      </Overlay>,
    )
    expect(document.querySelector(".lq-overlay-scrim")).toHaveAttribute("aria-hidden", "true")
  })

  it("forwards aria-label / aria-labelledby / aria-describedby to the panel", () => {
    render(
      <Overlay defaultOpen aria-label="Saved" aria-labelledby="t" aria-describedby="d">
        <p>body</p>
      </Overlay>,
    )
    const panel = document.querySelector(".lq-overlay-panel")
    expect(panel).toHaveAttribute("aria-label", "Saved")
    expect(panel).toHaveAttribute("aria-labelledby", "t")
    expect(panel).toHaveAttribute("aria-describedby", "d")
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

  it("Tab in the middle of the ring is left to the browser (no wrap)", () => {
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
    // Not at an edge → Overlay does not move focus.
    expect(document.activeElement).toHaveTextContent("b")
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
    expect(document.querySelector(".lq-overlay")).not.toBeInTheDocument()
  })
})
