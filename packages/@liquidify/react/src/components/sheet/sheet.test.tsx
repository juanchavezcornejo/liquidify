/**
 * Unit suite for the Sheet component (LQ-721).
 *
 * Sheet is the modal bottom sheet — the web analogue of SwiftUI
 * `.sheet(isPresented:content:)`. It composes the `Overlay` scaffold (scrim +
 * fixed bottom panel + focus trap + dismissal) and owns the glass card: a
 * detent-driven height, an optional drag indicator, and a token-scale corner
 * radius.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): change the `medium` entry of `DETENT_VH` to 92 —
 * the "medium detent resolves to 50dvh" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactElement, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Sheet } from "./sheet"

afterEach(() => {
  cleanup()
})

const card = (): HTMLElement => document.querySelector(".lq-sheet") as HTMLElement
const heightVar = (): string => card().style.getPropertyValue("--lq-sheet-height")

// ---------------------------------------------------------------------------
// 1. Open / closed
// ---------------------------------------------------------------------------
describe("Sheet — open/closed", () => {
  it("renders nothing while closed", () => {
    render(<Sheet aria-label="Details" />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the glass dialog card when open", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(card()).toBeInTheDocument()
    expect(card()).toHaveAttribute("aria-modal", "true")
  })
})

// ---------------------------------------------------------------------------
// 2. Detents → resting height
// ---------------------------------------------------------------------------
describe("Sheet — detents", () => {
  it("defaults to the large detent (92dvh)", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    expect(heightVar()).toBe("92dvh")
  })

  it("resolves the medium detent to 50dvh", () => {
    render(<Sheet aria-label="Details" detents={["medium"]} defaultOpen />)
    expect(heightVar()).toBe("50dvh")
  })

  it("resolves the full detent to 100dvh", () => {
    render(<Sheet aria-label="Details" detents={["full"]} defaultOpen />)
    expect(heightVar()).toBe("100dvh")
  })

  it("resolves a fractional detent to that percentage of the viewport", () => {
    render(<Sheet aria-label="Details" detents={[{ fraction: 0.6 }]} defaultOpen />)
    expect(heightVar()).toBe("60dvh")
  })

  it("opens at the FIRST detent (medium before large)", () => {
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen />)
    expect(heightVar()).toBe("50dvh")
  })

  it("falls back to large when the detents array is empty", () => {
    render(<Sheet aria-label="Details" detents={[]} defaultOpen />)
    expect(heightVar()).toBe("92dvh")
  })

  it("clamps a fraction above 1 to the full viewport (100dvh)", () => {
    render(<Sheet aria-label="Details" detents={[{ fraction: 1.5 }]} defaultOpen />)
    expect(heightVar()).toBe("100dvh")
  })

  it("clamps a negative fraction to 0dvh", () => {
    render(<Sheet aria-label="Details" detents={[{ fraction: -0.2 }]} defaultOpen />)
    expect(heightVar()).toBe("0dvh")
  })
})

// ---------------------------------------------------------------------------
// 3. Drag indicator (grabber)
// ---------------------------------------------------------------------------
describe("Sheet — drag indicator", () => {
  it("renders the grabber by default (visible)", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    const grabber = document.querySelector(".lq-sheet-grabber")
    expect(grabber).toBeInTheDocument()
    expect(grabber).toHaveAttribute("aria-hidden", "true")
  })

  it("omits the grabber when dragIndicator='hidden'", () => {
    render(<Sheet aria-label="Details" dragIndicator="hidden" defaultOpen />)
    expect(document.querySelector(".lq-sheet-grabber")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Corner radius (token scale)
// ---------------------------------------------------------------------------
describe("Sheet — corner radius", () => {
  it("defaults data-corner to 22", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    expect(card()).toHaveAttribute("data-corner", "22")
  })

  it("stamps the requested corner-radius token key", () => {
    render(<Sheet aria-label="Details" cornerRadius="10" defaultOpen />)
    expect(card()).toHaveAttribute("data-corner", "10")
  })
})

// ---------------------------------------------------------------------------
// 5. Glass surface
// ---------------------------------------------------------------------------
describe("Sheet — glass surface", () => {
  it("the card is a glass surface and forwards material + className", () => {
    render(<Sheet aria-label="Details" defaultOpen material="clear" className="extra" />)
    expect(card()).toHaveClass("lq-glass")
    expect(card()).toHaveClass("extra")
    expect(card()).toHaveAttribute("data-glass-material", "clear")
  })

  it("defaults the card material to frosted when none is given", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    expect(card()).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 6. Content
// ---------------------------------------------------------------------------
describe("Sheet — content", () => {
  it("renders arbitrary children inside the card", () => {
    render(
      <Sheet aria-label="Details" defaultOpen>
        <p>Hello sheet</p>
      </Sheet>,
    )
    expect(screen.getByText("Hello sheet")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Controlled / dismissal
// ---------------------------------------------------------------------------
describe("Sheet — controlled / dismissal", () => {
  it("Escape closes an uncontrolled sheet and fires onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    render(<Sheet aria-label="Details" defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("Escape on an uncontrolled sheet with no onOpenChange still closes", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("a controlled sheet stays mounted on Escape (parent owns open); only notifies", () => {
    const onOpenChange = vi.fn()
    render(<Sheet aria-label="Details" open onOpenChange={onOpenChange} />)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("drives open state from a parent (controlled round-trip)", () => {
    const Harness = (): ReactElement => {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            trigger
          </button>
          <Sheet aria-label="Details" open={open} onOpenChange={setOpen} />
        </>
      )
    }
    render(<Harness />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "trigger" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 8. Accessibility
// ---------------------------------------------------------------------------
describe("Sheet — a11y", () => {
  it("forwards aria-label to the dialog card as its accessible name", () => {
    render(<Sheet aria-label="Playback settings" defaultOpen />)
    expect(screen.getByRole("dialog", { name: "Playback settings" })).toBeInTheDocument()
  })

  it("forwards aria-labelledby to the dialog card", () => {
    render(
      <>
        <h2 id="sheet-heading">Playback</h2>
        <Sheet aria-labelledby="sheet-heading" defaultOpen />
      </>,
    )
    expect(screen.getByRole("dialog", { name: "Playback" })).toBeInTheDocument()
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <Sheet aria-label="Playback settings" defaultOpen>
        <p>Sheet body</p>
      </Sheet>,
    )
    expect(await runAxeUnit(document.body)).toEqual([])
  })
})
