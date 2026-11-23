/**
 * Unit suite for the Alert component (LQ-730).
 *
 * Alert is the modal dialog — the web analogue of SwiftUI
 * `.alert(_:isPresented:actions:message:)`. It composes the `Overlay` scaffold
 * (scrim + centering + focus trap + dismissal) and owns the card content: a
 * bold title, an optional secondary message, an optional accessory slot, and a
 * row of role-coded action buttons that run `onClick` then close.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `setOpen(false)` after an action's
 * `onClick` (leave it open) — the "pressing an action closes the alert" test
 * goes red.
 *
 * Phase 3 migration (LQ-747): `AlertAction` gains a required, consumer-supplied
 * `id` (collection identity, §16.6); the title/message route through the shared
 * `TextLabel` seam (`labelProps` / `messageProps`, ADR-0028); the open triad
 * runs on the shared `useControllableState`; `ref` narrows to
 * `Ref<HTMLDivElement>`; and a dev-mode dismiss-path invariant warns on the
 * degenerate unescapable-modal configs.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, type ReactElement, StrictMode, useState } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Alert } from "./alert"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Open / closed
// ---------------------------------------------------------------------------
describe("Alert — open/closed", () => {
  it("renders nothing while closed", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the dialog card when open", () => {
    render(<Alert title="Saved" message="Your changes were saved." actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(document.querySelector(".lq-alert")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Title + message
// ---------------------------------------------------------------------------
describe("Alert — title + message", () => {
  it("renders the title and labels the dialog with it", () => {
    render(<Alert title="Delete file?" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    const dialog = screen.getByRole("dialog")
    const labelledby = dialog.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Delete file?")
  })

  it("renders the message and describes the dialog with it", () => {
    render(
      <Alert title="Delete file?" message="This can’t be undone." actions={[{ id: "ok", label: "OK" }]} defaultOpen />,
    )
    const dialog = screen.getByRole("dialog")
    const describedby = dialog.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    expect(document.getElementById(describedby as string)).toHaveTextContent("This can’t be undone.")
  })

  it("omits aria-describedby and the message node when there is no message (title-only)", () => {
    render(<Alert title="Bookmarked" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-describedby")
    expect(document.querySelector(".lq-alert-message")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Actions
// ---------------------------------------------------------------------------
describe("Alert — actions", () => {
  it("renders one button per action with its label", () => {
    render(
      <Alert
        title="Unsaved changes"
        actions={[
          { id: "save", label: "Save" },
          { id: "discard", label: "Discard", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Discard" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
  })

  it("stamps data-role per action, defaulting to 'default'", () => {
    render(
      <Alert
        title="Delete file?"
        actions={[
          { id: "delete", label: "Delete", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("data-role", "destructive")
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("data-role", "cancel")
  })

  it("leaves a role-less action neutral (no data-role — a plain Button)", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).not.toHaveAttribute("data-role")
  })

  it("runs onClick then closes when an action is pressed (uncontrolled)", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Alert
        title="Saved"
        actions={[{ id: "ok", label: "OK", onClick: actionClick }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(actionClick).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("an action without onClick still closes", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3b. Collection identity (audit §6.5, §16.6 — key by `id`, not role+label)
// ---------------------------------------------------------------------------
describe("Alert — collection identity", () => {
  it("supports two actions with the same label but distinct id — no React key collision", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const a = vi.fn()
    const b = vi.fn()
    render(
      <Alert
        title="Retry?"
        actions={[
          { id: "retry-fast", label: "Retry", onClick: a },
          { id: "retry-slow", label: "Retry", onClick: b },
        ]}
        defaultOpen
      />,
    )
    const buttons = screen.getAllByRole("button", { name: "Retry" })
    expect(buttons).toHaveLength(2)
    // Identity is `id`, label-independent — so no "same key" reconciliation
    // warning (which the old role+label keying triggered on duplicate labels).
    const collided = spy.mock.calls.some((args) =>
      args.some((arg) => typeof arg === "string" && arg.includes("same key")),
    )
    expect(collided).toBe(false)
    // Each row is independently wired to its own onClick.
    fireEvent.click(buttons[0] as HTMLElement)
    expect(a).toHaveBeenCalledOnce()
    expect(b).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it("dev-warns on a duplicate action id (the first occurrence wins)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <Alert
        title="Pick"
        actions={[
          { id: "dup", label: "First" },
          { id: "dup", label: "Second" },
        ]}
        defaultOpen
      />,
    )
    const warned = spy.mock.calls.some((args) =>
      args.some((arg) => typeof arg === "string" && arg.includes("duplicate collection id")),
    )
    expect(warned).toBe(true)
    spy.mockRestore()
  })

  it("dev-warns on an empty actions collection (an alert needs ≥1 action)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<Alert title="Saved" actions={[]} defaultOpen />)
    const warned = spy.mock.calls.some((args) => args.some((arg) => typeof arg === "string" && arg.includes("actions")))
    expect(warned).toBe(true)
    spy.mockRestore()
  })

  it("keys by id, not position: a reorder keeps the disabled state with its action object", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <Alert
        title="Go?"
        actions={[
          { id: "a", label: "Go" },
          { id: "b", label: "Go", disabled: true },
        ]}
        defaultOpen
      />,
    )
    // Initially the second row (id "b") is the disabled one.
    expect(screen.getAllByRole("button", { name: "Go" })[1]).toBeDisabled()
    // Reorder: id "b" moves to the front. Identity is by id, so the disabled
    // row follows its object to position 0 (no key collision reshuffle).
    rerender(
      <Alert
        title="Go?"
        actions={[
          { id: "b", label: "Go", disabled: true },
          { id: "a", label: "Go" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getAllByRole("button", { name: "Go" })[0]).toBeDisabled()
    expect(screen.getAllByRole("button", { name: "Go" })[1]).toBeEnabled()
    spy.mockRestore()
  })

  it("type-rejects an action without an id (@ts-expect-error)", () => {
    render(
      <Alert
        title="Saved"
        // @ts-expect-error — every AlertAction requires a stable, consumer-supplied `id`
        actions={[{ label: "OK" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Layout (2 → row, else stack)
// ---------------------------------------------------------------------------
describe("Alert — action layout", () => {
  it("lays two actions out side by side (row)", () => {
    render(
      <Alert
        title="Delete file?"
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-alert-actions")).toHaveAttribute("data-layout", "row")
  })

  it("stacks a single action", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert-actions")).toHaveAttribute("data-layout", "stack")
  })

  it("stacks three actions", () => {
    render(
      <Alert
        title="Unsaved changes"
        actions={[
          { id: "save", label: "Save" },
          { id: "discard", label: "Discard", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-alert-actions")).toHaveAttribute("data-layout", "stack")
  })
})

// ---------------------------------------------------------------------------
// 5. Accessory slot
// ---------------------------------------------------------------------------
describe("Alert — accessory", () => {
  it("renders accessory children above the actions", () => {
    render(
      <Alert title="Rename" message="Enter a new name." actions={[{ id: "ok", label: "OK" }]} defaultOpen>
        <input aria-label="Name" placeholder="Name" />
      </Alert>,
    )
    expect(document.querySelector(".lq-alert-accessory")).toBeInTheDocument()
    expect(screen.getByLabelText("Name")).toBeInTheDocument()
  })

  it("renders no accessory wrapper when there are no children", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert-accessory")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. Controlled / dismissal
// ---------------------------------------------------------------------------
describe("Alert — controlled / dismissal", () => {
  it("controlled open prop drives visibility; an action only notifies", () => {
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} open onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true → stays mounted (parent owns it).
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("Escape closes via the Overlay scaffold", () => {
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("drives open state from a parent (controlled round-trip)", () => {
    const Harness = (): ReactElement => {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            trigger
          </button>
          <Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} open={open} onOpenChange={setOpen} />
        </>
      )
    }
    render(<Harness />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "trigger" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("ignores a later defaultOpen change (uncontrolled seed is read once)", () => {
    const { rerender } = render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen={false} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    rerender(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen={true} />)
    // The seed is honoured only on the first render — a later flip does not reopen.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("dev-warns when the open prop switches controlled → uncontrolled", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} open onOpenChange={vi.fn()} />,
    )
    rerender(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} onOpenChange={vi.fn()} />)
    const warned = spy.mock.calls.some((args) =>
      args.some((arg) => typeof arg === "string" && arg.includes("controlled to uncontrolled")),
    )
    expect(warned).toBe(true)
    spy.mockRestore()
  })

  it("StrictMode: a single action press notifies onOpenChange exactly once", () => {
    const onOpenChange = vi.fn()
    render(
      <StrictMode>
        <Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />
      </StrictMode>,
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 6a. Dismiss-path invariant + dismissible forwarding (audit §7 P2 medium)
// ---------------------------------------------------------------------------
describe("Alert — dismiss-path invariant", () => {
  it("dev-warns when dismissible={false} and every action is disabled (no escape)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <Alert title="Stuck" actions={[{ id: "ok", label: "OK", disabled: true }]} dismissible={false} defaultOpen />,
    )
    const warned = spy.mock.calls.some((args) => args.some((arg) => typeof arg === "string" && arg.includes("dismiss")))
    expect(warned).toBe(true)
    spy.mockRestore()
  })

  it("dev-warns when dismissible={false} and actions is empty (no escape)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<Alert title="Stuck" actions={[]} dismissible={false} defaultOpen />)
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it("does NOT warn when dismissible={false} but an enabled action is the dismiss path", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const onOpenChange = vi.fn()
    render(
      <Alert
        title="OK?"
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel", disabled: true },
          { id: "ok", label: "OK" },
        ]}
        dismissible={false}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    const warnedNoPath = spy.mock.calls.some((args) =>
      args.some((arg) => typeof arg === "string" && arg.includes("dismiss")),
    )
    expect(warnedNoPath).toBe(false)
    // The enabled action still closes — it IS the dismiss path.
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    spy.mockRestore()
  })
})

describe("Alert — dismissible forwarding", () => {
  it("dismissible={false} blocks Escape dismissal", () => {
    const onOpenChange = vi.fn()
    render(
      <Alert
        title="Blocking"
        actions={[{ id: "ok", label: "OK" }]}
        dismissible={false}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("dismissible={false} blocks a scrim/backdrop pointer dismissal", () => {
    const onOpenChange = vi.fn()
    render(
      <Alert
        title="Blocking"
        actions={[{ id: "ok", label: "OK" }]}
        dismissible={false}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    // A pointer-down outside the dialog card (the scrim) must not dismiss.
    fireEvent.pointerDown(document.body)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("the default (dismissible unset) allows Escape dismissal", () => {
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 6b. Disabled actions (Shape N — native disabled, no aria-disabled)
// ---------------------------------------------------------------------------
describe("Alert — disabled actions", () => {
  it("renders a disabled action as a native disabled button with no aria-disabled (Shape N)", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK", disabled: true }]} defaultOpen />)
    const button = screen.getByRole("button", { name: "OK" })
    expect(button).toBeDisabled()
    expect(button).not.toHaveAttribute("aria-disabled")
  })

  it("a disabled action neither fires onClick nor closes", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Alert
        title="Saved"
        actions={[{ id: "ok", label: "OK", disabled: true, onClick: actionClick }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(actionClick).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("leaves an unset disabled as an enabled button", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).toBeEnabled()
  })

  it("renders every action disabled when all are disabled", () => {
    render(
      <Alert
        title="Saved"
        actions={[
          { id: "a", label: "A", disabled: true },
          { id: "b", label: "B", disabled: true },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("button", { name: "A" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "B" })).toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// 6c. Callback contract (order + arity, charter §8)
// ---------------------------------------------------------------------------
describe("Alert — callback contract", () => {
  it("an action press fires onClick once, THEN onOpenChange(false) once, in that order", () => {
    const order: string[] = []
    const actionClick = vi.fn(() => order.push("press"))
    const onOpenChange = vi.fn(() => order.push("open"))
    render(
      <Alert
        title="Saved"
        actions={[{ id: "ok", label: "OK", onClick: actionClick }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(actionClick).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(order).toEqual(["press", "open"])
  })

  it("Escape fires onOpenChange(false) once and no onClick", () => {
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 6d. Typography defaults + the labelProps / messageProps seam (ADR-0028)
// ---------------------------------------------------------------------------
describe("Alert — typography", () => {
  it("a title paired with a message is the title3 style, bold weight, primary colour", () => {
    render(
      <Alert title="Delete file?" message="This can’t be undone." actions={[{ id: "ok", label: "OK" }]} defaultOpen />,
    )
    const title = document.querySelector(".lq-alert-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-variant", "title3")
    expect(title).toHaveAttribute("data-color", "primary")
    expect(title).toHaveAttribute("data-weight", "bold")
  })

  it("a title-only alert (no message) takes the body role: body style, default weight, secondary colour", () => {
    render(<Alert title="Bookmarked" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    const title = document.querySelector(".lq-alert-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-variant", "body")
    expect(title).toHaveAttribute("data-color", "secondary")
    expect(title).not.toHaveAttribute("data-weight")
  })

  it("message is the body style, default weight, secondary colour", () => {
    render(
      <Alert title="Delete file?" message="This can’t be undone." actions={[{ id: "ok", label: "OK" }]} defaultOpen />,
    )
    const message = document.querySelector(".lq-alert-message [data-variant]") as HTMLElement
    expect(message).toHaveAttribute("data-variant", "body")
    expect(message).toHaveAttribute("data-color", "secondary")
    expect(message).not.toHaveAttribute("data-weight")
  })

  it("labelProps spreads last, overriding the computed title weight", () => {
    render(
      <Alert
        title="Delete file?"
        message="This can’t be undone."
        actions={[{ id: "ok", label: "OK" }]}
        labelProps={{ weight: "regular" }}
        defaultOpen
      />,
    )
    const title = document.querySelector(".lq-alert-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-weight", "regular")
  })

  it("messageProps spreads last, overriding the computed message colour", () => {
    render(
      <Alert
        title="Delete file?"
        message="This can’t be undone."
        actions={[{ id: "ok", label: "OK" }]}
        messageProps={{ color: "primary" }}
        defaultOpen
      />,
    )
    const message = document.querySelector(".lq-alert-message [data-variant]") as HTMLElement
    expect(message).toHaveAttribute("data-color", "primary")
  })
})

// ---------------------------------------------------------------------------
// 6e. Action buttons compose <Button>
// ---------------------------------------------------------------------------
describe("Alert — action buttons", () => {
  it("each action is a plain <Button> carrying the shared tonal-fill class", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    const button = screen.getByRole("button", { name: "OK" })
    expect(button).toHaveClass("lq-button")
    expect(button).toHaveClass("lq-alert-action")
    expect(button).toHaveAttribute("data-variant", "plain")
  })
})

// ---------------------------------------------------------------------------
// 7. Accessibility (axe)
// ---------------------------------------------------------------------------
describe("Alert — a11y", () => {
  it("has no axe-detectable violations when open", async () => {
    render(
      <Alert
        title="Delete file?"
        message="This can’t be undone."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
        defaultOpen
      />,
    )
    expect(await runAxeUnit(document.body)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 8. Glass surface
// ---------------------------------------------------------------------------
describe("Alert — glass surface", () => {
  it("the card is a glass surface and forwards material + className", () => {
    render(
      <Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen material="frosted" className="extra" />,
    )
    const card = document.querySelector(".lq-alert") as HTMLElement
    expect(card).toHaveClass("lq-glass")
    expect(card).toHaveClass("extra")
    expect(card).toHaveAttribute("data-glass-material", "frosted")
  })

  it("defaults the card material to frosted when none is given", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert")).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 9. Size — Alert is not sizable (ADR-0023); it fixes the Modal card to small
// ---------------------------------------------------------------------------
describe("Alert — size", () => {
  it("renders the card at the fixed small size", () => {
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert")).toHaveAttribute("data-size", "small")
  })
})

// ---------------------------------------------------------------------------
// 10. Truthful prop base (P0.B6 / charter §4): ref reaches the dialog <div>
// ---------------------------------------------------------------------------
describe("Alert — ref forwarding (charter §4)", () => {
  it("forwards ref to the rendered dialog card — an HTMLDivElement carrying the content", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(document.body.contains(ref.current)).toBe(true)
    // The semantic root owns the alert content.
    expect(ref.current?.contains(screen.getByRole("button", { name: "OK" }))).toBe(true)
  })

  it("leaves ref null while closed", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} ref={ref} />)
    expect(ref.current).toBeNull()
  })

  it("type-rejects a ref typed to the wrong element (@ts-expect-error)", () => {
    // The dialog card is a <div>; a Ref<HTMLSpanElement> must not be accepted.
    const wrong = createRef<HTMLSpanElement>()
    render(
      <Alert
        title="Saved"
        actions={[{ id: "ok", label: "OK" }]}
        defaultOpen
        // @ts-expect-error — ref narrows to Ref<HTMLDivElement>
        ref={wrong}
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

describe("Alert — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // @ts-expect-error — Alert does not support `tint`; it must not accept-and-ignore it
    render(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen tint="red" />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 11. SSR + teardown (§8 canonical contracts)
// ---------------------------------------------------------------------------
describe("Alert — SSR", () => {
  it("renderToString of a closed Alert emits nothing and does not throw", () => {
    // Overlay returns null while closed, so there is no portal to server-render.
    expect(renderToString(<Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} />)).toBe("")
  })
})

describe("Alert — teardown", () => {
  it("unmounting while open removes the document Escape listener (no leak)", () => {
    const onOpenChange = vi.fn()
    const { unmount } = render(
      <Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />,
    )
    unmount()
    // After unmount a stray document Escape must not reach a detached handler.
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("StrictMode mount + unmount leaves no residual Escape listener", () => {
    const onOpenChange = vi.fn()
    const { unmount } = render(
      <StrictMode>
        <Alert title="Saved" actions={[{ id: "ok", label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />
      </StrictMode>,
    )
    unmount()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
