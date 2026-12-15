/**
 * Unit suite for the Sheet component (LQ-721 · Phase-3 §6.4 migration).
 *
 * Sheet is the modal bottom sheet — the web analogue of SwiftUI
 * `.sheet(isPresented:content:)`. It composes the `Overlay` scaffold (scrim +
 * fixed bottom panel + focus trap + dismissal) and owns the solid card: a
 * detent-driven height, an optional drag indicator, and a token-scale corner
 * radius.
 *
 * The resize gesture is owned by the handle and surrounding container, with
 * a separate hit area beneath the content, so content
 * (inputs, buttons, scroll) is interactive without triggering a resize. Drag
 * past the smallest detent dismisses ONLY when `dismissible !== false`. The
 * gesture is torn down on pointerup / pointercancel / lostpointercapture /
 * window blur / close / unmount (no stale-closure listener leak).
 *
 * Collection contract (charter §8/§9): N/A — Sheet renders free-form `content`
 * children and holds no keyed collection, so there is no collection to assert.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): change the `medium` entry of `DETENT_VH` to 92 —
 * the "medium detent resolves to 50dvh" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, type ReactElement, StrictMode, useState } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Sheet } from "./sheet"

afterEach(() => {
  cleanup()
})

const card = (): HTMLElement => document.querySelector(".lq-sheet") as HTMLElement
const handleEl = (): HTMLElement => document.querySelector(".lq-sheet-handle") as HTMLElement
const contentEl = (): HTMLElement => document.querySelector(".lq-sheet-content") as HTMLElement
const heightVar = (): string => card().style.getPropertyValue("--lq-sheet-height")

// jsdom has no global PointerEvent, so drive the handlers with a MouseEvent of
// the pointer type (it carries `clientY`; the native window/handle listeners and
// React's `onPointerDown` fire for the matching type regardless of constructor,
// and `pointerId` is `undefined` on both sides so the id filter passes). The
// gesture is owned by the handle strip: `down` targets an explicit element
// (normally the handle); the move/up/cancel listeners live on `window`; window
// `blur` and the handle's `lostpointercapture` are their own dispatches.
const pointer = {
  down: (target: HTMLElement, clientY: number): void => {
    fireEvent(target, new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientY }))
  },
  move: (clientY: number): void => {
    fireEvent(window, new MouseEvent("pointermove", { bubbles: true, cancelable: true, clientY }))
  },
  up: (clientY: number): void => {
    fireEvent(window, new MouseEvent("pointerup", { bubbles: true, cancelable: true, clientY }))
  },
  cancel: (clientY: number): void => {
    fireEvent(window, new MouseEvent("pointercancel", { bubbles: true, cancelable: true, clientY }))
  },
  blur: (): void => {
    fireEvent(window, new Event("blur"))
  },
  lostCapture: (target: HTMLElement): void => {
    fireEvent(target, new Event("lostpointercapture"))
  },
}

// ---------------------------------------------------------------------------
// 1. Open / closed
// ---------------------------------------------------------------------------
describe("Sheet — open/closed", () => {
  it("renders nothing while closed", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
      />,
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the solid dialog card when open", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(card()).toBeInTheDocument()
    expect(card()).toHaveAttribute("aria-modal", "true")
  })
})

// ---------------------------------------------------------------------------
// Content height and drag behavior
// ---------------------------------------------------------------------------
describe("Sheet — content height", () => {
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true })
  })

  function renderContent(dismissible = true): void {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        height="content"
        detents={["full"]}
        dismissible={dismissible}
        defaultOpen
      />,
    )
    vi.spyOn(card(), "getBoundingClientRect").mockReturnValue({ height: 300 } as DOMRect)
  }

  it("sizes automatically instead of applying a fixed detent", () => {
    renderContent()
    expect(heightVar()).toBe("auto")
  })

  it("starts dragging from the measured height and restores auto after a short drag", () => {
    renderContent()
    pointer.down(handleEl(), 700)
    pointer.move(750)
    expect(heightVar()).toBe("25dvh")
    pointer.up(750)
    expect(heightVar()).toBe("auto")
  })

  it("dismisses when dragged below half its content height", () => {
    renderContent()
    pointer.down(handleEl(), 700)
    pointer.move(900)
    pointer.up(900)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("restores auto after a cancelled drag or when dismissal is disabled", () => {
    renderContent(false)
    pointer.down(handleEl(), 700)
    pointer.move(900)
    pointer.up(900)
    expect(heightVar()).toBe("auto")
    pointer.down(handleEl(), 700)
    pointer.move(750)
    pointer.cancel(750)
    expect(heightVar()).toBe("auto")
  })
})

// ---------------------------------------------------------------------------
// 2. Detents → resting height
// ---------------------------------------------------------------------------
describe("Sheet — detents", () => {
  it("defaults to the large detent (100dvh, fills the viewport)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("100dvh")
  })

  it("adapts the landscape default while preserving explicit heights", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("orientation: landscape") }))
    try {
      const { rerender } = render(<Sheet aria-label="Details" defaultOpen />)
      expect(heightVar()).toBe("85dvh")
      rerender(<Sheet aria-label="Details" defaultOpen detents={[{ fraction: 0.5 }]} />)
      expect(heightVar()).toBe("50dvh")
      rerender(<Sheet aria-label="Details" defaultOpen detents={["large"]} />)
      expect(heightVar()).toBe("100dvh")
      rerender(<Sheet aria-label="Details" defaultOpen height="content" />)
      expect(heightVar()).toBe("auto")
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("resolves the medium detent to 50dvh", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("50dvh")
  })

  it("resolves the full detent to 100dvh", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["full"]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("100dvh")
  })

  it("resolves a fractional detent to that percentage of the viewport", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={[{ fraction: 0.6 }]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("60dvh")
  })

  it("opens at the FIRST detent (medium before large)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("50dvh")
  })

  it("falls back to large when the detents array is empty", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={[]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("100dvh")
  })

  it("clamps a fraction above 1 to the full viewport (100dvh)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={[{ fraction: 1.5 }]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("100dvh")
  })

  it("clamps a negative fraction to 0dvh", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={[{ fraction: -0.2 }]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("0dvh")
  })
})

// ---------------------------------------------------------------------------
// 3. Drag indicator (grabber) + the always-present pan region
// ---------------------------------------------------------------------------
describe("Sheet — drag indicator", () => {
  it("renders the grabber by default (visible), inside the decorative handle", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-sheet-grabber")).toBeInTheDocument()
    // The drag handle is the aria-hidden decorative wrapper.
    expect(handleEl()).toHaveAttribute("aria-hidden", "true")
  })

  it("omits the grabber pill when dragIndicator='hidden'", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        dragIndicator="hidden"
        defaultOpen
      />,
    )
    expect(document.querySelector(".lq-sheet-grabber")).not.toBeInTheDocument()
  })

  it("keeps the .lq-sheet-handle pan region even when dragIndicator='hidden'", () => {
    // Apple-faithful: the top edge stays draggable without a visible pill — the
    // pan region is the gesture owner, the grabber is purely decorative.
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        dragIndicator="hidden"
        defaultOpen
      />,
    )
    expect(handleEl()).toBeInTheDocument()
    expect(document.querySelector(".lq-sheet-grabber")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Corner radius (token scale)
// ---------------------------------------------------------------------------
describe("Sheet — corner radius", () => {
  it("defaults data-corner to 22", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    expect(card()).toHaveAttribute("data-corner", "22")
  })

  it("stamps the requested corner-radius token key", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        cornerRadius="10"
        defaultOpen
      />,
    )
    expect(card()).toHaveAttribute("data-corner", "10")
  })
})

// ---------------------------------------------------------------------------
// 5. Solid surface
// ---------------------------------------------------------------------------
describe("Sheet — solid surface", () => {
  it("renders a solid dialog without glass effects and forwards className", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        className="extra"
      />,
    )
    expect(card()).toHaveClass("lq-sheet", "extra")
    expect(card()).not.toHaveClass("lq-glass")
    expect(card()).not.toHaveAttribute("data-glass-material")
  })

  it("rejects material, perf, and background options in its public API", () => {
    const material = (
      <Sheet
        aria-label={"Sheet"}
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        // @ts-expect-error — Sheet always has a solid background.
        material="clear"
      />
    )

    const perf = (
      <Sheet
        aria-label={"Sheet"}
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        // @ts-expect-error — Sheet has no glass performance setting.
        perf="high"
      />
    )

    const background = (
      <Sheet
        aria-label={"Sheet"}
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        // @ts-expect-error — Sheet's background cannot be switched to glass.
        background="glass"
      />
    )
    expect([material, perf, background]).toHaveLength(3)
  })
})

// ---------------------------------------------------------------------------
// 6. Content
// ---------------------------------------------------------------------------
describe("Sheet — content", () => {
  it("renders arbitrary children inside the card", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      >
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
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("Escape on an uncontrolled sheet with no onOpenChange still closes", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("a controlled sheet stays mounted on Escape (parent owns open); only notifies", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        open
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("drives open state from a parent (controlled round-trip)", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Harness = (): ReactElement => {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            trigger
          </button>
          <Sheet
            resizeLabel={"Resize sheet"}
            getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
            aria-label="Details"
            open={open}
            onOpenChange={setOpen}
          />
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
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Playback settings"
        defaultOpen
      />,
    )
    expect(screen.getByRole("dialog", { name: "Playback settings" })).toBeInTheDocument()
  })

  it("forwards aria-labelledby to the dialog card", () => {
    render(
      <>
        <h2 id="sheet-heading">Playback</h2>
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          aria-labelledby="sheet-heading"
          defaultOpen
        />
      </>,
    )
    expect(screen.getByRole("dialog", { name: "Playback" })).toBeInTheDocument()
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Playback settings"
        defaultOpen
      >
        <p>Sheet body</p>
      </Sheet>,
    )
    expect(await runAxeUnit(document.body)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 9. Drag to resize — gesture owned by the dedicated pan region
// ---------------------------------------------------------------------------
describe("Sheet — drag (pan region)", () => {
  // Deterministic viewport so a pixel delta maps to a known dvh delta (1vh = 10px).
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
  })

  it("pointer-down on .lq-sheet-content does NOT start a resize (no data-dragging, height unchanged)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    const before = heightVar()
    pointer.down(contentEl(), 600)
    pointer.move(400) // would be +20dvh if the body were the drag target
    expect(card()).not.toHaveAttribute("data-dragging")
    expect(heightVar()).toBe(before)
  })

  it("drags from the surrounding container, including with the indicator hidden", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        dragIndicator="hidden"
        defaultOpen
      />,
    )
    const surround = document.querySelector(".lq-sheet-drag-area") as HTMLElement
    expect(surround).toBeInTheDocument()
    pointer.down(surround, 600)
    pointer.move(100)
    pointer.up(100)
    expect(heightVar()).toBe("100dvh")
  })

  it("keeps nested content controls interactive without resizing or dismissing", () => {
    const onClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        onOpenChange={onOpenChange}
        defaultOpen
      >
        <button type="button" onClick={onClick}>
          Save
        </button>
        <input aria-label="Name" />
      </Sheet>,
    )
    const before = heightVar()
    for (const target of [screen.getByRole("button", { name: "Save" }), screen.getByRole("textbox")]) {
      pointer.down(target, 200)
      pointer.move(900)
      pointer.up(900)
    }
    fireEvent.click(screen.getByRole("button", { name: "Save" }))
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Ada" } })
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.getByRole("textbox")).toHaveValue("Ada")
    expect(card()).not.toHaveAttribute("data-dragging")
    expect(heightVar()).toBe(before)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("pointer-down on .lq-sheet-handle starts the drag and tracks the pointer 1:1", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 600)
    expect(card()).toHaveAttribute("data-dragging")
    pointer.move(400) // up 200px → +20dvh
    expect(heightVar()).toBe("70dvh")
  })

  it("suppresses the snap transition while dragging (data-dragging) and clears it on release", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 600)
    expect(card()).toHaveAttribute("data-dragging")
    pointer.up(600)
    expect(card()).not.toHaveAttribute("data-dragging")
  })

  it("snaps UP to the larger detent when released past the midpoint", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 600)
    pointer.move(100) // up 500px → 100dvh
    pointer.up(100)
    expect(heightVar()).toBe("100dvh")
  })

  it("snaps BACK to the same detent for a small drag", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 200)
    pointer.move(260) // down 60px → 44dvh
    pointer.up(260)
    expect(heightVar()).toBe("50dvh")
  })

  it("ignores a pointermove / pointerup with no active drag", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        defaultOpen
      />,
    )
    pointer.move(400)
    pointer.up(400)
    expect(heightVar()).toBe("50dvh")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("with dragIndicator='hidden' the handle pan region still drives a drag (grabber absent)", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        dragIndicator="hidden"
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    expect(document.querySelector(".lq-sheet-grabber")).not.toBeInTheDocument()
    expect(handleEl()).toBeInTheDocument()
    pointer.down(handleEl(), 200)
    pointer.move(600) // down 400px → 10dvh → past the smallest detent
    pointer.up(600)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("resets to the resting detent on reopen after a drag-dismiss (frozen height cleared)", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Harness = (): ReactElement => {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            reopen
          </button>
          <Sheet
            resizeLabel={"Resize sheet"}
            getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
            aria-label="Details"
            detents={["medium"]}
            open={open}
            onOpenChange={setOpen}
          />
        </>
      )
    }
    render(<Harness />)
    pointer.down(handleEl(), 200)
    pointer.move(600) // down 400px → 10dvh → dismiss
    pointer.up(600)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "reopen" }))
    expect(heightVar()).toBe("50dvh")
  })
})

// ---------------------------------------------------------------------------
// 9b. Drag-to-dismiss is gated on `dismissible` (§6.4 — the live bug)
// ---------------------------------------------------------------------------
describe("Sheet — drag-dismiss honours `dismissible`", () => {
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
  })

  it("over-drag with dismissible omitted (default true) dismisses and fires onOpenChange(false) once", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    pointer.down(handleEl(), 200)
    pointer.move(600) // down 400px → 10dvh → past the smallest detent
    pointer.up(600)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("over-drag with dismissible={true} dismisses", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        dismissible
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    pointer.down(handleEl(), 200)
    pointer.move(600)
    pointer.up(600)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("over-drag with dismissible={false} snaps back to the smallest detent and stays open (no onOpenChange)", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        dismissible={false}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    pointer.down(handleEl(), 500)
    pointer.move(950) // down 450px → below the smallest detent
    pointer.up(950)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(heightVar()).toBe("50dvh") // snapped back to the smallest detent (medium)
  })
})

// ---------------------------------------------------------------------------
// 9c. Drag lifecycle teardown (§6.4 leak + charter §8 transient-state contract)
// ---------------------------------------------------------------------------
describe("Sheet — drag lifecycle teardown", () => {
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
  })

  it("unmounting mid-drag removes the window listeners — a later pointermove is inert (no stale closure)", () => {
    const { unmount } = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    const detached = card()
    pointer.down(handleEl(), 600)
    const frozen = detached.style.getPropertyValue("--lq-sheet-height")
    unmount()
    // A stray window pointermove after unmount must not reach the detached node.
    expect(() => pointer.move(100)).not.toThrow()
    expect(detached.style.getPropertyValue("--lq-sheet-height")).toBe(frozen)
  })

  it("pointercancel terminates an in-flight drag (data-dragging cleared, listeners removed)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 600)
    expect(card()).toHaveAttribute("data-dragging")
    pointer.cancel(600)
    expect(card()).not.toHaveAttribute("data-dragging")
    // Listeners are gone: a subsequent move no longer tracks.
    const after = heightVar()
    pointer.move(100)
    expect(heightVar()).toBe(after)
  })

  it("lostpointercapture terminates an in-flight drag", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 600)
    expect(card()).toHaveAttribute("data-dragging")
    pointer.lostCapture(handleEl())
    expect(card()).not.toHaveAttribute("data-dragging")
  })

  it("window blur terminates an in-flight drag", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    pointer.down(handleEl(), 600)
    expect(card()).toHaveAttribute("data-dragging")
    pointer.blur()
    expect(card()).not.toHaveAttribute("data-dragging")
  })

  it("StrictMode mount/unmount leaves no leaked drag listeners after teardown", () => {
    const { unmount } = render(
      <StrictMode>
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          aria-label="Details"
          detents={["medium", "large"]}
          defaultOpen
        />
      </StrictMode>,
    )
    const detached = card()
    pointer.down(handleEl(), 600)
    const frozen = detached.style.getPropertyValue("--lq-sheet-height")
    unmount()
    expect(() => pointer.move(100)).not.toThrow()
    expect(detached.style.getPropertyValue("--lq-sheet-height")).toBe(frozen)
  })

  it("closing a controlled sheet mid-drag terminates the in-flight drag (window listeners removed)", () => {
    // The `resolvedOpen → false` effect (§6.4 leak, sheet.tsx L228-235) must
    // end a drag still in flight when the consumer closes the sheet (Escape /
    // scrim tap mid-drag): it runs `drag.teardown()` (removing the window
    // move/up/cancel/blur listeners) and clears `dragRef`. Drive it via the
    // controlled `open` prop so `false` arrives with `dragRef.current` set.
    const { rerender } = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        open
      />,
    )
    const detached = card()
    pointer.down(handleEl(), 600)
    expect(detached).toHaveAttribute("data-dragging")
    // A live drag tracks the pointer 1:1: move up 100px → +10dvh (innerHeight
    // 1000), from the medium resting 50dvh to 60dvh.
    pointer.move(500)
    const tracked = detached.style.getPropertyValue("--lq-sheet-height")
    expect(tracked).toBe("60dvh")

    // Close mid-drag: without the effect's `teardown()` the window listeners
    // would survive and the next pointermove would still track (to 100dvh).
    rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        open={false}
      />,
    )
    expect(() => pointer.move(100)).not.toThrow()
    expect(detached.style.getPropertyValue("--lq-sheet-height")).toBe(tracked)
  })
})

// ---------------------------------------------------------------------------
// 10. Truthful ref (charter §4 + P0.B6): ref reaches the solid dialog <div>
// ---------------------------------------------------------------------------
describe("Sheet — ref forwarding (charter §4 / P0.B6)", () => {
  it("forwards ref to the rendered dialog card — the documented semantic root", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        ref={ref}
      >
        <p>Body</p>
      </Sheet>,
    )
    // `ref` rides in on the shared base type — it must reach a REAL rendered
    // node, never stay a silent no-op (P0.B6). Charter §4: the type is narrowed
    // to the concrete native `<div>`.
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(document.body.contains(ref.current)).toBe(true)
    // The semantic root owns the sheet content.
    expect(ref.current?.contains(screen.getByText("Body"))).toBe(true)
  })

  it("type-rejects a ref for the wrong element (Ref<HTMLSpanElement>) — charter §4", () => {
    const span = createRef<HTMLSpanElement>()

    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        // @ts-expect-error — Sheet's ref targets the solid dialog <div>, not a <span>
        ref={span}
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

describe("Sheet — tint is not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis (no accept-and-ignore)", () => {
    // Regression-lock: `tint` is off PresentationalProps (removed in P0.B6), so
    // the directive below is CONSUMED — passing `tint` is a type error.

    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        // @ts-expect-error — Sheet does not support `tint`; it must not accept-and-ignore it
        tint="red"
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 11. Exit keeps the pre-close detent height (audit §6.4, state leg)
// ---------------------------------------------------------------------------
describe("Sheet — exit height after a drag-snap (§6.4)", () => {
  // The exit animation only plays when matchMedia exists AND reduced motion is
  // off (Overlay unmounts at once otherwise), so stub it for this suite.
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
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("50dvh") // opens at the first detent

    // Drag-snap up to the large detent (index 1).
    pointer.down(handleEl(), 500)
    pointer.move(50) // up 450px → 95dvh → nearest stop is 100
    pointer.up(50)
    expect(heightVar()).toBe("100dvh")

    // Close via Escape. The exit animation is in flight, so the card is still
    // mounted — and it must still sit at the pre-close height (not snap back to
    // the first detent mid-exit).
    fireEvent.keyDown(document, { key: "Escape" })
    const exiting = document.querySelector(".lq-sheet") as HTMLElement | null
    expect(exiting).not.toBeNull()
    expect((exiting as HTMLElement).style.getPropertyValue("--lq-sheet-height")).toBe("100dvh")
  })

  it("scrim close after a drag-snap also exits at the pre-close height", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={[{ fraction: 0.3 }, "large"]}
        defaultOpen
      />,
    )
    expect(heightVar()).toBe("30dvh")

    // Drag-snap up to large.
    pointer.down(handleEl(), 700)
    pointer.move(60) // up 640px → 94dvh → nearest stop is 100
    pointer.up(60)
    expect(heightVar()).toBe("100dvh")

    fireEvent.pointerDown(document.querySelector(".lq-overlay-scrim") as HTMLElement)
    const exiting = document.querySelector(".lq-sheet") as HTMLElement | null
    expect(exiting).not.toBeNull()
    expect((exiting as HTMLElement).style.getPropertyValue("--lq-sheet-height")).toBe("100dvh")
  })

  it("a non-dismissible sheet snaps back on over-drag, then still exits at the snapped-back height when the parent closes it", () => {
    // Controlled: the parent owns `open`. (A DOM close button would be inert while
    // the modal is open — hideOthers — so the parent drives the close via a prop.)
    const props = { "aria-label": "Details", detents: ["medium", "large"] as const, dismissible: false } as const
    const { rerender } = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        {...props}
        open
        onOpenChange={() => undefined}
      />,
    )
    // Over-drag → snaps back to the smallest detent, stays open.
    pointer.down(handleEl(), 500)
    pointer.move(950)
    pointer.up(950)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(heightVar()).toBe("50dvh")
    // A later parent-driven close still exits at the pre-close (snapped-back) height.
    rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        {...props}
        open={false}
        onOpenChange={() => undefined}
      />,
    )
    const exiting = document.querySelector(".lq-sheet") as HTMLElement | null
    expect(exiting).not.toBeNull()
    expect((exiting as HTMLElement).style.getPropertyValue("--lq-sheet-height")).toBe("50dvh")
  })
})

// ---------------------------------------------------------------------------
// 12. Controlled / uncontrolled matrix (charter §8 + §9) — the open triad
// ---------------------------------------------------------------------------
describe("Sheet — open-triad state contract (§8/§9)", () => {
  it("reads defaultOpen exactly once — a later change to it is ignored", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Harness = ({ seed }: { seed: boolean }): ReactElement => (
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen={seed}
      />
    )
    const { rerender } = render(<Harness seed />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    // Flipping the seed prop after mount must not re-seed the internal state.
    rerender(<Harness seed={false} />)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("a snap-back drag emits nothing (no-op interaction → onOpenChange not called)", () => {
    const onOpenChange = vi.fn()
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    pointer.down(handleEl(), 200)
    pointer.move(240) // small drag → snaps back to the same detent
    pointer.up(240)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("a stray pointermove/up with no active drag emits nothing", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    pointer.move(400)
    pointer.up(400)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("warns in dev when switching controlled → uncontrolled (useControllableState)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined)
    const { rerender } = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        open
        onOpenChange={() => undefined}
      />,
    )
    rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        onOpenChange={() => undefined}
      />,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("controlled to uncontrolled"))
    spy.mockRestore()
  })

  it("StrictMode renders exactly one dialog and no leaked state", () => {
    render(
      <StrictMode>
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          aria-label="Details"
          defaultOpen
        />
      </StrictMode>,
    )
    expect(screen.getAllByRole("dialog")).toHaveLength(1)
  })

  it("SSR: renders nothing when closed (no hydration mismatch)", () => {
    expect(
      renderToStaticMarkup(
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          aria-label="Details"
        />,
      ),
    ).toBe("")
  })
})

// ---------------------------------------------------------------------------
// 13. Callback truth (§8): onOpenChange fires once per close path, payload false
// ---------------------------------------------------------------------------
describe("Sheet — onOpenChange truth (§8)", () => {
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
  })

  it("Escape fires onOpenChange exactly once with the boolean false", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("a scrim tap fires onOpenChange exactly once with the boolean false", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.pointerDown(document.querySelector(".lq-overlay-scrim") as HTMLElement)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })

  it("a drag-dismiss fires onOpenChange exactly once with the boolean false", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    pointer.down(handleEl(), 200)
    pointer.move(600)
    pointer.up(600)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 14. Non-dismissible: every dismissal path is a no-op (§9 Overlay scenarios)
// ---------------------------------------------------------------------------
describe("Sheet — non-dismissible (§9)", () => {
  const originalHeight = window.innerHeight
  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true, writable: true })
  })
  afterEach(() => {
    Object.defineProperty(window, "innerHeight", { value: originalHeight, configurable: true, writable: true })
  })

  it("Escape, scrim tap, and over-drag are all no-ops (dialog stays; onOpenChange not called)", () => {
    const onOpenChange = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium"]}
        dismissible={false}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    fireEvent.pointerDown(document.querySelector(".lq-overlay-scrim") as HTMLElement)
    pointer.down(handleEl(), 200)
    pointer.move(600)
    pointer.up(600)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("reduced motion collapses the close to an instant hide (no exit remount stall)", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: true, // prefers-reduced-motion: reduce
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})

// ---------------------------------------------------------------------------
// Coverage — drag-gesture pointer-id filters + teardown guards. The shared
// `pointer` helper leaves pointerId undefined (so the id filter always passes);
// these dispatch explicit, mismatched ids to drive the reject branches.
// ---------------------------------------------------------------------------
describe("Sheet — gesture guard coverage", () => {
  const downId = (target: HTMLElement, clientY: number, pointerId: number): void => {
    const ev = new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientY })
    Object.defineProperty(ev, "pointerId", { value: pointerId })
    fireEvent(target, ev)
  }
  const winId = (type: string, clientY: number, pointerId: number): void => {
    const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientY })
    Object.defineProperty(ev, "pointerId", { value: pointerId })
    fireEvent(window, ev)
  }

  it("ignores a second pointerdown while a drag is already active (sheet.tsx:256)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    downId(handleEl(), 600, 1)
    // A second press mid-gesture must be a no-op (the ref guard bails).
    expect(() => downId(handleEl(), 500, 2)).not.toThrow()
    expect(card()).toHaveAttribute("data-dragging")
  })

  it("ignores a pointermove from a different pointer (sheet.tsx:281)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    downId(handleEl(), 600, 1)
    const before = heightVar()
    winId("pointermove", 300, 2) // wrong pointer id → filtered out
    expect(heightVar()).toBe(before)
  })

  it("ignores a pointerup from a different pointer (sheet.tsx:289)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    downId(handleEl(), 600, 1)
    winId("pointerup", 300, 2) // wrong pointer id → gesture stays live
    expect(card()).toHaveAttribute("data-dragging")
  })

  it("ignores a pointercancel from a different pointer (sheet.tsx:310)", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        defaultOpen
      />,
    )
    downId(handleEl(), 600, 1)
    winId("pointercancel", 300, 2) // wrong pointer id → abort filtered out
    expect(card()).toHaveAttribute("data-dragging")
  })

  it("tears down an in-flight drag when the sheet closes (sheet.tsx:234)", () => {
    const { rerender } = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        open
      />,
    )
    downId(handleEl(), 600, 1) // arm a live drag (dragRef set)
    expect(card()).toHaveAttribute("data-dragging")
    // Closing while the drag is live runs the resolvedOpen effect: it tears the
    // gesture down (removing the window listeners) and closes the dialog.
    rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        open={false}
      />,
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    // A now-orphaned pointermove must not throw or mutate anything.
    expect(() => winId("pointermove", 100, 1)).not.toThrow()
  })

  it("re-presents at the first detent after a drag-snap to a later one (sheet.tsx:202)", () => {
    const { rerender } = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        open
      />,
    )
    expect(heightVar()).toBe("50dvh") // opens at the first detent (medium)
    // Drag up and release near the large detent → activeIndex settles at 1.
    downId(handleEl(), 600, 1)
    winId("pointermove", 50, 1)
    winId("pointerup", 50, 1)
    expect(heightVar()).toBe("100dvh")
    // Close, then reopen: the open-edge reset returns to the first detent.
    rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        open={false}
      />,
    )
    rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Details"
        detents={["medium", "large"]}
        open
      />,
    )
    expect(heightVar()).toBe("50dvh")
  })
})

describe("Sheet — P2 controlled dismiss settlement", () => {
  it("settles a rejected drag dismissal at its valid resting detent", async () => {
    const original = window.innerHeight
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true })
    try {
      const onOpenChange = vi.fn()
      render(
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          aria-label="Details"
          open
          detents={["medium"]}
          onOpenChange={onOpenChange}
        />,
      )
      pointer.down(handleEl(), 200)
      pointer.up(600)
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(heightVar()).toBe("50dvh")
    } finally {
      Object.defineProperty(window, "innerHeight", { value: original, configurable: true })
    }
  })
})

describe("Sheet approved invalid fraction policy", () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "uses the existing large stop for %s",
    (fraction) => {
      const changed = vi.fn()
      render(
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          aria-label="Details"
          detents={[{ fraction }]}
          defaultOpen
          onOpenChange={changed}
        />,
      )
      expect(heightVar()).toBe("100dvh")
      expect(changed).not.toHaveBeenCalled()
    },
  )
})

describe("Sheet — accessible detents and reconciliation", () => {
  const resize = (): HTMLElement => screen.getByRole("button", { name: "Resize sheet" })

  it("offers a named keyboard-only button with the current percentage, even with a hidden indicator", () => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", "large"]}
        dragIndicator="hidden"
      />,
    )
    expect(resize()).toHaveAttribute("type", "button")
    expect(resize()).toHaveAccessibleDescription("50%")
    expect(resize().closest('[aria-hidden="true"]')).toBeNull()
    expect(document.querySelector(".lq-sheet-grabber")).toBeNull()
  })

  it("uses the caller's resizeLabel", () => {
    render(
      <Sheet
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", "large"]}
        resizeLabel="Redimensionar hoja"
      />,
    )
    expect(screen.getByRole("button", { name: "Redimensionar hoja" })).toBeInTheDocument()
  })

  it.each([
    { detents: ["large", "full"] as const },
    { detents: [] as const },
    { height: "content" as const, detents: ["medium", "large"] as const },
  ])("omits the resize button when there are no multiple effective detent heights: %j", (props) => {
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        {...props}
      />,
    )
    expect(screen.queryByRole("button", { name: "Resize sheet" })).toBeNull()
  })

  it("cycles ascending unique heights and wraps without dismissing or submitting", () => {
    const change = vi.fn()
    const submit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={submit}>
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          defaultOpen
          aria-label="Details"
          onOpenChange={change}
          detents={["medium", "full", "large", { fraction: 0.2 }]}
        />
      </form>,
    )
    for (const expected of ["100dvh", "20dvh", "50dvh"]) {
      fireEvent.click(resize())
      expect(heightVar()).toBe(expected)
    }
    expect(change).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
  })

  it("bounds arrow keys and Home/End without wrapping or dismissing at zero", () => {
    const change = vi.fn()
    render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", { fraction: 0 }, "large"]}
        onOpenChange={change}
      />,
    )
    for (const [key, expected] of [
      ["ArrowUp", "100dvh"],
      ["ArrowUp", "100dvh"],
      ["Home", "0dvh"],
      ["ArrowDown", "0dvh"],
      ["End", "100dvh"],
      ["ArrowDown", "50dvh"],
    ]) {
      fireEvent.keyDown(resize(), { key })
      expect(heightVar()).toBe(expected)
    }
    expect(change).not.toHaveBeenCalled()
  })

  it("retains a selected height through reorder and selects the nearest new stop with lower ties", () => {
    const view = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", "large"]}
      />,
    )
    fireEvent.keyDown(resize(), { key: "End" })
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["large", "medium"]}
      />,
    )
    expect(heightVar()).toBe("100dvh")
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={[{ fraction: 0.3 }]}
      />,
    )
    expect(heightVar()).toBe("30dvh")
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={[{ fraction: 0.5 }, { fraction: 0.1 }]}
      />,
    )
    expect(heightVar()).toBe("10dvh")
  })

  it("reconciles removal after pointer selection without falling back to large", () => {
    const view = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", "large"]}
      />,
    )
    pointer.down(handleEl(), 500)
    pointer.up(0)
    expect(heightVar()).toBe("100dvh")
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={[{ fraction: 0.3 }]}
      />,
    )
    expect(heightVar()).toBe("30dvh")
  })

  it("cancels old pointer listeners when the detents change mid-gesture", () => {
    const change = vi.fn()
    const view = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", "large"]}
        onOpenChange={change}
      />,
    )
    pointer.down(handleEl(), 500)
    pointer.move(100)
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={[{ fraction: 0.3 }]}
        onOpenChange={change}
      />,
    )
    expect(card()).not.toHaveAttribute("data-dragging")
    pointer.move(900)
    pointer.up(900)
    expect(heightVar()).toBe("30dvh")
    expect(change).not.toHaveBeenCalled()
  })

  it("cancels an active gesture on height-mode change and preserves auto sizing", () => {
    const view = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        detents={["medium", "large"]}
      />,
    )
    pointer.down(handleEl(), 500)
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        defaultOpen
        aria-label="Details"
        height="content"
        detents={["medium", "large"]}
      />,
    )
    pointer.move(900)
    pointer.up(900)
    expect(card()).not.toHaveAttribute("data-dragging")
    expect(heightVar()).toBe("auto")
  })

  it("reopens at the first supplied stop after keyboard selection", () => {
    const view = render(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open
        aria-label="Details"
        detents={["medium", "large"]}
      />,
    )
    fireEvent.keyDown(resize(), { key: "End" })
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open={false}
        aria-label="Details"
        detents={["medium", "large"]}
      />,
    )
    view.rerender(
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open
        aria-label="Details"
        detents={["medium", "large"]}
      />,
    )
    expect(heightVar()).toBe("50dvh")
  })
})
