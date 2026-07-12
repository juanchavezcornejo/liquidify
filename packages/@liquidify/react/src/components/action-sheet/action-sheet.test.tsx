/**
 * Unit suite for the ActionSheet component (LQ-729).
 *
 * ActionSheet is the anchored action menu — the web analogue of SwiftUI
 * `.confirmationDialog(_:isPresented:titleVisibility:)`. It composes the `Popup`
 * primitive (anchor + dismissal, no scrim, no caret) and owns an optional header
 * (shown only when `titleVisibility="visible"`) and a vertical list of
 * role-coded action rows that run `onPress` then close.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `setOpen(false)` after an action's
 * `onPress` (leave it open) — the "pressing an action closes the sheet" test
 * goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { ActionSheet } from "./action-sheet"

afterEach(() => {
  cleanup()
})

const trigger = <button type="button">Show actions</button>

const open = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Show actions" }))
}

// ---------------------------------------------------------------------------
// 1. Trigger + open/close
// ---------------------------------------------------------------------------
describe("ActionSheet — trigger + open/close", () => {
  it("renders the trigger and no panel while closed", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} />)
    expect(screen.getByRole("button", { name: "Show actions" })).toBeInTheDocument()
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("opens the anchored menu on trigger click", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} />)
    open()
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toBeInTheDocument()
  })

  it("renders the panel as a glass Popup surface with no caret", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    const panel = document.querySelector(".lq-action-sheet") as HTMLElement
    expect(panel).toHaveClass("lq-glass")
    // The sheet reuses the Modal/Alert card look — anchored, but no caret nub.
    expect(document.querySelector(".lq-popup-caret")).not.toBeInTheDocument()
  })

  it("defaults the panel glass material to frosted (matching Alert)", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    const panel = document.querySelector(".lq-action-sheet") as HTMLElement
    expect(panel).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 2. Actions
// ---------------------------------------------------------------------------
describe("ActionSheet — actions", () => {
  it("renders one menuitem per action with its label", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }, { label: "Choose from Library" }, { label: "Delete", role: "destructive" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Choose from Library" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument()
  })

  it("stamps data-role per action, defaulting to 'default'", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[
          { label: "Delete", role: "destructive" },
          { label: "Cancel", role: "cancel" },
          { label: "Take Photo" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("data-role", "destructive")
    expect(screen.getByRole("menuitem", { name: "Cancel" })).toHaveAttribute("data-role", "cancel")
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toHaveAttribute("data-role", "default")
  })

  it("runs onPress then closes when an action is pressed (uncontrolled)", () => {
    const onPress = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo", onPress }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(onPress).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("an action without onPress still closes", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Header (titleVisibility)
// ---------------------------------------------------------------------------
describe("ActionSheet — header", () => {
  it("hides the header by default (titleVisibility automatic)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        title="Photo"
        message="pick one"
        actions={[{ label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("hides the header when titleVisibility='hidden'", () => {
    render(
      <ActionSheet
        trigger={trigger}
        title="Photo"
        titleVisibility="hidden"
        actions={[{ label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("shows the title and message when titleVisibility='visible'", () => {
    render(
      <ActionSheet
        trigger={trigger}
        title="Choose an option"
        message="These appear above the buttons."
        titleVisibility="visible"
        actions={[{ label: "Option A" }, { label: "Option B" }]}
        defaultOpen
      />,
    )
    const header = document.querySelector(".lq-action-sheet-header") as HTMLElement
    expect(header).toBeInTheDocument()
    expect(header).toHaveTextContent("Choose an option")
    expect(header).toHaveTextContent("These appear above the buttons.")
  })

  it("shows a title-only header (no message)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        title="Choose an option"
        titleVisibility="visible"
        actions={[{ label: "Option A" }]}
        defaultOpen
      />,
    )
    const header = document.querySelector(".lq-action-sheet-header") as HTMLElement
    expect(header).toHaveTextContent("Choose an option")
    expect(document.querySelector(".lq-action-sheet-message")).not.toBeInTheDocument()
  })

  it("renders no header when visible but neither title nor message is given", () => {
    render(<ActionSheet trigger={trigger} titleVisibility="visible" actions={[{ label: "Option A" }]} defaultOpen />)
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("shows a message-only header (no title)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        message="These appear above the buttons."
        titleVisibility="visible"
        actions={[{ label: "Option A" }]}
        defaultOpen
      />,
    )
    const header = document.querySelector(".lq-action-sheet-header") as HTMLElement
    expect(header).toHaveTextContent("These appear above the buttons.")
    expect(document.querySelector(".lq-action-sheet-message")).toBeInTheDocument()
  })

  it("labels the menu with the title when present, else a default", () => {
    const { rerender } = render(
      <ActionSheet trigger={trigger} title="Photo" actions={[{ label: "Take Photo" }]} defaultOpen />,
    )
    expect(screen.getByRole("menu")).toHaveAttribute("aria-label", "Photo")
    rerender(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    expect(screen.getByRole("menu")).toHaveAttribute("aria-label", "Actions")
  })
})

// ---------------------------------------------------------------------------
// 4. Controlled / dismissal / placement / glass
// ---------------------------------------------------------------------------
describe("ActionSheet — controlled / dismissal", () => {
  it("controlled open prop drives visibility; an action only notifies", () => {
    const onOpenChange = vi.fn()
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} open onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true → stays mounted (parent owns it).
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("Escape closes via the Popup primitive", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("an outside pointer-down closes", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("moves focus to the first menuitem on open (APG menu)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }, { label: "Delete", role: "destructive" }]}
        defaultOpen
      />,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Take Photo" }))
  })

  it("rolls focus with ArrowDown / ArrowUp (clamped at the ends)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }, { label: "Choose from Library" }, { label: "Delete", role: "destructive" }]}
        defaultOpen
      />,
    )
    const first = screen.getByRole("menuitem", { name: "Take Photo" })
    const second = screen.getByRole("menuitem", { name: "Choose from Library" })
    fireEvent.keyDown(first, { key: "ArrowDown" })
    expect(document.activeElement).toBe(second)
    fireEvent.keyDown(second, { key: "ArrowUp" })
    expect(document.activeElement).toBe(first)
    // ArrowUp at the top stays put (no wrap).
    fireEvent.keyDown(first, { key: "ArrowUp" })
    expect(document.activeElement).toBe(first)
  })

  it("Home and End jump to the first and last menuitem", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }, { label: "Choose from Library" }, { label: "Delete", role: "destructive" }]}
        defaultOpen
      />,
    )
    const first = screen.getByRole("menuitem", { name: "Take Photo" })
    const last = screen.getByRole("menuitem", { name: "Delete" })
    fireEvent.keyDown(first, { key: "End" })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(last, { key: "Home" })
    expect(document.activeElement).toBe(first)
  })

  it("gives the active menuitem a roving tabindex (active 0, rest -1)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }, { label: "Delete", role: "destructive" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("tabindex", "-1")
  })

  it("marks a disabled action aria-disabled + data-disabled and does not activate it", () => {
    const onPress = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }, { label: "Delete", role: "destructive", disabled: true, onPress }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    const del = screen.getByRole("menuitem", { name: "Delete" })
    expect(del).toHaveAttribute("aria-disabled", "true")
    expect(del).toHaveAttribute("data-disabled")
    fireEvent.click(del)
    expect(onPress).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("seeds focus to the first ENABLED item, skipping a leading disabled", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Unavailable", disabled: true }, { label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Take Photo" }))
  })

  it("ArrowDown skips a disabled item; ArrowDown at the last enabled clamps", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "A" }, { label: "B", disabled: true }, { label: "C" }]}
        defaultOpen
      />,
    )
    const a = screen.getByRole("menuitem", { name: "A" })
    const c = screen.getByRole("menuitem", { name: "C" })
    fireEvent.keyDown(a, { key: "ArrowDown" })
    expect(document.activeElement).toBe(c) // B skipped
    fireEvent.keyDown(c, { key: "ArrowDown" })
    expect(document.activeElement).toBe(c) // clamp at last enabled
  })

  it("End lands on the last enabled item (skipping a trailing disabled)", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "A" }, { label: "B" }, { label: "C", disabled: true }]}
        defaultOpen
      />,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "End" })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "B" }))
  })

  it("a disabled item gets tabindex -1 even were it the cursor target", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Unavailable", disabled: true }, { label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Unavailable" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toHaveAttribute("tabindex", "0")
  })

  it("ignores a non-navigation key on a menuitem", () => {
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    const item = screen.getByRole("menuitem", { name: "Take Photo" })
    fireEvent.keyDown(item, { key: "x" })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <ActionSheet
        trigger={trigger}
        title="Photo"
        titleVisibility="visible"
        message="pick one"
        actions={[{ label: "Take Photo" }, { label: "Delete", role: "destructive" }]}
        defaultOpen
      />,
    )
    // Scan the portalled menu panel (not document.body — a bare test render has
    // no landmark, which would trip axe's page-structure `region` rule).
    expect(await runAxeUnit(document.querySelector(".lq-action-sheet") as Element)).toEqual([])
  })

  it("forwards placement, material, and className to the Popup panel", () => {
    render(
      <ActionSheet
        trigger={trigger}
        actions={[{ label: "Take Photo" }]}
        placement="top"
        material="frosted"
        className="extra"
        defaultOpen
      />,
    )
    const panel = document.querySelector(".lq-action-sheet") as HTMLElement
    expect(panel).toHaveClass("extra")
    expect(panel).toHaveAttribute("data-placement", "top")
    expect(panel).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// Truthful prop base (P0.B6): ref reaches a real node, tint is not accepted
// ---------------------------------------------------------------------------
describe("ActionSheet — ref forwarding (P0.B6)", () => {
  it("forwards ref to the rendered menu panel — the documented semantic root", () => {
    const ref = createRef<HTMLElement>()
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen ref={ref} />)
    // `ref` rides in on the shared base type — it must reach a REAL rendered
    // node, never stay a silent no-op (audit P0.B6: action-sheet.tsx never
    // destructures `ref`, so a consumer's ref is null forever).
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(document.body.contains(ref.current)).toBe(true)
    // The semantic root owns the menu content.
    expect((ref.current as HTMLElement).contains(screen.getByRole("menuitem", { name: "Take Photo" }))).toBe(true)
  })
})

describe("ActionSheet — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // The directive below must be CONSUMED, i.e. `tint` must be a type error.
    // While ActionSheet still inherits `tint` from its base, the directive is
    // unused and `pnpm typecheck` fails (TS2578) — the failing state.
    // @ts-expect-error — ActionSheet does not support `tint`; it must not accept-and-ignore it
    render(<ActionSheet trigger={trigger} actions={[{ label: "Take Photo" }]} tint="red" />)
    expect(screen.getByRole("button", { name: "Show actions" })).toBeInTheDocument()
  })
})
