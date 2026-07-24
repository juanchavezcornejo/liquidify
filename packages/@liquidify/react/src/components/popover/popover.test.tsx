/**
 * Unit suite for the Popover component (LQ-726).
 *
 * Popover is the caret-bearing sibling of ActionSheet — the web analogue of
 * SwiftUI `.popover(isPresented:attachmentAnchor:arrowEdge:content:)`. It
 * composes the shared `Popup` primitive with its caret ENABLED and a
 * `role="dialog"` panel carrying arbitrary free-form `children` (contrast
 * ActionSheet's role-coded `actions[]` / `role="menu"`). It is a non-modal
 * disclosure: no scrim, no focus trap; outside tap, `Escape`, or focus
 * leaving the panel all dismiss it (Popup's `closeOnFocusOut`).
 *
 * Open state rides the shared `useControllableState` machine (§6.1) through
 * the presentation triad (`open` / `defaultOpen` / `onOpenChange`,
 * ADR-0015); the §9 ten-case matrix is re-proved through the real DOM surface
 * via `describeControlledStateContract` below.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `caret` prop passed to `Popup.Content`
 * (render it without a caret) — the "renders the caret nub" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Button } from "../button/button"
import { Link } from "../link/link"
import { Popover } from "./popover"

afterEach(() => {
  cleanup()
})

const trigger = <button type="button">Show popover</button>

const open = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Show popover" }))
}

// ---------------------------------------------------------------------------
// Systemic ARIA/data passthrough: a CURATED component (Button / Link) used as
// the `trigger` must expose the Slot-merged disclosure attributes in the real
// DOM. Popup.Trigger stamps `aria-haspopup` / `aria-expanded` / `aria-controls`
// / `data-state` as merged React props via Slot; a curated trigger that
// destructures its own props and never forwards the unknown aria-*/data-* keys
// silently drops them (the trigger renders with none of the disclosure ARIA).
// A raw `<button>` trigger cannot regress-catch this — a host element spreads
// every prop; only a curated component can drop them.
// ---------------------------------------------------------------------------
describe("Popover — curated trigger forwards Slot-merged ARIA/data", () => {
  it("stamps aria-haspopup / aria-expanded / data-state on a Button trigger while closed", () => {
    render(<Popover trigger={<Button>Details</Button>}>Body</Popover>)
    const btn = screen.getByRole("button", { name: "Details" })
    expect(btn).toHaveAttribute("aria-haspopup", "dialog")
    expect(btn).toHaveAttribute("aria-expanded", "false")
    expect(btn).toHaveAttribute("data-state", "closed")
    expect(btn).not.toHaveAttribute("aria-controls")
  })

  it("flips aria-expanded / aria-controls / data-state when a Button trigger opens the popover", () => {
    render(<Popover trigger={<Button>Details</Button>}>Body</Popover>)
    const btn = screen.getByRole("button", { name: "Details" })
    fireEvent.click(btn)
    const dialog = screen.getByRole("dialog")
    expect(btn).toHaveAttribute("aria-expanded", "true")
    expect(btn).toHaveAttribute("aria-controls", dialog.id)
    expect(btn).toHaveAttribute("data-state", "open")
  })

  it("stamps the disclosure ARIA/data on a Link trigger too (sibling curated component)", () => {
    render(<Popover trigger={<Link>Details</Link>}>Body</Popover>)
    const link = screen.getByText("Details")
    expect(link).toHaveAttribute("aria-haspopup", "dialog")
    expect(link).toHaveAttribute("aria-expanded", "false")
    expect(link).toHaveAttribute("data-state", "closed")
    fireEvent.click(link)
    expect(link).toHaveAttribute("aria-expanded", "true")
    expect(link).toHaveAttribute("aria-controls", screen.getByRole("dialog").id)
  })
})

// ---------------------------------------------------------------------------
// 1. Trigger + open/close
// ---------------------------------------------------------------------------
describe("Popover — trigger + open/close", () => {
  it("renders the trigger and no panel while closed", () => {
    render(<Popover trigger={trigger}>Body</Popover>)
    expect(screen.getByRole("button", { name: "Show popover" })).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("opens the anchored bubble on trigger click, rendering free-form children", () => {
    render(
      <Popover trigger={trigger}>
        <p>Free-form body</p>
      </Popover>,
    )
    open()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Free-form body")).toBeInTheDocument()
  })

  it("toggles closed on a second trigger click", () => {
    render(<Popover trigger={trigger}>Body</Popover>)
    open()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    open()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the panel as a glass Popup surface WITH a caret (contrast ActionSheet)", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    const panel = document.querySelector(".lq-popover") as HTMLElement
    expect(panel).toHaveClass("lq-glass")
    expect(document.querySelector(".lq-popup-caret")).toBeInTheDocument()
  })

  it("defaults the panel glass material to frosted (matching Alert / ActionSheet)", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    const panel = document.querySelector(".lq-popover") as HTMLElement
    expect(panel).toHaveAttribute("data-glass-material", "frosted")
  })

  it("renders no scrim (non-modal disclosure, contrast Alert)", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    expect(document.querySelector(".lq-overlay-scrim")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Accessible name
// ---------------------------------------------------------------------------
describe("Popover — accessible name", () => {
  it("labels the panel 'Popover' by default", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-label", "Popover")
  })

  it("forwards an explicit aria-label", () => {
    render(
      <Popover trigger={trigger} aria-label="Details" defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-label", "Details")
  })

  it("forwards aria-labelledby", () => {
    render(
      <div>
        <h2 id="heading">Details</h2>
        <Popover trigger={trigger} aria-labelledby="heading" defaultOpen>
          Body
        </Popover>
      </div>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-labelledby", "heading")
  })
})

// ---------------------------------------------------------------------------
// 3. Placement + alignment (forwarded to Popup)
// ---------------------------------------------------------------------------
describe("Popover — placement + align", () => {
  it("defaults placement to bottom", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("data-placement", "bottom")
  })

  it("forwards a custom placement", () => {
    render(
      <Popover trigger={trigger} placement="top" defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("data-placement", "top")
  })

  it("forwards a custom align", () => {
    render(
      <Popover trigger={trigger} align="start" defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("data-align", "start")
  })

  it("defaults align to center", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("data-align", "center")
  })
})

// ---------------------------------------------------------------------------
// 4. Controlled contract / dismissal (ADR-0015 §8)
// ---------------------------------------------------------------------------
describe("Popover — controlled / dismissal", () => {
  it("seeds the uncontrolled open state from defaultOpen", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("controlled open prop drives visibility; trigger click only notifies", () => {
    const onOpenChange = vi.fn()
    render(
      <Popover trigger={trigger} open onOpenChange={onOpenChange}>
        Body
      </Popover>,
    )
    open()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // open is still true → stays mounted (parent owns it).
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("a parent-driven controlled open toggle updates visibility without calling onOpenChange", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <Popover trigger={trigger} open={false} onOpenChange={onOpenChange}>
        Body
      </Popover>,
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    rerender(
      <Popover trigger={trigger} open onOpenChange={onOpenChange}>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("ignores a later defaultOpen change once mounted (uncontrolled seed read once)", () => {
    const { rerender } = render(
      <Popover trigger={trigger} defaultOpen={false}>
        Body
      </Popover>,
    )
    rerender(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("does not fire onOpenChange when re-rendered with the same controlled open value", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <Popover trigger={trigger} open onOpenChange={onOpenChange}>
        Body
      </Popover>,
    )
    rerender(
      <Popover trigger={trigger} open onOpenChange={onOpenChange}>
        Body
      </Popover>,
    )
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("warns in dev when the open prop switches from uncontrolled to controlled", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(<Popover trigger={trigger}>Body</Popover>)
    rerender(
      <Popover trigger={trigger} open>
        Body
      </Popover>,
    )
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("uncontrolled to controlled"))
    spy.mockRestore()
  })

  it("server-renders the trigger and no panel", () => {
    const html = renderToString(<Popover trigger={<button type="button">Show popover</button>}>Body</Popover>)
    expect(html).toContain("Show popover")
    expect(html).not.toContain("Body")
  })

  it("Escape closes and restores focus to the trigger", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show popover" }))
  })

  it("an outside pointer-down closes", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        Body
      </Popover>,
    )
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("has no axe-detectable violations when open", async () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        <p>Free-form body</p>
      </Popover>,
    )
    expect(await runAxeUnit(document.querySelector(".lq-popover") as Element)).toEqual([])
  })

  it("forwards placement, material, and className to the Popup panel", () => {
    render(
      <Popover trigger={trigger} placement="top" material="frosted" className="extra" defaultOpen>
        Body
      </Popover>,
    )
    const panel = document.querySelector(".lq-popover") as HTMLElement
    expect(panel).toHaveClass("extra")
    expect(panel).toHaveAttribute("data-placement", "top")
    expect(panel).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 5. Focus-loss dismissal (non-modal disclosure — no focus trap)
// ---------------------------------------------------------------------------
describe("Popover — focus-loss dismissal", () => {
  const Outside = (): React.ReactElement => (
    <button type="button" data-testid="outside">
      Outside
    </button>
  )

  it("moves focus onto the panel's first focusable child on open", () => {
    render(
      <Popover trigger={trigger}>
        <button type="button">Inside</button>
      </Popover>,
    )
    open()
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Inside" }))
  })

  it("falls back to focusing the panel itself when it has no focusable children", () => {
    render(<Popover trigger={trigger}>Plain text body</Popover>)
    open()
    expect(document.activeElement).toBe(screen.getByRole("dialog"))
  })

  it("closes and fires onOpenChange(false) once when focus leaves the panel (Tab-out)", () => {
    const onOpenChange = vi.fn()
    render(
      <div>
        <Popover trigger={trigger} defaultOpen onOpenChange={onOpenChange}>
          <button type="button">Inside</button>
        </Popover>
        <Outside />
      </div>,
    )
    const inside = screen.getByRole("button", { name: "Inside" })
    fireEvent.focusOut(inside, { relatedTarget: screen.getByTestId("outside") })
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("restores focus to the trigger on focus-loss", () => {
    render(
      <div>
        <Popover trigger={trigger} defaultOpen>
          <button type="button">Inside</button>
        </Popover>
        <Outside />
      </div>,
    )
    const inside = screen.getByRole("button", { name: "Inside" })
    fireEvent.focusOut(inside, { relatedTarget: screen.getByTestId("outside") })
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show popover" }))
  })

  it("does not close when focus moves between two nodes inside the panel (no focus trap needed)", () => {
    render(
      <Popover trigger={trigger} defaultOpen>
        <button type="button">A</button>
        <button type="button">B</button>
      </Popover>,
    )
    const a = screen.getByRole("button", { name: "A" })
    const b = screen.getByRole("button", { name: "B" })
    fireEvent.focusOut(a, { relatedTarget: b })
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("ignores a focusout with no relatedTarget (incidental blur)", () => {
    const onOpenChange = vi.fn()
    render(
      <Popover trigger={trigger} defaultOpen onOpenChange={onOpenChange}>
        <button type="button">Inside</button>
      </Popover>,
    )
    fireEvent.focusOut(screen.getByRole("button", { name: "Inside" }), { relatedTarget: null })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. Ref forwarding + narrowing (charter §4)
// ---------------------------------------------------------------------------
describe("Popover — ref forwarding + narrowing (charter §4)", () => {
  it("forwards ref to the role=dialog panel and null while closed", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Popover trigger={trigger} ref={ref} defaultOpen>
        Body
      </Popover>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toBe(screen.getByRole("dialog"))
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(ref.current).toBeNull()
  })

  it("type-rejects a ref bound to the wrong element (narrowing bites)", () => {
    const wrong = createRef<HTMLSpanElement>()
    render(
      // @ts-expect-error — ref is Ref<HTMLDivElement>; a span ref must not typecheck.
      <Popover trigger={trigger} ref={wrong} defaultOpen>
        Body
      </Popover>,
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Out-of-scope axes are type errors, not accept-and-ignore (P0.B6)
// ---------------------------------------------------------------------------
describe("Popover — tint / size are not on the public surface (P0.B6)", () => {
  it("type-rejects tint: the visual contract has no tint axis", () => {
    render(
      // @ts-expect-error — Popover does not support `tint`; it must not accept-and-ignore it.
      <Popover trigger={trigger} tint="red">
        Body
      </Popover>,
    )
    expect(screen.getByRole("button", { name: "Show popover" })).toBeInTheDocument()
  })

  it("type-rejects size: Popover is not sizable", () => {
    render(
      // @ts-expect-error — Popover does not support `size`; there is no size axis.
      <Popover trigger={trigger} size="large">
        Body
      </Popover>,
    )
    expect(screen.getByRole("button", { name: "Show popover" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves Popover's public
// presentation triad (`open` / `defaultOpen` / `onOpenChange`) is wired onto
// the shared machine, including the dev mode-switch warning naming
// Popover.open.
// ---------------------------------------------------------------------------
describeControlledStateContract<boolean>({
  componentName: "Popover",
  propName: "open",
  initial: false,
  other: true,
  expectedRequest: true,
  element: ({ value, defaultValue, onChange }) => (
    <Popover trigger={trigger} open={value} defaultOpen={defaultValue} onOpenChange={onChange}>
      Body
    </Popover>
  ),
  readValue: () => screen.queryByRole("dialog") !== null,
  requestChange: open,
  ssrMarker: (isOpen) => `aria-expanded="${isOpen}"`,
  silentInteractions: [
    {
      name: "a pointer-down inside the panel (only OUTSIDE dismisses)",
      element: (onChange) => (
        <Popover trigger={trigger} defaultOpen onOpenChange={onChange}>
          <button type="button">Inside</button>
        </Popover>
      ),
      interact: () => fireEvent.pointerDown(screen.getByRole("button", { name: "Inside" })),
    },
  ],
})
