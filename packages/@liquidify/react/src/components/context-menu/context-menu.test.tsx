/**
 * Unit suite for the ContextMenu component (LQ-721).
 *
 * ContextMenu is the anchored action menu — the web analogue of SwiftUI
 * `.contextMenu` / UIKit `UIContextMenuInteraction`. It composes the `Popup`
 * primitive (portal, anchoring, dismissal, ARIA) with the source lift/scale
 * (`data-state="armed"|"open"`, driven by `useLongPress`) and an optional
 * `preview` swap. No scrim — the page stays visible; dismissal is an outside
 * tap / `Escape` (Popup's machinery).
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `setOpen(false)` after an item's
 * `onClick` (leave the menu open) — the "pressing an item closes the menu"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { ContextMenu, type ContextMenuItem } from "./context-menu"

afterEach(() => {
  cleanup()
})

const source = <button type="button">Message bubble</button>

const ITEMS: ContextMenuItem[] = [
  { id: "copy", label: "Copy" },
  { id: "share", label: "Share" },
  { id: "delete", label: "Delete", role: "destructive" },
]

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

const sourceHost = (): HTMLElement => document.querySelector(".lq-context-menu-source") as HTMLElement

// ---------------------------------------------------------------------------
// 1. Closed rendering
// ---------------------------------------------------------------------------
describe("ContextMenu — closed", () => {
  it("renders the source and no menu while closed", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("the closed source carries no data-state", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    expect(sourceHost()).not.toHaveAttribute("data-state")
  })

  it("exposes a named context-action group without unsupported disclosure attributes", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    expect(sourceHost()).toHaveAttribute("role", "group")
    expect(sourceHost()).toHaveAccessibleName("Context menu")
    expect(sourceHost()).not.toHaveAttribute("aria-haspopup")
    expect(sourceHost()).not.toHaveAttribute("aria-expanded")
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
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    const wrapper = sourceHost()
    firePointer(wrapper, "pointerDown", { clientX: 0, clientY: 0 })
    expect(wrapper).toHaveAttribute("data-state", "armed")
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(500))
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(wrapper).toHaveAttribute("data-state", "open")
  })

  it("a hold cancelled by movement past the deadzone does not open the menu", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    const wrapper = sourceHost()
    firePointer(wrapper, "pointerDown", { clientX: 0, clientY: 0 })
    firePointer(wrapper, "pointerMove", { clientX: 50, clientY: 0 })
    expect(wrapper).not.toHaveAttribute("data-state")
    act(() => vi.advanceTimersByTime(500))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("contextmenu (right-click) opens the menu immediately, preventing the native menu", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    const wrapper = sourceHost()
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    const preventDefault = vi.spyOn(event, "preventDefault")
    fireEvent(wrapper, event)
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it.each(["Enter", " ", "ContextMenu"])("keyboard '%s' opens the menu immediately", (key) => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(sourceHost(), { key })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("a plain click on the source does not open the menu", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Message bubble" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("an unmount during an in-flight long-press clears the pending open (no onOpenChange after unmount)", () => {
    const onOpenChange = vi.fn()
    const { unmount } = render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    firePointer(sourceHost(), "pointerDown", { clientX: 0, clientY: 0 })
    unmount()
    act(() => vi.advanceTimersByTime(500))
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 3. Outside-tap dismissal (no scrim — Popup's own machinery)
// ---------------------------------------------------------------------------
describe("ContextMenu — outside dismissal", () => {
  it("renders no scrim while open (the page stays visible)", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(document.querySelector(".lq-context-menu-scrim")).not.toBeInTheDocument()
  })

  it("a pointer-down outside the panel dismisses and fires onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    fireEvent.pointerDown(document.body)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("leaves pre-existing body siblings interactive while open (non-modal, no hide-others)", () => {
    const sibling = document.createElement("div")
    sibling.setAttribute("data-testid", "page-sibling")
    document.body.appendChild(sibling)
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(sibling).not.toHaveAttribute("inert")
    expect(sibling).not.toHaveAttribute("aria-hidden")
    document.body.removeChild(sibling)
  })
})

// ---------------------------------------------------------------------------
// 4. Preview swap
// ---------------------------------------------------------------------------
describe("ContextMenu — preview", () => {
  it("swaps the source for preview() while open, and reverts on close", () => {
    const { rerender } = render(
      <ContextMenu
        aria-label={"Context menu"}
        items={ITEMS}
        preview={() => <div data-testid="preview">Big preview</div>}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(screen.getByTestId("preview")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Message bubble" })).not.toBeInTheDocument()

    rerender(
      <ContextMenu
        aria-label={"Context menu"}
        items={ITEMS}
        preview={() => <div data-testid="preview">Big preview</div>}
        open={false}
      >
        {source}
      </ContextMenu>,
    )
    expect(screen.queryByTestId("preview")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
  })

  it("without preview, the (scaled) source itself remains visible while open", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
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
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Share" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument()
  })

  it("renders a leading icon when an item supplies one", () => {
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[{ id: "copy", label: "Copy", icon: <svg data-testid="icon-glyph" /> }]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(screen.getByTestId("icon-glyph")).toBeInTheDocument()
  })

  it("stamps data-role='destructive' on a destructive item", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("data-role", "destructive")
  })

  it("item-press: runs onClick then closes the menu (uncontrolled)", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[{ id: "copy", label: "Copy", onClick: actionClick }]}
        defaultOpen
        onOpenChange={onOpenChange}
      >
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(actionClick).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("item-press runs item.onClick BEFORE the close onOpenChange(false)", () => {
    const calls: string[] = []
    const onOpenChange = vi.fn(() => calls.push("close"))
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[{ id: "copy", label: "Copy", onClick: () => calls.push("press") }]}
        defaultOpen
        onOpenChange={onOpenChange}
      >
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(calls).toEqual(["press", "close"])
  })

  it("an item without onClick still closes on item-press", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={[{ id: "copy", label: "Copy" }]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("item-disabled: aria-disabled + data-disabled, click guarded, not activatable", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "copy", label: "Copy" },
          { id: "delete", label: "Delete", disabled: true, onClick: actionClick },
        ]}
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
    expect(actionClick).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("seeds roving focus to the first ENABLED item, skipping a leading item-disabled row", () => {
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "unavailable", label: "Unavailable", disabled: true },
          { id: "copy", label: "Copy" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Copy" }))
  })

  it("with a leading disabled item + defaultOpen, the disabled row is never the roving cursor (no transient index-0 frame)", () => {
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "unavailable", label: "Unavailable", disabled: true },
          { id: "copy", label: "Copy" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    // Lazy-seeded to the first enabled row: the disabled leading row carries the
    // inert -1 tabindex on the FIRST commit (never a 0 that a later effect
    // corrects), and the enabled row owns the cursor.
    expect(screen.getByRole("menuitem", { name: "Unavailable" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveAttribute("tabindex", "0")
  })
})

// ---------------------------------------------------------------------------
// 6. Keyboard roving + Escape
// ---------------------------------------------------------------------------
describe("ContextMenu — keyboard roving + Escape", () => {
  it("moves focus to the first item on open (APG menu)", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Copy" }))
  })

  it("moves focus to the first enabled item on programmatic controlled open", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open={false}>
        {source}
      </ContextMenu>,
    )
    rerender(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open>
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Copy" }))
  })

  it("rolls focus with ArrowDown / ArrowUp (clamped at the ends)", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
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
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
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
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "a", label: "A" },
          { id: "b", label: "B", disabled: true },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      >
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
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("menuitem", { name: "Share" })).toHaveAttribute("tabindex", "-1")
  })

  it("ignores a non-navigation key on an item", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Copy" }), { key: "x" })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("dismissed: Escape closes via Popup and restores focus to the source", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(document.activeElement).toBe(sourceHost())
  })

  it("dismissed: an outside pointer-down closes", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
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
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true (controlled) → stays mounted.
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("a controlled request re-emitting the current open value fires no extra onOpenChange", () => {
    const onOpenChange = vi.fn()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open={false} onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    // A plain click never opens; the value stays false — no notification.
    fireEvent.click(screen.getByRole("button", { name: "Message bubble" }))
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("a later defaultOpen change is ignored once mounted (uncontrolled seed reads once)", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen={false}>
        {source}
      </ContextMenu>,
    )
    rerender(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("warns in dev when the open mode switches controlled ↔ uncontrolled", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open={false}>
        {source}
      </ContextMenu>,
    )
    rerender(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("ContextMenu"))
    spy.mockRestore()
  })

  it("onOpenChange receives a boolean, never a DOM event", () => {
    const onOpenChange = vi.fn()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(typeof onOpenChange.mock.calls[0]?.[0]).toBe("boolean")
  })

  it("renders the panel as a glass Popup surface", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const panel = document.querySelector(".lq-context-menu-panel") as HTMLElement
    expect(panel).toHaveClass("lq-glass")
  })

  it("defaults the panel glass material to frosted (matching Alert/ActionSheet)", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(document.querySelector(".lq-context-menu-panel")).toHaveAttribute("data-glass-material", "frosted")
  })

  it("forwards placement, material, and className to the panel", () => {
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={ITEMS}
        placement="top"
        material="clear"
        className="extra"
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    const panel = document.querySelector(".lq-context-menu-panel") as HTMLElement
    expect(panel).toHaveClass("extra")
    expect(panel).toHaveAttribute("data-placement", "top")
    expect(panel).toHaveAttribute("data-glass-material", "clear")
  })

  it("labels the panel 'Context menu' by default", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menu")).toHaveAttribute("aria-label", "Context menu")
  })

  it("forwards a supplied aria-label to the panel, overriding the default", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen aria-label="Message actions">
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menu")).toHaveAttribute("aria-label", "Message actions")
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(await runAxeUnit(document.querySelector(".lq-context-menu-panel") as Element)).toEqual([])
  })

  it("opens correctly under StrictMode double-mount with no duplicate menus", () => {
    render(
      <StrictMode>
        <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen>
          {source}
        </ContextMenu>
      </StrictMode>,
    )
    expect(screen.getAllByRole("menu")).toHaveLength(1)
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Copy" }))
  })
})

// ---------------------------------------------------------------------------
// 8. Ref forwarding — the SOURCE HOST, always attached (charter §4, P0.B6)
// ---------------------------------------------------------------------------
describe("ContextMenu — ref forwarding to the source host (charter §4)", () => {
  it("forwards ref to the always-attached source host while the menu is CLOSED", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} ref={ref}>
        {source}
      </ContextMenu>,
    )
    // The retargeted ref reaches the invisible source wrapper — non-null even
    // while closed (the panel is not mounted; the source always is).
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveClass("lq-context-menu-source")
    expect(document.body.contains(ref.current)).toBe(true)
  })

  it("targets the source host, NOT the portalled panel (ref.current holds no menu items)", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen ref={ref}>
        {source}
      </ContextMenu>,
    )
    expect(ref.current).toHaveClass("lq-context-menu-source")
    expect(ref.current?.contains(screen.getByRole("menuitem", { name: "Copy" }))).toBe(false)
  })

  it("keeps the same node across an open → close → open cycle", () => {
    const ref = createRef<HTMLDivElement>()
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open={false} ref={ref}>
        {source}
      </ContextMenu>,
    )
    const closed = ref.current
    rerender(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open ref={ref}>
        {source}
      </ContextMenu>,
    )
    const opened = ref.current
    rerender(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} open={false} ref={ref}>
        {source}
      </ContextMenu>,
    )
    expect(closed).not.toBeNull()
    expect(opened).toBe(closed)
    expect(ref.current).toBe(closed)
  })
})

describe("ContextMenu — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    render(
      // @ts-expect-error — ContextMenu does not support `tint`; it must not accept-and-ignore it
      <ContextMenu aria-label={"Context menu"} items={ITEMS} tint="red">
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. Collection identity — id-keyed rows (§16.6, P1.5)
// ---------------------------------------------------------------------------
describe("ContextMenu — collection identity (§16.6)", () => {
  it("renders two items with duplicate labels but distinct ids, no key warning", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "copy-a", label: "Copy" },
          { id: "copy-b", label: "Copy" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(screen.getAllByRole("menuitem", { name: "Copy" })).toHaveLength(2)
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it("dev-errors on a duplicate id and keeps only the first occurrence", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "dup", label: "First" },
          { id: "dup", label: "Second" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("dup"))
    expect(screen.getByRole("menuitem", { name: "First" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Second" })).not.toBeInTheDocument()
    spy.mockRestore()
  })

  it("opens an empty items list as an empty role=menu (no rows, no crash)", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={[]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    const menu = screen.getByRole("menu")
    expect(menu).toBeInTheDocument()
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0)
  })

  it("renders a single item", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={[{ id: "only", label: "Only" }]} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "Only" })).toBeInTheDocument()
  })

  it("with every item disabled, nothing is focused and there is no crash", () => {
    render(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "a", label: "A", disabled: true },
          { id: "b", label: "B", disabled: true },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menuitem", { name: "A" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menuitem", { name: "B" })).toHaveAttribute("tabindex", "-1")
    expect(document.activeElement).not.toBe(screen.getByRole("menuitem", { name: "A" }))
    expect(document.activeElement).not.toBe(screen.getByRole("menuitem", { name: "B" }))
  })
})

// ---------------------------------------------------------------------------
// 10. Active-item reconciliation — id-based roving cursor (§7 B)
// ---------------------------------------------------------------------------
describe("ContextMenu — active-item reconciliation (§7 B)", () => {
  const three: ContextMenuItem[] = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
    { id: "c", label: "C" },
  ]

  it("re-resolves focus to a valid enabled row when the active item is REMOVED while open", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={three} defaultOpen>
        {source}
      </ContextMenu>,
    )
    // Move the cursor onto B, then remove B.
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "ArrowDown" })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "B" }))
    rerender(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "a", label: "A" },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    // The cursor resolves to a valid enabled row (not the removed one).
    const active = document.activeElement as HTMLElement
    expect(active).toHaveAttribute("role", "menuitem")
    expect(["A", "C"]).toContain(active.textContent)
  })

  it("re-resolves focus to the next enabled row when the active item is DISABLED while open", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={three} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "ArrowDown" })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "B" }))
    rerender(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "a", label: "A" },
          { id: "b", label: "B", disabled: true },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "C" }))
  })

  it("preserves the id-based cursor when items are REORDERED (does not reset to index 0)", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={three} defaultOpen>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "ArrowDown" })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "B" }))
    // New array identity, reordered contents (C, B, A).
    rerender(
      <ContextMenu
        aria-label={"Context menu"}
        items={[
          { id: "c", label: "C" },
          { id: "b", label: "B" },
          { id: "a", label: "A" },
        ]}
        defaultOpen
      >
        {source}
      </ContextMenu>,
    )
    // The cursor stays on B (identity), NOT reset to the first row.
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "B" }))
  })

  it("re-seeds to the first enabled row on reopen (cursor resets on close)", () => {
    const { rerender } = render(
      <ContextMenu aria-label={"Context menu"} items={three} open>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "End" })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "C" }))
    rerender(
      <ContextMenu aria-label={"Context menu"} items={three} open={false}>
        {source}
      </ContextMenu>,
    )
    rerender(
      <ContextMenu aria-label={"Context menu"} items={three} open>
        {source}
      </ContextMenu>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "A" }))
  })
})

// ---------------------------------------------------------------------------
// 11. labelProps seam (charter §2, ADR-0028)
// ---------------------------------------------------------------------------
describe("ContextMenu — labelProps typography seam (charter §2)", () => {
  it("spreads component-level labelProps uniformly into every item label", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS} defaultOpen labelProps={{ weight: "bold" }}>
        {source}
      </ContextMenu>,
    )
    for (const name of ["Copy", "Share", "Delete"]) {
      const label = screen.getByRole("menuitem", { name }).querySelector(".lq-text") as HTMLElement
      expect(label).toHaveAttribute("data-weight", "bold")
    }
  })
})

// ---------------------------------------------------------------------------
// 12. P0.B4 — the source host is a non-form <div>: no invalid `disabled` attr
// ---------------------------------------------------------------------------
describe("ContextMenu — source host (P0.B4)", () => {
  it("renders no `disabled` attribute on the non-form source <div>", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    expect(sourceHost()).not.toHaveAttribute("disabled")
  })

  it("preserves the source child's own handlers (Slot does not disabled-suppress them)", () => {
    const onClick = vi.fn()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        <button type="button" onClick={onClick}>
          Message bubble
        </button>
      </ContextMenu>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Message bubble" }))
    expect(onClick).toHaveBeenCalledOnce()
  })
})

// P1: the context-menu host must not consume native editing/activation keys.
describe("ContextMenu — nested keyboard ownership", () => {
  it.each([" ", "Enter"])("preserves %s on a nested input", (key) => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        <input aria-label="Message" />
      </ContextMenu>,
    )
    expect(fireEvent.keyDown(screen.getByRole("textbox"), { key })).toBe(true)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
  it("preserves native keyboard activation of a nested button", async () => {
    const user = (await import("@testing-library/user-event")).default.setup()
    const actionClick = vi.fn()
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        <button type="button" onClick={actionClick}>
          Action
        </button>
      </ContextMenu>,
    )
    screen.getByRole("button", { name: "Action" }).focus()
    await user.keyboard("{Enter} ")
    expect(actionClick).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
  it("respects a descendant's cancellation of the context-menu key", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        <input aria-label="Message" onKeyDown={(event) => event.preventDefault()} />
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "ContextMenu" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
  it("still opens for a descendant's explicit context-menu key", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        <input aria-label="Message" />
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "ContextMenu" })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })
  it("ignores host activation keys during IME composition", () => {
    render(
      <ContextMenu aria-label={"Context menu"} items={ITEMS}>
        {source}
      </ContextMenu>,
    )
    fireEvent.keyDown(sourceHost(), { key: "Enter", isComposing: true, keyCode: 229 })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})
