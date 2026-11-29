/**
 * Unit suite for the ActionSheet component (LQ-729).
 *
 * ActionSheet is the anchored action menu — the web analogue of SwiftUI
 * `.confirmationDialog(_:isPresented:titleVisibility:)`. It composes the `Popup`
 * primitive (anchor + dismissal, no scrim) and owns an optional header
 * (shown only when `titleVisibility="visible"`) and a vertical list of
 * role-coded action rows that run `onClick` then close.
 *
 * Rows carry a consumer-supplied stable `id` (audit §16.6 / §6.5): they are
 * keyed and roving/active-item reconciled by `id`, never `role + label`. The
 * every role renders regular weight; focus leaving the menu is a fourth dismissal path
 * (APG). Open state rides the shared `useControllableState` machine (§6.1).
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `setOpen(false)` after an action's
 * `onClick` (leave it open) — the "pressing an action closes the sheet" test
 * goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Button } from "../button/button"
import { ActionSheet, type ActionSheetProps } from "./action-sheet"

afterEach(() => {
  cleanup()
})

const trigger = <button type="button">Show actions</button>

const open = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Show actions" }))
}

// ---------------------------------------------------------------------------
// Systemic ARIA/data passthrough: a CURATED Button used as the `trigger` must
// expose the Slot-merged disclosure attributes (aria-haspopup=menu /
// aria-expanded / aria-controls / data-state) in the real DOM. A curated
// component that drops the unknown aria-*/data-* keys renders a trigger with no
// disclosure ARIA; a raw `<button>` trigger cannot regress-catch that.
// ---------------------------------------------------------------------------
describe("ActionSheet — curated Button trigger forwards Slot-merged ARIA/data", () => {
  it("stamps aria-haspopup=menu / aria-expanded / data-state on a Button trigger", () => {
    render(
      <ActionSheet
        aria-label="Show actions"
        trigger={<Button aria-label="Show actions">Show actions</Button>}
        actions={[{ id: "photo", label: "Take Photo" }]}
      />,
    )
    const btn = screen.getByRole("button", { name: "Show actions" })
    expect(btn).toHaveAttribute("aria-haspopup", "menu")
    expect(btn).toHaveAttribute("aria-expanded", "false")
    expect(btn).toHaveAttribute("data-state", "closed")
    expect(btn).not.toHaveAttribute("aria-controls")
  })

  it("flips aria-expanded / aria-controls / data-state when a Button trigger opens the sheet", () => {
    render(
      <ActionSheet
        aria-label="Show actions"
        trigger={<Button aria-label="Show actions">Show actions</Button>}
        actions={[{ id: "photo", label: "Take Photo" }]}
      />,
    )
    const btn = screen.getByRole("button", { name: "Show actions" })
    fireEvent.click(btn)
    expect(btn).toHaveAttribute("aria-expanded", "true")
    expect(btn).toHaveAttribute("aria-controls", screen.getByRole("menu").id)
    expect(btn).toHaveAttribute("data-state", "open")
  })
})

// ---------------------------------------------------------------------------
// 1. Trigger + open/close
// ---------------------------------------------------------------------------
describe("ActionSheet — trigger + open/close", () => {
  it("renders the trigger and no panel while closed", () => {
    render(<ActionSheet aria-label="Actions" trigger={trigger} actions={[{ id: "photo", label: "Take Photo" }]} />)
    expect(screen.getByRole("button", { name: "Show actions" })).toBeInTheDocument()
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("opens the anchored menu on trigger click", () => {
    render(<ActionSheet aria-label="Actions" trigger={trigger} actions={[{ id: "photo", label: "Take Photo" }]} />)
    open()
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toBeInTheDocument()
  })

  it("renders the panel as a glass Popup surface", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    const panel = document.querySelector(".lq-action-sheet") as HTMLElement
    expect(panel).toHaveClass("lq-glass")
  })

  it("defaults the panel glass material to frosted (matching Alert)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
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
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "library", label: "Choose from Library" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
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
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "delete", label: "Delete", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "photo", label: "Take Photo" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("data-role", "destructive")
    expect(screen.getByRole("menuitem", { name: "Cancel" })).toHaveAttribute("data-role", "cancel")
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toHaveAttribute("data-role", "default")
  })

  it("runs onClick then closes when an action is pressed (uncontrolled)", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo", onClick: actionClick }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(actionClick).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("an action without onClick still closes", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2a. Role weight — every role regular, cancel included (audit P2)
// ---------------------------------------------------------------------------
describe("ActionSheet — role weight", () => {
  const weightOf = (name: string): string | null =>
    screen.getByRole("menuitem", { name }).querySelector(".lq-text")?.getAttribute("data-weight") ?? null

  it("renders the cancel role regular, not bold", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    expect(weightOf("Cancel")).toBe("regular")
  })

  // Spec ## States `action-cancel`: the cancel-role row renders at regular
  // weight like a default row AND carries the `cancel` menuitem role semantics
  // (data-role), still an activatable menuitem like any other action.
  it("action-cancel: the cancel row is regular weight and role-coded", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    const cancel = screen.getByRole("menuitem", { name: "Cancel" })
    expect(cancel).toHaveAttribute("data-role", "cancel")
    expect(weightOf("Cancel")).toBe("regular")
  })

  it("keeps default and destructive rows regular weight", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "delete", label: "Delete", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    expect(weightOf("Take Photo")).toBe("regular")
    expect(weightOf("Delete")).toBe("regular")
    // Sanity: cancel is no exception — no row is bold.
    expect(weightOf("Cancel")).toBe("regular")
  })
})

// ---------------------------------------------------------------------------
// 2b. Collection identity — stable id keying + reconciliation (§16.6 / §6.5)
// ---------------------------------------------------------------------------
describe("ActionSheet — collection identity", () => {
  it("requires a stable id on every action (omitting it is a type error)", () => {
    // @ts-expect-error — `id` is required on ActionSheetAction; omitting it must not typecheck.
    render(<ActionSheet aria-label="Actions" trigger={trigger} actions={[{ label: "Take Photo" }]} defaultOpen />)
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toBeInTheDocument()
  })

  it("renders both rows when two actions share a label but carry distinct ids", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo-1", label: "Take Photo" },
          { id: "photo-2", label: "Take Photo" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getAllByRole("menuitem", { name: "Take Photo" })).toHaveLength(2)
  })

  it("keys rows by id, not role+label: identical role+label with distinct ids press independently", () => {
    const first = vi.fn()
    const second = vi.fn()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "Retry", onClick: first },
          { id: "b", label: "Retry", onClick: second },
        ]}
        defaultOpen
      />,
    )
    const rows = screen.getAllByRole("menuitem", { name: "Retry" })
    expect(rows).toHaveLength(2)
    fireEvent.click(rows[1] as HTMLElement)
    expect(second).toHaveBeenCalledOnce()
    expect(first).not.toHaveBeenCalled()
  })

  it("reports a duplicate id loudly in dev and drops the later occurrence", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "dup", label: "First" },
          { id: "dup", label: "Second" },
        ]}
        defaultOpen
      />,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("ActionSheet"))
    expect(spy.mock.calls[0]?.[0]).toContain("dup")
    // First occurrence wins; the duplicate is dropped from the DOM.
    expect(screen.getByRole("menuitem", { name: "First" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Second" })).not.toBeInTheDocument()
    spy.mockRestore()
  })

  it("re-resolves roving focus by id (not index) when the active action is removed", () => {
    const { rerender } = render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A" },
          { id: "b", label: "B" },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      />,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "B" })).toHaveAttribute("tabindex", "0")
    // Remove B — C now occupies B's old index. Index-based roving would leave
    // the cursor on whatever sits at index 1 (C); id-based roving does not
    // silently promote C to the active row.
    rerender(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A" },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "C" })).toHaveAttribute("tabindex", "-1")
  })

  it("keeps roving focus on the same id when the actions reorder", () => {
    const { rerender } = render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A" },
          { id: "b", label: "B" },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      />,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "B" })).toHaveAttribute("tabindex", "0")
    // Reorder: B jumps to the front. Id-based roving follows B, not index 1.
    rerender(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "b", label: "B" },
          { id: "a", label: "A" },
          { id: "c", label: "C" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "B" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("menuitem", { name: "A" })).toHaveAttribute("tabindex", "-1")
  })

  it("renders an empty menu without crashing when actions is empty", () => {
    render(<ActionSheet aria-label="Actions" trigger={trigger} actions={[]} defaultOpen />)
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0)
  })

  it("renders a single action", () => {
    render(<ActionSheet aria-label="Actions" trigger={trigger} actions={[{ id: "only", label: "Only" }]} defaultOpen />)
    expect(screen.getByRole("menuitem", { name: "Only" })).toHaveAttribute("tabindex", "0")
  })

  it("focuses nothing and stays open when every action is disabled; arrows are no-ops", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A", disabled: true },
          { id: "b", label: "B", disabled: true },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "A" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menuitem", { name: "B" })).toHaveAttribute("tabindex", "-1")
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "A" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Header (titleVisibility) + typography seams
// ---------------------------------------------------------------------------
describe("ActionSheet — header", () => {
  it("hides the header by default (titleVisibility automatic)", () => {
    render(
      <ActionSheet
        aria-label="Photo"
        trigger={trigger}
        title="Photo"
        message="pick one"
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("hides the header when titleVisibility='hidden'", () => {
    render(
      <ActionSheet
        aria-label="Photo"
        trigger={trigger}
        title="Photo"
        titleVisibility="hidden"
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("shows the title and message when titleVisibility='visible'", () => {
    render(
      <ActionSheet
        aria-label="Choose an option"
        trigger={trigger}
        title="Choose an option"
        message="These appear above the buttons."
        titleVisibility="visible"
        actions={[
          { id: "a", label: "Option A" },
          { id: "b", label: "Option B" },
        ]}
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
        aria-label="Choose an option"
        trigger={trigger}
        title="Choose an option"
        titleVisibility="visible"
        actions={[{ id: "a", label: "Option A" }]}
        defaultOpen
      />,
    )
    const header = document.querySelector(".lq-action-sheet-header") as HTMLElement
    expect(header).toHaveTextContent("Choose an option")
    expect(document.querySelector(".lq-action-sheet-message")).not.toBeInTheDocument()
  })

  it("renders no header when visible but neither title nor message is given", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        titleVisibility="visible"
        actions={[{ id: "a", label: "Option A" }]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("shows a message-only header (no title)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        message="These appear above the buttons."
        titleVisibility="visible"
        actions={[{ id: "a", label: "Option A" }]}
        defaultOpen
      />,
    )
    const header = document.querySelector(".lq-action-sheet-header") as HTMLElement
    expect(header).toHaveTextContent("These appear above the buttons.")
    expect(document.querySelector(".lq-action-sheet-message")).toBeInTheDocument()
  })

  it("names the menu independently of an omitted, empty, hidden or different title", () => {
    const { rerender } = render(
      <ActionSheet
        aria-label="Actions photo"
        trigger={trigger}
        title="Visible title"
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menu", { name: "Actions photo" })).toBeInTheDocument()
    for (const title of [undefined, "", "Other title"]) {
      rerender(
        <ActionSheet
          aria-label="Actions photo"
          trigger={trigger}
          title={title}
          titleVisibility="hidden"
          actions={[]}
          defaultOpen
        />,
      )
      expect(screen.getByRole("menu", { name: "Actions photo" })).toBeInTheDocument()
    }
  })

  it("elides the header title Text for an empty-string title (TextLabel guard)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        title=""
        titleVisibility="visible"
        actions={[{ id: "a", label: "Option A" }]}
        defaultOpen
      />,
    )
    // An empty title yields no header at all (no stray empty <Text> node).
    expect(document.querySelector(".lq-action-sheet-header")).not.toBeInTheDocument()
  })

  it("routes the header title through TextLabel and lets labelProps override its weight", () => {
    render(
      <ActionSheet
        aria-label="Choose an option"
        trigger={trigger}
        title="Choose an option"
        message="These appear above the buttons."
        titleVisibility="visible"
        labelProps={{ weight: "regular" }}
        actions={[{ id: "a", label: "Option A" }]}
        defaultOpen
      />,
    )
    const header = document.querySelector(".lq-action-sheet-header") as HTMLElement
    // Default with a message is title3/bold; labelProps (spread last) wins.
    const titleText = header.querySelector(".lq-text") as HTMLElement
    expect(titleText).toHaveTextContent("Choose an option")
    expect(titleText).toHaveAttribute("data-weight", "regular")
  })

  it("routes the header message through TextLabel and lets messageProps override its colour", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        message="These appear above the buttons."
        titleVisibility="visible"
        messageProps={{ color: "primary" }}
        actions={[{ id: "a", label: "Option A" }]}
        defaultOpen
      />,
    )
    const messageText = document.querySelector(".lq-action-sheet-message .lq-text") as HTMLElement
    expect(messageText).toHaveTextContent("These appear above the buttons.")
    expect(messageText).toHaveAttribute("data-color", "primary")
  })

  it("routes each row label through the shared Text guard", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    const label = screen.getByRole("menuitem", { name: "Take Photo" }).querySelector(".lq-text") as HTMLElement
    expect(label).toHaveTextContent("Take Photo")
  })
})

// ---------------------------------------------------------------------------
// 4. Controlled contract / dismissal / placement / glass (ADR-0015 §8)
// ---------------------------------------------------------------------------
describe("ActionSheet — controlled / dismissal", () => {
  it("seeds the uncontrolled open state from defaultOpen", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("flips internal state on an uncontrolled action press (self-closes)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("controlled open prop drives visibility; an action only notifies", () => {
    const onOpenChange = vi.fn()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        open
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Take Photo" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true → stays mounted (parent owns it).
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("a parent-driven controlled open toggle updates visibility without calling onOpenChange", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        open={false}
        onOpenChange={onOpenChange}
      />,
    )
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    rerender(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        open
        onOpenChange={onOpenChange}
      />,
    )
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("ignores a later defaultOpen change once mounted (uncontrolled seed read once)", () => {
    const { rerender } = render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen={false}
      />,
    )
    rerender(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("does not fire onOpenChange when re-rendered with the same controlled open value", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        open
        onOpenChange={onOpenChange}
      />,
    )
    rerender(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        open
        onOpenChange={onOpenChange}
      />,
    )
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("warns in dev when the open prop switches from uncontrolled to controlled", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <ActionSheet aria-label="Actions" trigger={trigger} actions={[{ id: "photo", label: "Take Photo" }]} />,
    )
    rerender(
      <ActionSheet aria-label="Actions" trigger={trigger} actions={[{ id: "photo", label: "Take Photo" }]} open />,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("uncontrolled to controlled"))
    spy.mockRestore()
  })

  it("seeds first-enabled focus exactly once under StrictMode", () => {
    render(
      <StrictMode>
        <ActionSheet
          aria-label="Actions"
          trigger={trigger}
          actions={[
            { id: "photo", label: "Take Photo" },
            { id: "delete", label: "Delete", role: "destructive" },
          ]}
          defaultOpen
        />
      </StrictMode>,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Take Photo" }))
  })

  it("server-renders the trigger and no panel", () => {
    const html = renderToString(
      <ActionSheet
        aria-label="Show actions"
        trigger={<button type="button">Show actions</button>}
        actions={[{ id: "photo", label: "Take Photo" }]}
      />,
    )
    expect(html).toContain("Show actions")
    expect(html).not.toContain("Take Photo")
  })

  it("Escape closes via the Popup primitive", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("an outside pointer-down closes", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("moves focus to the first menuitem on open (APG menu)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
        defaultOpen
      />,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Take Photo" }))
  })

  it("rolls focus with ArrowDown / ArrowUp (clamped at the ends)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "library", label: "Choose from Library" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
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
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "library", label: "Choose from Library" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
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
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveAttribute("tabindex", "-1")
  })

  it("marks a disabled action aria-disabled + data-disabled and does not activate it", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "delete", label: "Delete", role: "destructive", disabled: true, onClick: actionClick },
        ]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    const del = screen.getByRole("menuitem", { name: "Delete" })
    expect(del).toHaveAttribute("aria-disabled", "true")
    expect(del).toHaveAttribute("data-disabled")
    fireEvent.click(del)
    expect(actionClick).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("seeds focus to the first ENABLED item, skipping a leading disabled", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "x", label: "Unavailable", disabled: true },
          { id: "photo", label: "Take Photo" },
        ]}
        defaultOpen
      />,
    )
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Take Photo" }))
  })

  it("ArrowDown skips a disabled item; ArrowDown at the last enabled clamps", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A" },
          { id: "b", label: "B", disabled: true },
          { id: "c", label: "C" },
        ]}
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
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A" },
          { id: "b", label: "B" },
          { id: "c", label: "C", disabled: true },
        ]}
        defaultOpen
      />,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "A" }), { key: "End" })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "B" }))
  })

  it("a disabled item gets tabindex -1 even were it the cursor target", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "x", label: "Unavailable", disabled: true },
          { id: "photo", label: "Take Photo" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menuitem", { name: "Unavailable" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menuitem", { name: "Take Photo" })).toHaveAttribute("tabindex", "0")
  })

  it("ignores a non-navigation key on a menuitem", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
      />,
    )
    const item = screen.getByRole("menuitem", { name: "Take Photo" })
    fireEvent.keyDown(item, { key: "x" })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <ActionSheet
        aria-label="Photo"
        trigger={trigger}
        title="Photo"
        titleVisibility="visible"
        message="pick one"
        actions={[
          { id: "photo", label: "Take Photo" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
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
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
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
// 5. Focus-loss dismissal (APG menu keyboard pattern) — audit P2
// ---------------------------------------------------------------------------
describe("ActionSheet — focus-loss dismissal", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  const Outside = (): React.ReactElement => (
    <button type="button" data-testid="outside">
      Outside
    </button>
  )

  it("closes and fires onOpenChange(false) once when focus leaves the menu (Tab-out)", () => {
    const onOpenChange = vi.fn()
    render(
      <div>
        <ActionSheet
          aria-label="Actions"
          trigger={trigger}
          actions={[{ id: "photo", label: "Take Photo" }]}
          defaultOpen
          onOpenChange={onOpenChange}
        />
        <Outside />
      </div>,
    )
    const item = screen.getByRole("menuitem", { name: "Take Photo" })
    fireEvent.focusOut(item, { relatedTarget: screen.getByTestId("outside") })
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("preserves outside focus through the next frame on focus-loss", async () => {
    render(
      <div>
        <ActionSheet
          aria-label="Actions"
          trigger={trigger}
          actions={[{ id: "photo", label: "Take Photo" }]}
          defaultOpen
        />
        <Outside />
      </div>,
    )
    const outside = screen.getByTestId("outside")
    await act(async () => {
      outside.focus()
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    })
    expect(document.activeElement).toBe(outside)
  })

  it("does not close when focus moves between menu rows (relatedTarget inside the panel)", () => {
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ]}
        defaultOpen
      />,
    )
    const a = screen.getByRole("menuitem", { name: "A" })
    const b = screen.getByRole("menuitem", { name: "B" })
    fireEvent.focusOut(a, { relatedTarget: b })
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("ignores a focusout with no relatedTarget (incidental blur)", () => {
    const onOpenChange = vi.fn()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.focusOut(screen.getByRole("menuitem", { name: "Take Photo" }), { relatedTarget: null })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("in controlled mode, focus-loss notifies but does not self-close", () => {
    const onOpenChange = vi.fn()
    render(
      <div>
        <ActionSheet
          aria-label="Actions"
          trigger={trigger}
          actions={[{ id: "photo", label: "Take Photo" }]}
          open
          onOpenChange={onOpenChange}
        />
        <Outside />
      </div>,
    )
    const item = screen.getByRole("menuitem", { name: "Take Photo" })
    fireEvent.focusOut(item, { relatedTarget: screen.getByTestId("outside") })
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // Parent owns the mount — the panel stays.
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("tears the focus-loss listener down on close (no post-close callback)", () => {
    const onOpenChange = vi.fn()
    render(
      <div>
        <ActionSheet
          aria-label="Actions"
          trigger={trigger}
          actions={[{ id: "photo", label: "Take Photo" }]}
          defaultOpen
          onOpenChange={onOpenChange}
        />
        <Outside />
      </div>,
    )
    const item = screen.getByRole("menuitem", { name: "Take Photo" })
    // Close via Escape, then a stray focusout must not re-fire the callback.
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    onOpenChange.mockClear()
    fireEvent.focusOut(item, { relatedTarget: screen.getByTestId("outside") })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("binds the focus-loss listener exactly once under StrictMode", () => {
    const onOpenChange = vi.fn()
    render(
      <StrictMode>
        <div>
          <ActionSheet
            aria-label="Actions"
            trigger={trigger}
            actions={[{ id: "photo", label: "Take Photo" }]}
            defaultOpen
            onOpenChange={onOpenChange}
          />
          <Outside />
        </div>
      </StrictMode>,
    )
    const item = screen.getByRole("menuitem", { name: "Take Photo" })
    fireEvent.focusOut(item, { relatedTarget: screen.getByTestId("outside") })
    // A double-bound listener would fire onOpenChange twice.
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// 6. Truthful prop base (P0.B6 + charter §4): ref narrowed to HTMLDivElement
// ---------------------------------------------------------------------------
describe("ActionSheet — ref forwarding + narrowing (charter §4)", () => {
  it("forwards ref to the role=menu panel and null while closed", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        ref={ref}
        defaultOpen
      />,
    )
    // Open → the ref is the portalled menu panel (a concrete HTMLDivElement).
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toBe(screen.getByRole("menu"))
    expect(ref.current?.contains(screen.getByRole("menuitem", { name: "Take Photo" }))).toBe(true)
    // Closed → the panel unmounts, so the ref target drops back to null (P0.B6).
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(ref.current).toBeNull()
  })

  it("type-rejects a ref bound to the wrong element (narrowing bites)", () => {
    const wrong = createRef<HTMLSpanElement>()
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        // @ts-expect-error — ref is Ref<HTMLDivElement>; a span ref must not typecheck.
        ref={wrong}
        defaultOpen
      />,
    )
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })
})

describe("ActionSheet — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // The directive below must be CONSUMED, i.e. `tint` must be a type error.
    render(
      <ActionSheet
        aria-label="Actions"
        trigger={trigger}
        actions={[{ id: "photo", label: "Take Photo" }]}
        // @ts-expect-error — ActionSheet does not support `tint`; it must not accept-and-ignore it
        tint="red"
      />,
    )
    expect(screen.getByRole("button", { name: "Show actions" })).toBeInTheDocument()
  })
})

describe("ActionSheet — explicit menu name", () => {
  it("requires a menu label even when a visible title is supplied", () => {
    // @ts-expect-error — the trigger and visible title do not supply the required menu name.
    const missingLabel: ActionSheetProps = { trigger, title: "Photos", actions: [] }
    void missingLabel
  })

  it.each([undefined, null, 42, "", "   "])(
    "diagnoses invalid label %s after render, deduplicates and rearms",
    (label) => {
      const diagnostic = vi.spyOn(console, "error").mockImplementation(() => {})
      try {
        const props = { trigger, actions: [], "aria-label": label as string }
        const { rerender } = render(
          <StrictMode>
            <ActionSheet {...props} />
          </StrictMode>,
        )
        expect(diagnostic).toHaveBeenCalledTimes(1)
        expect(diagnostic).toHaveBeenCalledWith(expect.stringContaining("nonblank `aria-label`"))
        rerender(
          <StrictMode>
            <ActionSheet {...props} title="Changed title" />
          </StrictMode>,
        )
        expect(diagnostic).toHaveBeenCalledTimes(1)
        rerender(
          <StrictMode>
            <ActionSheet {...props} aria-label="Actions photo" />
          </StrictMode>,
        )
        rerender(
          <StrictMode>
            <ActionSheet {...props} />
          </StrictMode>,
        )
        expect(diagnostic).toHaveBeenCalledTimes(2)
      } finally {
        diagnostic.mockRestore()
      }
    },
  )

  it("does not diagnose during server rendering", () => {
    const diagnostic = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const invalidName = ""
      renderToString(<ActionSheet aria-label={invalidName} trigger={trigger} actions={[]} />)
      expect(diagnostic).not.toHaveBeenCalled()
    } finally {
      diagnostic.mockRestore()
    }
  })

  it("does not throw, diagnose or manufacture a fallback in production", () => {
    const diagnostic = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubEnv("NODE_ENV", "production")
    try {
      const invalidName = ""
      render(<ActionSheet aria-label={invalidName} title="Not a fallback" trigger={trigger} actions={[]} defaultOpen />)
      expect(screen.getByRole("menu")).toHaveAttribute("aria-label", "")
      expect(diagnostic).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
      diagnostic.mockRestore()
    }
  })
})

describe("ActionSheet — pointer to keyboard navigation", () => {
  it("starts both arrows at the focused stable id after a canceled click and reorder", () => {
    const clicked = vi.fn((event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault())
    const actions = [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
      { id: "delete", label: "Delete", onClick: clicked },
      { id: "disabled", label: "Unavailable", disabled: true },
      { id: "cancel", label: "Cancel" },
    ] as const
    const make = (rows: ReadonlyArray<(typeof actions)[number]>) => (
      <ActionSheet aria-label="Photo actions" trigger={trigger} actions={rows} defaultOpen />
    )
    const { rerender } = render(make(actions))
    const deletion = screen.getByRole("menuitem", { name: "Delete" })
    act(() => deletion.focus())
    fireEvent.click(deletion)
    expect(clicked).toHaveBeenCalledTimes(1)
    expect(deletion).toHaveAttribute("tabindex", "0")
    fireEvent.keyDown(deletion, { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "Cancel" })).toHaveFocus()
    act(() => deletion.focus())
    fireEvent.keyDown(deletion, { key: "ArrowUp" })
    expect(screen.getByRole("menuitem", { name: "Beta" })).toHaveFocus()
    act(() => deletion.focus())
    rerender(make([actions[2], actions[0], actions[3], actions[1], actions[4]]))
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBe(deletion)
    fireEvent.keyDown(deletion, { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "Alpha" })).toHaveFocus()
    expect(clicked).toHaveBeenCalledTimes(1)
  })
})
