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
 * `onPress` (leave the menu open) — the "pressing an item closes the menu"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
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
  it("renders the source and no menu while closed", () => {
    render(<ContextMenu items={ITEMS}>{source}</ContextMenu>)
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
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
// 3. Outside-tap dismissal (no scrim — Popup's own machinery)
// ---------------------------------------------------------------------------
describe("ContextMenu — outside dismissal", () => {
  it("renders no scrim while open (the page stays visible)", () => {
    render(
      <ContextMenu items={ITEMS} defaultOpen>
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(document.querySelector(".lq-context-menu-scrim")).not.toBeInTheDocument()
  })

  it("a pointer-down outside the panel dismisses and fires onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    render(
      <ContextMenu items={ITEMS} defaultOpen onOpenChange={onOpenChange}>
        {source}
      </ContextMenu>,
    )
    // Popup listens on document for an outside pointer-down (target outside the
    // trigger + panel) — click bare <body> to dismiss.
    fireEvent.pointerDown(document.body)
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
// Truthful prop base (P0.B6): ref reaches a real node, tint is not accepted
// ---------------------------------------------------------------------------
describe("ContextMenu — ref forwarding (P0.B6)", () => {
  it("forwards ref to the rendered menu panel — the documented semantic root", () => {
    const ref = createRef<HTMLElement>()
    render(
      <ContextMenu items={ITEMS} defaultOpen ref={ref}>
        {source}
      </ContextMenu>,
    )
    // `ref` rides in on the shared base type — it must reach a REAL rendered
    // node, never stay a silent no-op (audit P0.B6: context-menu.tsx never
    // destructures `ref`, so a consumer's ref is null forever).
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(document.body.contains(ref.current)).toBe(true)
    // The semantic root owns the menu content.
    expect((ref.current as HTMLElement).contains(screen.getByRole("menuitem", { name: "Copy" }))).toBe(true)
  })
})

describe("ContextMenu — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // The directive below must be CONSUMED, i.e. `tint` must be a type error.
    // While ContextMenu still inherits `tint` from its base, the directive is
    // unused and `pnpm typecheck` fails (TS2578) — the failing state.
    render(
      // @ts-expect-error — ContextMenu does not support `tint`; it must not accept-and-ignore it
      <ContextMenu items={ITEMS} tint="red">
        {source}
      </ContextMenu>,
    )
    expect(screen.getByRole("button", { name: "Message bubble" })).toBeInTheDocument()
  })
})
