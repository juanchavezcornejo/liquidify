/**
 * Unit suite for the Dialog component (LQ-748, spec.md).
 *
 * Dialog is the public promotion of the internal shared `<Modal>` primitive —
 * the generic titled modal container of which `Alert` is the rigid preset. It
 * composes the shared `Overlay` (scrim + centering + focus trap + dismissal)
 * with `Modal` (`role="dialog"`, aria auto-wiring) and adds: arbitrary
 * `children` body content (or a convenience `description` string), an
 * optional accessory slot, a public `size` axis (`small · regular · large`,
 * ADR-0023 `SizedPresentationalProps`), and a role-coded action-button row.
 *
 * PHASE-5 TEST-FIRST SCAFFOLD (LQ-748): `dialog.tsx` is still the skeleton
 * stub (renders one unconditional glass surface, ignores `open`/actions/body
 * entirely) — every test below is RED against it. The real implementation
 * (composing `Overlay` + `Modal`, wiring the action collection, the
 * content-driven layout, the dismiss-path invariant) lands in `/implement`.
 *
 * Coverage target (ADR-0002): 100% line, once implemented.
 *
 * Mutation probe (ADR-0002, to re-confirm at `/implement`): drop the
 * `setOpen(false)` after an action's `onClick` (leave it open) — the
 * "pressing an action closes the dialog" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, type ReactElement, StrictMode, useState } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Dialog } from "./dialog"

afterEach(() => {
  cleanup()
})

const okAction = [{ id: "ok", label: "OK" }] as const

// ---------------------------------------------------------------------------
// 1. Open / closed
// ---------------------------------------------------------------------------
const ControlledDialogHarness = (): ReactElement => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        trigger
      </button>
      <Dialog title="Saved" actions={okAction} open={open} onOpenChange={setOpen} />
    </>
  )
}

describe("Dialog — open/closed", () => {
  it("renders nothing while closed", () => {
    render(<Dialog title="Saved" actions={okAction} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the dialog card when open", () => {
    render(<Dialog title="Saved" description="Your changes were saved." actions={okAction} defaultOpen />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(document.querySelector(".lq-dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Title + description / children body
// ---------------------------------------------------------------------------
describe("Dialog — title + description/body", () => {
  it("renders the title and labels the dialog with it", () => {
    render(<Dialog title="Delete file?" actions={okAction} defaultOpen />)
    const dialog = screen.getByRole("dialog")
    const labelledby = dialog.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Delete file?")
  })

  it("renders the description and describes the dialog with it", () => {
    render(<Dialog title="Delete file?" description="This can’t be undone." actions={okAction} defaultOpen />)
    const dialog = screen.getByRole("dialog")
    const describedby = dialog.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    expect(document.getElementById(describedby as string)).toHaveTextContent("This can’t be undone.")
  })

  it("omits aria-describedby and the body node when there is no description/children (title-only)", () => {
    render(<Dialog title="Bookmarked" actions={okAction} defaultOpen />)
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-describedby")
    expect(document.querySelector(".lq-dialog-body")).not.toBeInTheDocument()
  })

  it("renders arbitrary children as the body (the generic superset over Alert's message)", () => {
    render(
      <Dialog title="Pick a plan" actions={okAction} defaultOpen>
        <ul>
          <li>Basic</li>
          <li>Pro</li>
        </ul>
      </Dialog>,
    )
    expect(screen.getByRole("dialog")).toHaveTextContent("Basic")
    expect(screen.getByRole("dialog")).toHaveTextContent("Pro")
  })

  it("wires aria-describedby to children body content too", () => {
    render(
      <Dialog title="Pick a plan" actions={okAction} defaultOpen>
        <p>Choose a plan to continue.</p>
      </Dialog>,
    )
    const dialog = screen.getByRole("dialog")
    const describedby = dialog.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    expect(document.getElementById(describedby as string)).toHaveTextContent("Choose a plan to continue.")
  })
})

// ---------------------------------------------------------------------------
// 3. Actions
// ---------------------------------------------------------------------------
describe("Dialog — actions", () => {
  it("renders one button per action with its label", () => {
    render(
      <Dialog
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
      <Dialog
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
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).not.toHaveAttribute("data-role")
  })

  it("runs onClick then closes when an action is pressed (uncontrolled)", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Dialog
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
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3b. Collection identity (§16.6 — key by `id`, not role+label)
// ---------------------------------------------------------------------------
describe("Dialog — collection identity", () => {
  it("supports two actions with the same label but distinct id — no React key collision", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const a = vi.fn()
    const b = vi.fn()
    render(
      <Dialog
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
    const collided = spy.mock.calls.some((args) =>
      args.some((arg) => typeof arg === "string" && arg.includes("same key")),
    )
    expect(collided).toBe(false)
    fireEvent.click(buttons[0] as HTMLElement)
    expect(a).toHaveBeenCalledOnce()
    expect(b).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it("dev-warns on a duplicate action id (the first occurrence wins)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <Dialog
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

  it("dev-warns on an empty actions collection (a dialog needs ≥1 dismiss path)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<Dialog title="Saved" actions={[]} defaultOpen />)
    const warned = spy.mock.calls.some((args) => args.some((arg) => typeof arg === "string" && arg.includes("actions")))
    expect(warned).toBe(true)
    spy.mockRestore()
  })

  it("keys by id, not position: a reorder keeps the disabled state with its action object", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <Dialog
        title="Go?"
        actions={[
          { id: "a", label: "Go" },
          { id: "b", label: "Go", disabled: true },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getAllByRole("button", { name: "Go" })[1]).toBeDisabled()
    rerender(
      <Dialog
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
      <Dialog
        title="Saved"
        // @ts-expect-error — every DialogAction requires a stable, consumer-supplied `id`
        actions={[{ label: "OK" }]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Action layout (2 → row, else stack)
// ---------------------------------------------------------------------------
describe("Dialog — action layout", () => {
  it("lays two actions out side by side (row)", () => {
    render(
      <Dialog
        title="Delete file?"
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-dialog-actions")).toHaveAttribute("data-layout", "row")
  })

  it("stacks a single action", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    expect(document.querySelector(".lq-dialog-actions")).toHaveAttribute("data-layout", "stack")
  })

  it("emphasizes the chosen action while keeping the cancel button neutral", () => {
    render(
      <Dialog
        title="Save changes?"
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "save", label: "Save", prominent: true },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("data-variant", "plain")
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-variant", "borderedProminent")
  })

  it("stacks three actions in declaration order (no reordering)", () => {
    render(
      <Dialog
        title="Unsaved changes"
        actions={[
          { id: "save", label: "Save" },
          { id: "discard", label: "Discard", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    const footer = document.querySelector(".lq-dialog-actions") as HTMLElement
    expect(footer).toHaveAttribute("data-layout", "stack")
    const labels = Array.from(footer.querySelectorAll("button")).map((b) => b.textContent)
    expect(labels).toEqual(["Save", "Discard", "Cancel"])
  })
})

// ---------------------------------------------------------------------------
// 5. Accessory slot
// ---------------------------------------------------------------------------
describe("Dialog — accessory", () => {
  it("renders accessory content above the actions, as a flat well (not glass-on-glass)", () => {
    render(
      <Dialog title="Rename" description="Enter a new name." actions={okAction} defaultOpen>
        <input aria-label="Name" placeholder="Name" />
      </Dialog>,
    )
    expect(document.querySelector(".lq-dialog-accessory")).toBeInTheDocument()
    expect(screen.getByLabelText("Name")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. Controlled / dismissal (ad hoc — the closed-state-cannot-self-open case
//    the shared harness cannot drive; see the ten-case matrix below for the
//    reverse direction).
// ---------------------------------------------------------------------------
describe("Dialog — controlled / dismissal", () => {
  it("controlled open prop drives visibility; an action only notifies", () => {
    const onOpenChange = vi.fn()
    render(<Dialog title="Saved" actions={okAction} open onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("Escape closes via the Overlay scaffold", () => {
    const onOpenChange = vi.fn()
    render(<Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("a scrim tap dismisses; a tap inside the card does not", () => {
    const onOpenChange = vi.fn()
    render(<Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.pointerDown(screen.getByRole("dialog"))
    expect(onOpenChange).not.toHaveBeenCalled()
    fireEvent.pointerDown(document.body)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("drives open state from a parent (controlled round-trip)", () => {
    render(<ControlledDialogHarness />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "trigger" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("ignores a later defaultOpen change (uncontrolled seed is read once)", () => {
    const { rerender } = render(<Dialog title="Saved" actions={okAction} defaultOpen={false} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    rerender(<Dialog title="Saved" actions={okAction} defaultOpen={true} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("dev-warns when the open prop switches controlled → uncontrolled", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(<Dialog title="Saved" actions={okAction} open onOpenChange={vi.fn()} />)
    rerender(<Dialog title="Saved" actions={okAction} onOpenChange={vi.fn()} />)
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
        <Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />
      </StrictMode>,
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 6a. Dismiss-path invariant + dismissible forwarding
// ---------------------------------------------------------------------------
describe("Dialog — dismiss-path invariant", () => {
  it("dev-warns when dismissible={false} and every action is disabled (no escape)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <Dialog title="Stuck" actions={[{ id: "ok", label: "OK", disabled: true }]} dismissible={false} defaultOpen />,
    )
    const warned = spy.mock.calls.some((args) => args.some((arg) => typeof arg === "string" && arg.includes("dismiss")))
    expect(warned).toBe(true)
    spy.mockRestore()
  })

  it("dev-warns when dismissible={false} and actions is empty (no escape)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<Dialog title="Stuck" actions={[]} dismissible={false} defaultOpen />)
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it("does NOT warn when dismissible={false} but an enabled action is the dismiss path", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const onOpenChange = vi.fn()
    render(
      <Dialog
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
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    spy.mockRestore()
  })
})

describe("Dialog — dismissible forwarding", () => {
  it("dismissible={false} blocks Escape dismissal", () => {
    const onOpenChange = vi.fn()
    render(<Dialog title="Blocking" actions={okAction} dismissible={false} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("dismissible={false} blocks a scrim/backdrop pointer dismissal", () => {
    const onOpenChange = vi.fn()
    render(<Dialog title="Blocking" actions={okAction} dismissible={false} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.pointerDown(document.body)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("the default (dismissible unset) allows Escape dismissal", () => {
    const onOpenChange = vi.fn()
    render(<Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 6b. Focus (Overlay matrix — focus enters, is trapped, and returns)
// ---------------------------------------------------------------------------
describe("Dialog — focus (Overlay matrix)", () => {
  it("moves focus into the dialog on open (first focusable action)", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).toHaveFocus()
  })

  it("returns focus to the invoking element on close", () => {
    render(<ControlledDialogHarness />)
    const trigger = screen.getByRole("button", { name: "trigger" })
    trigger.focus()
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(trigger).toHaveFocus()
  })

  it("marks the background inert + aria-hidden while open", () => {
    render(
      <>
        <main>background content</main>
        <Dialog title="Saved" actions={okAction} defaultOpen />
      </>,
    )
    const main = document.querySelector("main") as HTMLElement
    expect(main).toHaveAttribute("aria-hidden", "true")
    expect(main).toHaveProperty("inert", true)
  })
})

// ---------------------------------------------------------------------------
// 6c. Disabled actions (Shape N — native disabled, no aria-disabled)
// ---------------------------------------------------------------------------
describe("Dialog — disabled actions", () => {
  it("renders a disabled action as a native disabled button with no aria-disabled (Shape N)", () => {
    render(<Dialog title="Saved" actions={[{ id: "ok", label: "OK", disabled: true }]} defaultOpen />)
    const button = screen.getByRole("button", { name: "OK" })
    expect(button).toBeDisabled()
    expect(button).not.toHaveAttribute("aria-disabled")
  })

  it("a disabled action neither fires onClick nor closes", () => {
    const actionClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Dialog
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
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).toBeEnabled()
  })
})

// ---------------------------------------------------------------------------
// 6d. Callback contract (order + arity, charter §8)
// ---------------------------------------------------------------------------
describe("Dialog — callback contract", () => {
  it("an action press fires onClick once, THEN onOpenChange(false) once, in that order", () => {
    const order: string[] = []
    const actionClick = vi.fn(() => order.push("press"))
    const onOpenChange = vi.fn(() => order.push("open"))
    render(
      <Dialog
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
    render(<Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 6e. Typography defaults + the labelProps / descriptionProps seam (ADR-0028)
// ---------------------------------------------------------------------------
describe("Dialog — typography", () => {
  it("a title paired with a description is the title3 style, bold weight, primary colour", () => {
    render(<Dialog title="Delete file?" description="This can’t be undone." actions={okAction} defaultOpen />)
    const title = document.querySelector(".lq-dialog-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-variant", "title3")
    expect(title).toHaveAttribute("data-color", "primary")
    expect(title).toHaveAttribute("data-weight", "bold")
  })

  it("a title-only dialog (no description/body) takes the body role: body style, default weight, secondary colour", () => {
    render(<Dialog title="Bookmarked" actions={okAction} defaultOpen />)
    const title = document.querySelector(".lq-dialog-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-variant", "body")
    expect(title).toHaveAttribute("data-color", "secondary")
    expect(title).not.toHaveAttribute("data-weight")
  })

  it("description is the body style, default weight, secondary colour", () => {
    render(<Dialog title="Delete file?" description="This can’t be undone." actions={okAction} defaultOpen />)
    const description = document.querySelector(".lq-dialog-body [data-variant]") as HTMLElement
    expect(description).toHaveAttribute("data-variant", "body")
    expect(description).toHaveAttribute("data-color", "secondary")
    expect(description).not.toHaveAttribute("data-weight")
  })

  it("labelProps spreads last, overriding the computed title weight", () => {
    render(
      <Dialog
        title="Delete file?"
        description="This can’t be undone."
        actions={okAction}
        labelProps={{ weight: "regular" }}
        defaultOpen
      />,
    )
    const title = document.querySelector(".lq-dialog-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-weight", "regular")
  })

  it("descriptionProps spreads last, overriding the computed description colour", () => {
    render(
      <Dialog
        title="Delete file?"
        description="This can’t be undone."
        actions={okAction}
        descriptionProps={{ color: "primary" }}
        defaultOpen
      />,
    )
    const description = document.querySelector(".lq-dialog-body [data-variant]") as HTMLElement
    expect(description).toHaveAttribute("data-color", "primary")
  })
})

// ---------------------------------------------------------------------------
// 6f. Action buttons compose <Button>
// ---------------------------------------------------------------------------
describe("Dialog — action buttons", () => {
  it("each action is a plain <Button> carrying the shared tonal-fill class", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    const button = screen.getByRole("button", { name: "OK" })
    expect(button).toHaveClass("lq-button")
    expect(button).toHaveClass("lq-dialog-action")
    expect(button).toHaveAttribute("data-variant", "plain")
  })
})

// ---------------------------------------------------------------------------
// 7. Accessibility (axe)
// ---------------------------------------------------------------------------
describe("Dialog — a11y", () => {
  it("has no axe-detectable violations when open", async () => {
    render(
      <Dialog
        title="Delete file?"
        description="This can’t be undone."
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
describe("Dialog — glass surface", () => {
  it("the card is a glass surface and forwards material + className", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen material="frosted" className="extra" />)
    const card = document.querySelector(".lq-dialog") as HTMLElement
    expect(card).toHaveClass("lq-glass")
    expect(card).toHaveClass("extra")
    expect(card).toHaveAttribute("data-glass-material", "frosted")
  })

  it("defaults the card material to regular when none is given", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    expect(document.querySelector(".lq-dialog")).toHaveAttribute("data-glass-material", "regular")
  })
})

// ---------------------------------------------------------------------------
// 9. Size — Dialog's public differentiator from Alert (ADR-0023 amendment,
//    `SizedPresentationalProps`)
// ---------------------------------------------------------------------------
describe("Dialog — size", () => {
  it("defaults to regular", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen />)
    expect(document.querySelector(".lq-dialog")).toHaveAttribute("data-size", "regular")
  })

  it("renders the small size", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen size="small" />)
    expect(document.querySelector(".lq-dialog")).toHaveAttribute("data-size", "small")
  })

  it("renders the large size", () => {
    render(<Dialog title="Saved" actions={okAction} defaultOpen size="large" />)
    expect(document.querySelector(".lq-dialog")).toHaveAttribute("data-size", "large")
  })

  it("type-rejects an off-scale size (@ts-expect-error)", () => {
    render(
      <Dialog
        title="Saved"
        actions={okAction}
        defaultOpen
        // @ts-expect-error — DialogSize is small · regular · large only
        size="xlarge"
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. Truthful prop base (charter §4): ref reaches the dialog <div>
// ---------------------------------------------------------------------------
describe("Dialog — ref forwarding (charter §4)", () => {
  it("forwards ref to the rendered dialog card — an HTMLDivElement carrying the content", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Dialog title="Saved" actions={okAction} defaultOpen ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(document.body.contains(ref.current)).toBe(true)
    expect(ref.current?.contains(screen.getByRole("button", { name: "OK" }))).toBe(true)
  })

  it("leaves ref null while closed", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Dialog title="Saved" actions={okAction} ref={ref} />)
    expect(ref.current).toBeNull()
  })

  it("type-rejects a ref typed to the wrong element (@ts-expect-error)", () => {
    const wrong = createRef<HTMLSpanElement>()
    render(
      <Dialog
        title="Saved"
        actions={okAction}
        defaultOpen
        // @ts-expect-error — ref narrows to Ref<HTMLDivElement>
        ref={wrong}
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 11. SSR + teardown (§8 canonical contracts)
// ---------------------------------------------------------------------------
describe("Dialog — SSR", () => {
  it("renderToString of a closed Dialog emits nothing and does not throw", () => {
    expect(renderToString(<Dialog title="Saved" actions={okAction} />)).toBe("")
  })
})

describe("Dialog — teardown", () => {
  it("unmounting while open removes the document Escape listener (no leak)", () => {
    const onOpenChange = vi.fn()
    const { unmount } = render(<Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />)
    unmount()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("StrictMode mount + unmount leaves no residual Escape listener", () => {
    const onOpenChange = vi.fn()
    const { unmount } = render(
      <StrictMode>
        <Dialog title="Saved" actions={okAction} defaultOpen onOpenChange={onOpenChange} />
      </StrictMode>,
    )
    unmount()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite. Dialog cannot self-open from
// closed (nothing renders to interact with, mirroring Alert's stance), so —
// like Banner — the matrix is driven from an `initial: true` seed and the
// real user gesture is an action press that CLOSES the dialog.
// ---------------------------------------------------------------------------
describeControlledStateContract<boolean>({
  componentName: "Dialog",
  propName: "open",
  initial: true,
  other: false,
  expectedRequest: false,
  element: ({ value, defaultValue, onChange }) => (
    <Dialog title="Saved" actions={okAction} open={value} defaultOpen={defaultValue} onOpenChange={onChange} />
  ),
  readValue: () => screen.queryByRole("dialog") !== null,
  requestChange: () => fireEvent.click(screen.getByRole("button", { name: "OK" })),
  ssrMarker: (open) => (open ? 'role="dialog"' : ""),
  silentInteractions: [
    {
      name: "a disabled action press",
      element: (onChange) => (
        <Dialog
          title="Saved"
          actions={[{ id: "ok", label: "OK", disabled: true }]}
          defaultOpen
          onOpenChange={onChange}
        />
      ),
      interact: () => fireEvent.click(screen.getByRole("button", { name: "OK" })),
    },
    {
      name: "Escape when dismissible={false}",
      element: (onChange) => (
        <Dialog title="Saved" actions={okAction} defaultOpen dismissible={false} onOpenChange={onChange} />
      ),
      interact: () => fireEvent.keyDown(document, { key: "Escape" }),
    },
  ],
})

describe("Dialog conditional scrolling and stable refs", () => {
  it("enables scrolling only while content exceeds the cap and disconnects observation", () => {
    const observers: Array<{
      callback: ResizeObserverCallback
      observe: ReturnType<typeof vi.fn>
      disconnect: ReturnType<typeof vi.fn>
    }> = []
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn()
        unobserve = vi.fn()
        disconnect = vi.fn()
        constructor(readonly callback: ResizeObserverCallback) {
          observers.push(this)
        }
      },
    )
    try {
      const view = render(
        <Dialog title="Scroll test" actions={okAction} defaultOpen>
          <p>Body</p>
        </Dialog>,
      )
      const card = screen.getByRole("dialog")
      expect(card).not.toHaveAttribute("data-scrollable")
      let contentHeight = 1200
      Object.defineProperty(card, "scrollHeight", { configurable: true, get: () => contentHeight })
      Object.defineProperty(card, "clientHeight", { configurable: true, get: () => 804 })
      const observer = observers.find((item) =>
        item.observe.mock.calls.some(([element]) => element === card.querySelector(".lq-dialog-body")),
      )
      if (observer === undefined) throw new Error("Dialog slots were not observed")
      observer.callback([], observer as unknown as ResizeObserver)
      expect(card).toHaveAttribute("data-scrollable")
      contentHeight = 200
      observer.callback([], observer as unknown as ResizeObserver)
      expect(card).not.toHaveAttribute("data-scrollable")
      view.unmount()
      expect(observer.disconnect).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it("keeps the same consumer callback attached while title content updates", () => {
    const detach = vi.fn()
    const ref = vi.fn((_node: HTMLDivElement | null) => detach)
    const view = render(<Dialog title="First" actions={okAction} defaultOpen ref={ref} />)
    const card = screen.getByRole("dialog")
    view.rerender(<Dialog title="Second" actions={okAction} defaultOpen ref={ref} />)
    expect(ref).toHaveBeenCalledExactlyOnceWith(card)
    expect(detach).not.toHaveBeenCalled()
    view.unmount()
    expect(detach).toHaveBeenCalledTimes(1)
  })
})

it("disconnects card observation on animated close and attaches a fresh observer on reopen", () => {
  const observers: Array<{
    callback: ResizeObserverCallback
    observe: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }> = []
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
      constructor(readonly callback: ResizeObserverCallback) {
        observers.push(this)
      }
    },
  )
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  try {
    const view = render(
      <Dialog title="Animated" actions={okAction} open>
        <p>Body</p>
      </Dialog>,
    )
    const card = screen.getByRole("dialog")
    const body = card.querySelector(".lq-dialog-body")
    const observer = observers.find((item) => item.observe.mock.calls.some(([element]) => element === body))
    if (observer === undefined) throw new Error("Dialog observer missing")
    view.rerender(
      <Dialog title="Animated" actions={okAction} open={false}>
        <p>Body</p>
      </Dialog>,
    )
    expect(card).toBeInTheDocument()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
    expect(observers.filter((item) => item.observe.mock.calls.some(([element]) => element === body))).toHaveLength(1)
    const panel = document.querySelector(".lq-overlay-panel")
    if (panel === null) throw new Error("Exiting panel missing")
    fireEvent.animationEnd(panel, { animationName: "lq-overlay-panel-out" })
    expect(card).not.toBeInTheDocument()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
    view.rerender(
      <Dialog title="Animated" actions={okAction} open>
        <p>Body</p>
      </Dialog>,
    )
    const reopened = screen.getByRole("dialog")
    expect(reopened).not.toBe(card)
    const reopenedObserver = observers.find((item) =>
      item.observe.mock.calls.some(([element]) => element === reopened.querySelector(".lq-dialog-body")),
    )
    if (reopenedObserver === undefined) throw new Error("Reopened observer missing")
    view.unmount()
    expect(reopenedObserver.disconnect).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})
