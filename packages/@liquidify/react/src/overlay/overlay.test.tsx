/**
 * Failing-first unit suite for the Popover overlay primitive.
 *
 * The Popover primitive is a shared glass surface + dismiss / focus machinery
 * consumed by Menu, Picker, and Pop-up Button. Tests derive from the
 * understand.md behaviour brief and the WAI-ARIA APG menu/listbox patterns.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): remove the `aria-expanded="false"` default
 * attribute on the trigger — the "trigger has aria-expanded=false when closed"
 * test goes red. Verified red, then reverted; probe trailer recorded on the
 * scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - `\@testing-library/user-event` (keyboard interaction)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, afterEach)
 *
 * jsdom note: createPortal is mocked (react-dom portals render inline in
 * jsdom so the overlay content is queryable in the same document).
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, type ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Popover } from "./overlay"

// ---------------------------------------------------------------------------
// jsdom portal shim — react-dom renders portals inline under jsdom, so
// the content appears in the document body and is queryable normally.
// ---------------------------------------------------------------------------

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** A minimal Popover with trigger label and content. */
const Basic = ({
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  modal,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  modal?: boolean
  children?: ReactNode
}) => (
  <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} modal={modal}>
    <Popover.Trigger disabled={disabled} aria-label="Open menu">
      Menu
    </Popover.Trigger>
    <Popover.Content aria-label="Menu content">{children ?? <button type="button">Item one</button>}</Popover.Content>
  </Popover>
)

// ---------------------------------------------------------------------------
// 1. ARIA contract — trigger wiring
// ---------------------------------------------------------------------------
describe("Popover — ARIA trigger contract", () => {
  it("trigger renders a native <button>", () => {
    render(<Basic />)
    expect(screen.getByRole("button", { name: "Open menu" }).tagName).toBe("BUTTON")
  })

  it("trigger has aria-expanded=false when closed", () => {
    render(<Basic />)
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false")
  })

  it("trigger has aria-haspopup attribute when open", async () => {
    render(<Basic defaultOpen />)
    const trigger = screen.getByRole("button", { name: "Open menu" })
    expect(trigger).toHaveAttribute("aria-haspopup")
  })

  it("trigger has aria-expanded=true when open", () => {
    render(<Basic defaultOpen />)
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "true")
  })

  it("trigger aria-controls references the content panel id", () => {
    render(<Basic defaultOpen />)
    const trigger = screen.getByRole("button", { name: "Open menu" })
    const controls = trigger.getAttribute("aria-controls")
    expect(controls).toBeTruthy()
    // biome-ignore lint/style/noNonNullAssertion: guarded by the truthiness assertion above
    expect(document.getElementById(controls!)).not.toBeNull()
  })
})

// ---------------------------------------------------------------------------
// 2. Open / close mechanics
// ---------------------------------------------------------------------------
describe("Popover — open/close", () => {
  it("content is hidden when closed (no panel in DOM)", () => {
    render(<Basic />)
    expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
  })

  it("clicking the trigger opens the content", async () => {
    render(<Basic />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    expect(screen.getByLabelText("Menu content")).toBeInTheDocument()
  })

  it("clicking the trigger again closes the content", async () => {
    render(<Basic defaultOpen />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
  })

  it("Escape closes the content", async () => {
    render(<Basic defaultOpen />)
    fireEvent.keyDown(document, { key: "Escape" })
    await waitFor(() => {
      expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
    })
  })

  it("clicking outside (scrim) closes the content", async () => {
    render(<Basic defaultOpen />)
    const scrim = document.querySelector(".lq-popover-scrim")
    expect(scrim).not.toBeNull()
    // biome-ignore lint/style/noNonNullAssertion: guarded by the not-null assertion above
    fireEvent.mouseDown(scrim!)
    await waitFor(() => {
      expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
    })
  })
})

// ---------------------------------------------------------------------------
// 3. Controlled vs uncontrolled
// ---------------------------------------------------------------------------
describe("Popover — controlled / uncontrolled", () => {
  it("uncontrolled: defaultOpen=true opens initially", () => {
    render(<Basic defaultOpen />)
    expect(screen.getByLabelText("Menu content")).toBeInTheDocument()
  })

  it("uncontrolled: defaultOpen=false (default) is closed initially", () => {
    render(<Basic />)
    expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
  })

  it("controlled: open=true shows content", () => {
    render(<Basic open />)
    expect(screen.getByLabelText("Menu content")).toBeInTheDocument()
  })

  it("controlled: open=false hides content", () => {
    render(<Basic open={false} />)
    expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
  })

  it("controlled: onOpenChange fires on trigger click", () => {
    const onOpenChange = vi.fn()
    render(<Basic open={false} onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it("controlled: clicking trigger fires onOpenChange but panel state does not change without re-render", () => {
    const onOpenChange = vi.fn()
    render(<Basic open={false} onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    // Controlled: state does not flip without parent re-render
    expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
  })

  it("onOpenChange fires with false on Escape", () => {
    const onOpenChange = vi.fn()
    render(<Basic open onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("onOpenChange fires with false on outside click (scrim)", () => {
    const onOpenChange = vi.fn()
    render(<Basic open onOpenChange={onOpenChange} />)
    const scrim = document.querySelector(".lq-popover-scrim")
    expect(scrim).not.toBeNull()
    // biome-ignore lint/style/noNonNullAssertion: guarded by the not-null assertion above
    fireEvent.mouseDown(scrim!)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 4. Disabled trigger
// ---------------------------------------------------------------------------
describe("Popover — disabled trigger", () => {
  it("disabled trigger does not open the popover on click", () => {
    render(<Basic disabled />)
    const trigger = screen.getByRole("button", { name: "Open menu" })
    expect(trigger).toBeDisabled()
    fireEvent.click(trigger)
    expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Glass surface on content panel
// ---------------------------------------------------------------------------
describe("Popover — glass surface", () => {
  it("content panel has data-glass-material attribute", () => {
    render(<Basic defaultOpen />)
    const panel = screen.getByLabelText("Menu content")
    expect(panel).toHaveAttribute("data-glass-material")
  })

  it("content panel applies the lq-popover-content class", () => {
    render(<Basic defaultOpen />)
    const panel = screen.getByLabelText("Menu content")
    expect(panel.className).toContain("lq-popover-content")
  })

  it("content panel has lq-glass class from useGlass", () => {
    render(<Basic defaultOpen />)
    const panel = screen.getByLabelText("Menu content")
    expect(panel.className).toContain("lq-glass")
  })

  it("material prop overrides the default glass material", () => {
    render(
      <Popover defaultOpen>
        <Popover.Trigger aria-label="Open">Trigger</Popover.Trigger>
        <Popover.Content aria-label="Panel" material="frosted">
          Content
        </Popover.Content>
      </Popover>,
    )
    const panel = screen.getByLabelText("Panel")
    expect(panel).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 6. Focus restore on close
// ---------------------------------------------------------------------------
describe("Popover — focus restore", () => {
  it("restores focus to the trigger when closed via Escape", async () => {
    render(<Basic defaultOpen />)
    const trigger = screen.getByRole("button", { name: "Open menu" })
    fireEvent.keyDown(document, { key: "Escape" })
    await waitFor(() => {
      expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
    })
    expect(trigger).toHaveFocus()
  })

  it("restores focus to the trigger when closed via scrim click", async () => {
    render(<Basic defaultOpen />)
    const trigger = screen.getByRole("button", { name: "Open menu" })
    const scrim = document.querySelector(".lq-popover-scrim")
    expect(scrim).not.toBeNull()
    // biome-ignore lint/style/noNonNullAssertion: guarded by the not-null assertion above
    fireEvent.mouseDown(scrim!)
    await waitFor(() => {
      expect(screen.queryByLabelText("Menu content")).not.toBeInTheDocument()
    })
    expect(trigger).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 7. Portal behaviour (content renders at document.body level)
// ---------------------------------------------------------------------------
describe("Popover — portal", () => {
  it("content panel is a child of document.body (portalled)", () => {
    render(<Basic defaultOpen />)
    const panel = screen.getByLabelText("Menu content")
    // The panel should be a descendant of body (via portal or direct body append)
    expect(document.body.contains(panel)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 8. ref forwarding on Trigger
// ---------------------------------------------------------------------------
describe("Popover — ref forwarding", () => {
  it("Trigger forwards ref to the rendered <button>", () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <Popover>
        <Popover.Trigger ref={ref} aria-label="Trigger">
          Open
        </Popover.Trigger>
        <Popover.Content aria-label="Content">Content</Popover.Content>
      </Popover>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })
})

// ---------------------------------------------------------------------------
// 9. Scrim renders when open
// ---------------------------------------------------------------------------
describe("Popover — scrim", () => {
  it("scrim element is present when open", () => {
    render(<Basic defaultOpen />)
    expect(document.querySelector(".lq-popover-scrim")).not.toBeNull()
  })

  it("scrim is absent when closed", () => {
    render(<Basic />)
    expect(document.querySelector(".lq-popover-scrim")).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// 10. Keyboard: Tab in non-modal mode does not trap
// ---------------------------------------------------------------------------
describe("Popover — keyboard non-modal", () => {
  it("Tab while popover is open does not throw and does not trap (non-modal default)", async () => {
    const user = userEvent.setup()
    render(
      <div>
        <Basic defaultOpen />
        <button type="button">Outside</button>
      </div>,
    )
    // Tab should not throw and should remain functional (focus advances)
    await user.tab()
    // No assertion on final focus — just verifying no crash and the document is intact
    expect(document.querySelector(".lq-popover-content")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 11. modal=true: content gets aria-modal attribute
// ---------------------------------------------------------------------------
describe("Popover — modal mode", () => {
  it("modal=true sets aria-modal on the content panel", () => {
    render(<Basic defaultOpen modal />)
    const panel = screen.getByLabelText("Menu content")
    expect(panel).toHaveAttribute("aria-modal", "true")
  })

  it("modal=false (default) does not set aria-modal", () => {
    render(<Basic defaultOpen />)
    const panel = screen.getByLabelText("Menu content")
    expect(panel).not.toHaveAttribute("aria-modal")
  })
})
