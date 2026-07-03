/**
 * Unit suite for the ContextMenu component (LQ-721).
 *
 * ContextMenu is the anchored, scrim-backed action menu — the web analogue of
 * SwiftUI `.contextMenu` / UIKit `UIContextMenuInteraction`. It composes the
 * `Popup` primitive (portal, anchoring, dismissal, ARIA) with its own
 * full-screen scrim, the source lift/scale (`data-state="armed"|"open"`,
 * driven by `useLongPress`), and an optional `preview` swap.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `setOpen(false)` after an item's
 * `onPress` (leave the menu open) — the "pressing an item closes the menu"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { ContextMenu, type ContextMenuItem } from "./context-menu"

afterEach(() => {
  cleanup()
})

const source = <button type="button">Message bubble</button>

const ITEMS: ContextMenuItem[] = [{ label: "Copy" }, { label: "Share" }, { label: "Delete", role: "destructive" }]

// jsdom's PointerEvent constructor drops `clientX`/`clientY` from the init
// dict (mirrors slider.test.tsx / long-press.test.tsx). Construct the event
// and pin the coordinates as own properties before dispatch.
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"
const firePointer = (el: Element, kind: Pointer, init: { clientX?: number; clientY?: number } = {}): void => {
  const ev = createEvent[kind](el, { pointerId: 1 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  if (init.clientY !== undefined) Object.defineProperty(ev, "clientY", { value: init.clientY })
  fireEvent(el, ev)
}

// ---------------------------------------------------------------------------
// 1. Closed rendering
// ---------------------------------------------------------------------------
describe("ContextMenu — closed", () => {
  it("renders the source and no menu/scrim while closed", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-context-menu-scrim")).not.toBeInTheDocument()
  })

  it("the closed source carries no data-state", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    expect(document.querySelector(".lq-context-menu-source")).not.toHaveAttribute("data-state")
  })

  it("advertises aria-haspopup=menu and aria-expanded=false on the source", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    const wrapper = document.querySelector(".lq-context-menu-source") as HTMLElement
    expect(wrapper).toHaveAttribute("aria-haspopup", "menu")
    expect(wrapper).toHaveAttribute("aria-expanded", "false")
  })
})

// ---------------------------------------------------------------------------
// 2. Open gestures
// ---------------------------------------------------------------------------
describe("ContextMenu — open gestures", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("a long-press hold arms then opens the menu", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    const wrapper = document.querySelector(".lq-context-menu-source") as HTMLElement
    firePointer(wrapper, "pointerDown", { clientX: 0, clientY: 0 })
    expect(wrapper).toHaveAttribute("data-state", "armed")
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(500))
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(wrapper).toHaveAttribute("data-state", "open")
  })

  it("a hold cancelled by movement past the deadzone does not open the menu", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    const wrapper = document.querySelector(".lq-context-menu-source") as HTMLElement
    firePointer(wrapper, "pointerDown", { clientX: 0, clientY: 0 })
    firePointer(wrapper, "pointerMove", { clientX: 50, clientY: 0 })
    expect(wrapper).not.toHaveAttribute("data-state")
    act(() => vi.advanceTimersByTime(500))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("contextmenu (right-click) opens the menu immediately, preventing the native menu", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    const wrapper = document.querySelector(".lq-context-menu-source") as HTMLElement
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    const preventDefault = vi.spyOn(event, "preventDefault")
    fireEvent(wrapper, event)
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it.each(["Enter", " ", "ContextMenu"])("keyboard '%s' opens the menu immediately", (key) => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    const wrapper = document.querySelector(".lq-context-menu-source") as HTMLElement
    fireEvent.keyDown(wrapper, { key })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("a plain click on the source does not open the menu", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    fireEvent.click(screen.getByRole("button", { name: "Message bubble" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Scrim
// ---------------------------------------------------------------------------
describe("ContextMenu — scrim", () => {
  it("renders an aria-hidden full-screen scrim while open", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const scrim = document.querySelector(".lq-context-menu-scrim")
    expect(scrim).toBeInTheDocument()
    expect(scrim).toHaveAttribute("aria-hidden", "true")
  })

  it("a pointer-down on the scrim dismisses and fires onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    render(
      <ContextMenu items={ITEMS} defaultOpen onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    fireEvent.pointerDown(document.querySelector(".lq-context-menu-scrim") as Element)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Preview swap
// ---------------------------------------------------------------------------
describe("ContextMenu — preview", () => {
  it("swaps the source for preview() while open, and reverts on close", () => {
    const { rerender } = render(
      <ContextMenu items={ITEMS} preview={() => <div data-testid="preview">Big preview</div>} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByTestId("preview")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Message bubble" })).not.toBeInTheDocument()

    rerender(
      <ContextMenu items={ITEMS} preview={() => <div data-testid="preview">Big preview</div>} open={false}>
        {source}
      </ContextMenu>,
    )
    expect(screen.queryByTestId("preview")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
  })

  it("without preview, the (scaled) source itself remains visible while open", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Items — press, disabled, roles
// ---------------------------------------------------------------------------
describe("ContextMenu — items", () => {
  it("renders one menuitem per item with its label", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Share" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument()
  })

  it("renders a leading icon when an item supplies one", () => {
    render(
      <ContextMenu items={[{ label: "Copy", icon: <svg data-testid="icon-glyph" /> }]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByTestId("icon-glyph")).toBeInTheDocument()
  })

  it("stamps data-role='destructive' on a destructive item", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("data-role", "destructive")
  })

  it("item-press: runs onPress then closes the menu (uncontrolled)", () => {
    const onPress = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ContextMenu items={[{ label: "Copy", onPress }]} defaultOpen onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(onPress).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("an item without onPress still closes on item-press", () => {
    render(
      <ContextMenu items={[{ label: "Copy" }]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("item-disabled: aria-disabled + data-disabled, click guarded, not activatable", () => {
    const onPress = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ContextMenu
        items={[{ label: "Copy" }, { label: "Delete", disabled: true, onPress }]}
        defaultOpen
        onOpenChange={onOpenChange}
      >
        {source}
      </ContextMenu>,
    )
    const del = screen.getByRole("menuitem", { name: "Delete" })
    expect(del).toHaveAttribute("aria-disabled", "true")
    expect(del).toHaveAttribute("data-disabled")
    fireEvent.click(del)
    expect(onPress).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("seeds roving focus to the first ENABLED item, skipping a leading item-disabled row", () => {
    render(
      <ContextMenu items={[{ label: "Unavailable", disabled: true }, { label: "Copy" }]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Copy" }))
  })
})

// ---------------------------------------------------------------------------
// 6. Keyboard roving + Escape
// ---------------------------------------------------------------------------
describe("ContextMenu — keyboard roving + Escape", () => {
  it("moves focus to the first item on open (APG menu)", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Copy" }))
  })

  it("rolls focus with ArrowDown / ArrowUp (clamped at the ends)", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const first = screen.getByRole("menuitem", { name: "Copy" })
    const second = screen.getByRole("menuitem", { name: "Share" })
    fireEvent.keyDown(first, { key: "ArrowDown" })
    expect(document.activeElement).toBe(second)
    fireEvent.keyDown(second, { key: "ArrowUp" })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(first, { key: "ArrowUp" })
    expect(document.activeElement).toBe(first)
  })

  it("Home and End jump to the first and last item", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const first = screen.getByRole("menuitem", { name: "Copy" })
    const last = screen.getByRole("menuitem", { name: "Delete" })
    fireEvent.keyDown(first, { key: "End" })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(last, { key: "Home" })
    expect(document.activeElement).toBe(first)
  })

  it("ArrowDown skips an item-disabled row; ArrowDown at the last enabled clamps", () => {
    render(
      <ContextMenu items={[{ label: "A" }, { label: "B", disabled: true }, { label: "C" }]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const a = screen.getByRole("menuitem", { name: "A" })
    const c = screen.getByRole("menuitem", { name: "C" })
    fireEvent.keyDown(a, { key: "ArrowDown" })
    expect(document.activeElement).toBe(c)
    fireEvent.keyDown(c, { key: "ArrowDown" })
    expect(document.activeElement).toBe(c)
  })

  it("gives the active item a roving tabindex (active 0, rest -1)", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("menuitem", { name: "Share" })).toHaveAttribute("tabindex", "-1")
  })

  it("ignores a non-navigation key on an item", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Copy" }), { key: "x" })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("dismissed: Escape closes via Popup and restores focus to the source", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(document.activeElement).toBe(document.querySelector(".lq-context-menu-source"))
  })

  it("dismissed: an outside pointer-down closes", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Controlled / glass / placement
// ---------------------------------------------------------------------------
describe("ContextMenu — controlled / glass / placement", () => {
  it("controlled open prop drives visibility; an item press only notifies", () => {
    const onOpenChange = vi.fn()
    render(
      <ContextMenu items={ITEMS} open onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true (controlled) → stays mounted.
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("renders the panel as a glass Popup surface with no caret", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const panel = document.querySelector(".lq-context-menu-panel") as HTMLElement
    expect(panel).toHaveClass("lq-glass")
    expect(document.querySelector(".lq-popup-caret")).not.toBeInTheDocument()
  })

  it("defaults the panel glass material to frosted (matching Alert/ActionSheet)", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(document.querySelector(".lq-context-menu-panel")).toHaveAttribute("data-glass-material", "frosted")
  })

  it("forwards placement, material, and className to the panel", () => {
    render(
      <ContextMenu items={ITEMS} placement="top" material="clear" className="extra" defaultOpen>
        {source}
      </ContextMenu>,
    )
    const panel = document.querySelector(".lq-context-menu-panel") as HTMLElement
    expect(panel).toHaveClass("extra")
    expect(panel).toHaveAttribute("data-placement", "top")
    expect(panel).toHaveAttribute("data-glass-material", "clear")
  })

  it("labels the panel 'Context menu'", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menu")).toHaveAttribute("aria-label", "Context menu")
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(await runAxeUnit(document.querySelector(".lq-context-menu-panel") as Element)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 8. Scrim exit animation (reduced-motion branch)
// ---------------------------------------------------------------------------
describe("ContextMenu — scrim exit animation", () => {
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
    window.matchMedia = undefined as unknown as typeof window.matchMedia
  })

  it("keeps the scrim mounted as data-state='closed' until its animationend, then unmounts", () => {
    stubMatchMedia(false)
    const { rerender } = render(
      <ContextMenu items={ITEMS} open>
        {source}
      </ContextMenu>,
    )
    expect(document.querySelector(".lq-context-menu-scrim")).toHaveAttribute("data-state", "open")

    rerender(
      <ContextMenu items={ITEMS} open={false}>
        {source}
      </ContextMenu>,
    )
    const scrim = document.querySelector(".lq-context-menu-scrim")
    expect(scrim).toBeInTheDocument()
    expect(scrim).toHaveAttribute("data-state", "closed")

    // A foreign animationend must not unmount (guarded on e.target === scrim).
    fireEvent.animationEnd(document.querySelector(".lq-context-menu-panel") as Element)
    expect(document.querySelector(".lq-context-menu-scrim")).toBeInTheDocument()

    fireEvent.animationEnd(scrim as Element)
    expect(document.querySelector(".lq-context-menu-scrim")).not.toBeInTheDocument()
  })

  it("prefers-reduced-motion unmounts the scrim immediately (no exit animation to await)", () => {
    stubMatchMedia(true)
    const { rerender } = render(
      <ContextMenu items={ITEMS} open>
        {source}
      </ContextMenu>,
    )
    rerender(
      <ContextMenu items={ITEMS} open={false}>
        {source}
      </ContextMenu>,
    )
    expect(document.querySelector(".lq-context-menu-scrim")).not.toBeInTheDocument()
  })

  it("ignores the enter animation's animationend while still open", () => {
    stubMatchMedia(false)
    render(
      <ContextMenu items={ITEMS} open>
        {source}
      </ContextMenu>,
    )
    fireEvent.animationEnd(document.querySelector(".lq-context-menu-scrim") as Element)
    expect(document.querySelector(".lq-context-menu-scrim")).toBeInTheDocument()
  })
})
