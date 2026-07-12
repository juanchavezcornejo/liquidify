/**
 * Unit suite for the Alert component (LQ-730).
 *
 * Alert is the modal dialog — the web analogue of SwiftUI
 * `.alert(_:isPresented:actions:message:)`. It composes the `Overlay` scaffold
 * (scrim + centering + focus trap + dismissal) and owns the card content: a
 * bold title, an optional secondary message, an optional accessory slot, and a
 * row of role-coded action buttons that run `onPress` then close.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `setOpen(false)` after an action's
 * `onPress` (leave it open) — the "pressing an action closes the alert" test
 * goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, type ReactElement, useState } from "react"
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
    render(<Alert title="Saved" actions={[{ label: "OK" }]} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the dialog card when open", () => {
    render(<Alert title="Saved" message="Your changes were saved." actions={[{ label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(document.querySelector(".lq-alert")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Title + message
// ---------------------------------------------------------------------------
describe("Alert — title + message", () => {
  it("renders the title and labels the dialog with it", () => {
    render(<Alert title="Delete file?" actions={[{ label: "OK" }]} defaultOpen />)
    const dialog = screen.getByRole("dialog")
    const labelledby = dialog.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Delete file?")
  })

  it("renders the message and describes the dialog with it", () => {
    render(<Alert title="Delete file?" message="This can’t be undone." actions={[{ label: "OK" }]} defaultOpen />)
    const dialog = screen.getByRole("dialog")
    const describedby = dialog.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    expect(document.getElementById(describedby as string)).toHaveTextContent("This can’t be undone.")
  })

  it("omits aria-describedby and the message node when there is no message (title-only)", () => {
    render(<Alert title="Bookmarked" actions={[{ label: "OK" }]} defaultOpen />)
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
        actions={[{ label: "Save" }, { label: "Discard", role: "destructive" }, { label: "Cancel", role: "cancel" }]}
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
          { label: "Delete", role: "destructive" },
          { label: "Cancel", role: "cancel" },
        ]}
        defaultOpen
      />,
    )
    expect(screen.getByRole("button", { name: "Delete" })).toHaveAttribute("data-role", "destructive")
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("data-role", "cancel")
  })

  it("leaves a role-less action neutral (no data-role — a plain Button)", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).not.toHaveAttribute("data-role")
  })

  it("runs onPress then closes when an action is pressed (uncontrolled)", () => {
    const onPress = vi.fn()
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ label: "OK", onPress }]} defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onPress).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("an action without onPress still closes", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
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
          { label: "Cancel", role: "cancel" },
          { label: "Delete", role: "destructive" },
        ]}
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-alert-actions")).toHaveAttribute("data-layout", "row")
  })

  it("stacks a single action", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert-actions")).toHaveAttribute("data-layout", "stack")
  })

  it("stacks three actions", () => {
    render(
      <Alert
        title="Unsaved changes"
        actions={[{ label: "Save" }, { label: "Discard", role: "destructive" }, { label: "Cancel", role: "cancel" }]}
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
      <Alert title="Rename" message="Enter a new name." actions={[{ label: "OK" }]} defaultOpen>
        <input aria-label="Name" placeholder="Name" />
      </Alert>,
    )
    expect(document.querySelector(".lq-alert-accessory")).toBeInTheDocument()
    expect(screen.getByLabelText("Name")).toBeInTheDocument()
  })

  it("renders no accessory wrapper when there are no children", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert-accessory")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. Controlled / dismissal
// ---------------------------------------------------------------------------
describe("Alert — controlled / dismissal", () => {
  it("controlled open prop drives visibility; an action only notifies", () => {
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ label: "OK" }]} open onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true → stays mounted (parent owns it).
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("Escape closes via the Overlay scaffold", () => {
    const onOpenChange = vi.fn()
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen onOpenChange={onOpenChange} />)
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
          <Alert title="Saved" actions={[{ label: "OK" }]} open={open} onOpenChange={setOpen} />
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
})

// ---------------------------------------------------------------------------
// 6b. Disabled actions
// ---------------------------------------------------------------------------
describe("Alert — disabled actions", () => {
  it("renders a disabled action as a disabled button", () => {
    render(<Alert title="Saved" actions={[{ label: "OK", disabled: true }]} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).toBeDisabled()
  })

  it("a disabled action neither fires onPress nor closes", () => {
    const onPress = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Alert
        title="Saved"
        actions={[{ label: "OK", disabled: true, onPress }]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onPress).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("leaves an unset disabled as an enabled button", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    expect(screen.getByRole("button", { name: "OK" })).toBeEnabled()
  })
})

// ---------------------------------------------------------------------------
// 6c. Typography defaults
// ---------------------------------------------------------------------------
describe("Alert — typography", () => {
  it("a title paired with a message is the title3 style, bold weight, primary colour", () => {
    render(<Alert title="Delete file?" message="This can’t be undone." actions={[{ label: "OK" }]} defaultOpen />)
    const title = document.querySelector(".lq-alert-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-variant", "title3")
    expect(title).toHaveAttribute("data-color", "primary")
    expect(title).toHaveAttribute("data-weight", "bold")
  })

  it("a title-only alert (no message) takes the body role: body style, default weight, secondary colour", () => {
    render(<Alert title="Bookmarked" actions={[{ label: "OK" }]} defaultOpen />)
    const title = document.querySelector(".lq-alert-header [data-variant]") as HTMLElement
    expect(title).toHaveAttribute("data-variant", "body")
    expect(title).toHaveAttribute("data-color", "secondary")
    expect(title).not.toHaveAttribute("data-weight")
  })

  it("message is the body style, default weight, secondary colour", () => {
    render(<Alert title="Delete file?" message="This can’t be undone." actions={[{ label: "OK" }]} defaultOpen />)
    const message = document.querySelector(".lq-alert-message [data-variant]") as HTMLElement
    expect(message).toHaveAttribute("data-variant", "body")
    expect(message).toHaveAttribute("data-color", "secondary")
    expect(message).not.toHaveAttribute("data-weight")
  })
})

// ---------------------------------------------------------------------------
// 6d. Action buttons compose <Button>
// ---------------------------------------------------------------------------
describe("Alert — action buttons", () => {
  it("each action is a plain <Button> carrying the shared tonal-fill class", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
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
          { label: "Cancel", role: "cancel" },
          { label: "Delete", role: "destructive" },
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
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen material="frosted" className="extra" />)
    const card = document.querySelector(".lq-alert") as HTMLElement
    expect(card).toHaveClass("lq-glass")
    expect(card).toHaveClass("extra")
    expect(card).toHaveAttribute("data-glass-material", "frosted")
  })

  it("defaults the card material to frosted when none is given", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert")).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 9. Size — Alert is not sizable (ADR-0023); it fixes the Modal card to small
// ---------------------------------------------------------------------------
describe("Alert — size", () => {
  it("renders the card at the fixed small size", () => {
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen />)
    expect(document.querySelector(".lq-alert")).toHaveAttribute("data-size", "small")
  })
})

// ---------------------------------------------------------------------------
// 10. Truthful prop base (P0.B6): ref reaches a real node, tint not accepted
// ---------------------------------------------------------------------------
describe("Alert — ref forwarding (P0.B6)", () => {
  it("forwards ref to the rendered dialog card — the documented semantic root", () => {
    const ref = createRef<HTMLElement>()
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen ref={ref} />)
    // `ref` rides in on the shared base type — it must reach a REAL rendered
    // node, never stay a silent no-op (audit P0.B6: alert.tsx never
    // destructures `ref`, so a consumer's ref is null forever).
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(document.body.contains(ref.current)).toBe(true)
    // The semantic root owns the alert content.
    expect((ref.current as HTMLElement).contains(screen.getByRole("button", { name: "OK" }))).toBe(true)
  })
})

describe("Alert — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // The directive below must be CONSUMED, i.e. `tint` must be a type error.
    // While Alert still inherits `tint` from its base, the directive is unused
    // and `pnpm typecheck` fails (TS2578) — the failing state.
    // @ts-expect-error — Alert does not support `tint`; it must not accept-and-ignore it
    render(<Alert title="Saved" actions={[{ label: "OK" }]} defaultOpen tint="red" />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})
