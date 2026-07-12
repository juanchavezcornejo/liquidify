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
import { createRef, type ReactElement, useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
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
  it("defaults to the large detent (100dvh, fills the viewport)", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    expect(heightVar()).toBe("100dvh")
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
    expect(heightVar()).toBe("100dvh")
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
  it("renders the grabber by default (visible), inside the decorative handle", () => {
    render(<Sheet aria-label="Details" defaultOpen />)
    expect(document.querySelector(".lq-sheet-grabber")).toBeInTheDocument()
    // The drag handle is the aria-hidden decorative wrapper.
    expect(document.querySelector(".lq-sheet-handle")).toHaveAttribute("aria-hidden", "true")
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

// ---------------------------------------------------------------------------
// 9. Drag to resize / dismiss
// ---------------------------------------------------------------------------
describe("Sheet — drag", () => {
  // jsdom has no global PointerEvent, so drive the handlers with a MouseEvent of
  // the pointer type (it carries clientY; React's onPointerDown on the card and
  // the window pointermove/pointerup listeners fire for the matching native
  // type). pointerdown targets the whole sheet body (the card); move/up target
  // window (where the drag listeners live).
  const firePointer = (type: "pointerdown" | "pointermove" | "pointerup", clientY: number): void => {
    const target: HTMLElement | Window = type === "pointerdown" ? card() : window
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY })
    fireEvent(target, event)
  }

  // Deterministic viewport so a pixel delta maps to a known dvh delta (1vh = 10px).
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
  })

  it("suppresses the snap transition while dragging (data-dragging) and clears it on release", () => {
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen />)
    firePointer("pointerdown", 600)
    expect(card()).toHaveAttribute("data-dragging")
    firePointer("pointerup", 600)
    expect(card()).not.toHaveAttribute("data-dragging")
  })

  it("tracks the finger while dragging (height follows the pointer)", () => {
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen />)
    firePointer("pointerdown", 600)
    firePointer("pointermove", 400) // up 200px → +20dvh
    expect(heightVar()).toBe("70dvh")
  })

  it("snaps UP to the larger detent when released past the midpoint", () => {
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen />)
    firePointer("pointerdown", 600)
    firePointer("pointermove", 100) // up 500px → 100dvh
    firePointer("pointerup", 100)
    expect(heightVar()).toBe("100dvh") // large now fills the viewport
  })

  it("snaps BACK to the same detent for a small drag", () => {
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen />)
    firePointer("pointerdown", 200)
    firePointer("pointermove", 260) // down 60px → 44dvh
    firePointer("pointerup", 260)
    expect(heightVar()).toBe("50dvh")
  })

  it("dismisses when dragged down past the smallest detent (nearest stop is 0)", () => {
    const onOpenChange = vi.fn()
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen onOpenChange={onOpenChange} />)
    firePointer("pointerdown", 200)
    firePointer("pointermove", 550) // down 350px → 15dvh
    firePointer("pointerup", 550)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("resets to the resting detent on reopen after a drag-dismiss (frozen height cleared)", () => {
    const Harness = (): ReactElement => {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            reopen
          </button>
          <Sheet aria-label="Details" detents={["medium"]} open={open} onOpenChange={setOpen} />
        </>
      )
    }
    render(<Harness />)
    // Drag-dismiss → freezes the small release height for the exit.
    firePointer("pointerdown", 200)
    firePointer("pointermove", 600) // down 400px → 10dvh → dismiss
    firePointer("pointerup", 600)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    // Reopen → the frozen height is cleared, so it opens at the resting detent.
    fireEvent.click(screen.getByRole("button", { name: "reopen" }))
    expect(heightVar()).toBe("50dvh")
  })

  it("ignores a pointermove / pointerup with no active drag", () => {
    render(<Sheet aria-label="Details" detents={["medium"]} defaultOpen />)
    firePointer("pointermove", 400)
    firePointer("pointerup", 400)
    // Height untouched; sheet still open.
    expect(heightVar()).toBe("50dvh")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("is draggable from the body even with the indicator hidden (no handle rendered)", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        aria-label="Details"
        detents={["medium"]}
        dragIndicator="hidden"
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    expect(document.querySelector(".lq-sheet-grabber")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-sheet-handle")).not.toBeInTheDocument()
    firePointer("pointerdown", 200)
    firePointer("pointermove", 600) // down 400px → 10dvh → dismiss
    firePointer("pointerup", 600)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 10. Truthful prop base (P0.B6): ref reaches a real node, tint not accepted
// ---------------------------------------------------------------------------
describe("Sheet — ref forwarding (P0.B6)", () => {
  it("forwards ref to the rendered dialog card — the documented semantic root", () => {
    const ref = createRef<HTMLElement>()
    render(
      <Sheet aria-label="Details" defaultOpen ref={ref}>
        <p>Body</p>
      </Sheet>,
    )
    // `ref` rides in on the shared base type — it must reach a REAL rendered
    // node, never stay a silent no-op (audit P0.B6: sheet.tsx never
    // destructures `ref`, so a consumer's ref is null forever).
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(document.body.contains(ref.current)).toBe(true)
    // The semantic root owns the sheet content.
    expect((ref.current as HTMLElement).contains(screen.getByText("Body"))).toBe(true)
  })
})

describe("Sheet — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // The directive below must be CONSUMED, i.e. `tint` must be a type error.
    // While Sheet still inherits `tint` from its base, the directive is unused
    // and `pnpm typecheck` fails (TS2578) — the failing state.
    // @ts-expect-error — Sheet does not support `tint`; it must not accept-and-ignore it
    render(<Sheet aria-label="Details" defaultOpen tint="red" />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 11. Exit keeps the pre-close detent height (audit §6.4, state leg)
// ---------------------------------------------------------------------------
describe("Sheet — exit height after a drag-snap (§6.4)", () => {
  // The exit animation only plays when matchMedia exists AND reduced motion is
  // off (Overlay unmounts at once otherwise), so stub it for this suite.
  const firePointer = (type: "pointerdown" | "pointermove" | "pointerup", clientY: number): void => {
    const target: HTMLElement | Window = type === "pointerdown" ? card() : window
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY })
    fireEvent(target, event)
  }

  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: false, // motion allowed → the exit animation plays
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
    vi.unstubAllGlobals()
  })

  it("Escape after a drag-snap to a later detent exits at THAT height (no snap to the first detent)", () => {
    render(<Sheet aria-label="Details" detents={["medium", "large"]} defaultOpen />)
    expect(heightVar()).toBe("50dvh") // opens at the first detent

    // Drag-snap up to the large detent (index 1).
    firePointer("pointerdown", 500)
    firePointer("pointermove", 50) // up 450px → 95dvh → nearest stop is 100
    firePointer("pointerup", 50)
    expect(heightVar()).toBe("100dvh")

    // Close via Escape. The exit animation is in flight, so the card is still
    // mounted — and it must still sit at the pre-close height. Today the
    // `activeIndex` reset-on-close effect runs BEFORE the exit finishes, so the
    // exiting card snaps back to the first detent (50dvh) — the §6.4 bug.
    fireEvent.keyDown(document, { key: "Escape" })
    const exiting = document.querySelector(".lq-sheet") as HTMLElement | null
    expect(exiting).not.toBeNull()
    expect((exiting as HTMLElement).style.getPropertyValue("--lq-sheet-height")).toBe("100dvh")
  })

  it("scrim close after a drag-snap also exits at the pre-close height", () => {
    render(<Sheet aria-label="Details" detents={[{ fraction: 0.3 }, "large"]} defaultOpen />)
    expect(heightVar()).toBe("30dvh")

    // Drag-snap up to large.
    firePointer("pointerdown", 700)
    firePointer("pointermove", 60) // up 640px → 94dvh → nearest stop is 100
    firePointer("pointerup", 60)
    expect(heightVar()).toBe("100dvh")

    fireEvent.pointerDown(document.querySelector(".lq-overlay-scrim") as HTMLElement)
    const exiting = document.querySelector(".lq-sheet") as HTMLElement | null
    expect(exiting).not.toBeNull()
    expect((exiting as HTMLElement).style.getPropertyValue("--lq-sheet-height")).toBe("100dvh")
  })
})
