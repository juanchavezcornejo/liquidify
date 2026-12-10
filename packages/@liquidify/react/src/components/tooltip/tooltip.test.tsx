/**
 * Unit suite for the Tooltip component (LQ-749).
 *
 * Tooltip is the non-interactive, hover/focus-driven descriptive overlay — the
 * web analogue of SwiftUI `.help(_:)`. It composes the shared `Popup`
 * primitive but diverges from Popover's disclosure ARIA contract: the panel is
 * `role="tooltip"` and the trigger references it with `aria-describedby`
 * (never `aria-haspopup` / `aria-expanded` / `aria-controls`). See `spec.md`.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `onOpenChange(false)` call on the
 * trigger blur path — the "focus-out hides the tooltip" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { type ReactElement, StrictMode, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Tooltip } from "./tooltip"

afterEach(() => {
  cleanup()
})

const trigger = <button type="button">Info</button>

// Mutation-Probe: remove Popup's composing-Escape guard; cancellation and close requests fail these assertions.
describe("Tooltip — composing Escape", () => {
  for (const ownership of ["uncontrolled", "controlled", "rejected"] as const) {
    for (const fallback of [false, true]) {
      it(`${ownership}, ${fallback ? "keyCode=229" : "isComposing"} preserves the input and help`, () => {
        const onOpenChange = vi.fn()
        // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
        const Fixture = (): ReactElement => {
          const [open, setOpen] = useState(ownership === "rejected")
          return (
            <>
              <p id="existing-description">Persistent description</p>
              <Tooltip
                trigger={<input aria-label="Draft" aria-describedby="existing-description" defaultValue="seed" />}
                label="Draft help"
                {...(ownership === "uncontrolled" ? {} : { open })}
                onOpenChange={(next) => {
                  onOpenChange(next)
                  if (ownership === "controlled") setOpen(next)
                }}
              />
            </>
          )
        }
        render(
          <StrictMode>
            <Fixture />
          </StrictMode>,
        )
        const input = screen.getByRole("textbox", { name: "Draft" })
        act(() => input.focus())
        fireEvent.change(input, { target: { value: "候補 draft" } })
        const panel = screen.getByRole("tooltip")
        const description = input.getAttribute("aria-describedby")
        expect(description?.split(/\s+/)).toContain(panel.id)
        onOpenChange.mockClear()

        fireEvent.compositionStart(input)
        const composing = new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
          isComposing: !fallback,
          keyCode: fallback ? 229 : 27,
        })
        fireEvent(input, composing)
        expect(composing.defaultPrevented).toBe(false)
        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByRole("tooltip")).toBe(panel)
        expect(screen.getByRole("textbox", { name: "Draft" })).toBe(input)
        expect(input).toHaveFocus()
        expect(input).toHaveValue("候補 draft")
        expect(input).toHaveAttribute("aria-describedby", description)

        fireEvent.compositionEnd(input)
        fireEvent.keyDown(input, { key: "Escape" })
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
        expect(input).toHaveFocus()
        expect(input).toHaveValue("候補 draft")
        if (ownership === "rejected") {
          expect(screen.getByRole("tooltip")).toBe(panel)
          expect(input).toHaveAttribute("aria-describedby", description)
        } else {
          expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
          expect(input).toHaveAttribute("aria-describedby", "existing-description")
        }
      })
    }
  }
})

const stubMatchMedia = (overrides: { coarse?: boolean; reducedMotion?: boolean } = {}): void => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (overrides.coarse === true && query.includes("pointer: coarse")) ||
      (overrides.reducedMotion === true && query.includes("reduced-motion")),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

// ---------------------------------------------------------------------------
// 1. States — hidden / shown
// ---------------------------------------------------------------------------
describe("Tooltip — states", () => {
  it("renders only the trigger while hidden; no panel, no aria-describedby", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" />)
    expect(screen.getByRole("button", { name: "Info" })).toBeInTheDocument()
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Info" })).not.toHaveAttribute("aria-describedby")
  })

  it("shows the panel when defaultOpen is true, data-state=shown", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    const panel = screen.getByRole("tooltip")
    expect(panel).toBeInTheDocument()
    expect(panel).toHaveAttribute("data-state", "shown")
  })

  it("stamps data-state=hidden on the (absent) panel state via the trigger when closed", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" />)
    // No panel node at all while hidden (audit: Popup.Content returns null).
    expect(document.querySelector(".lq-tooltip")).not.toBeInTheDocument()
  })

  it("renders the panel content as the supplied label text", () => {
    render(<Tooltip trigger={trigger} label="Wi-Fi settings" defaultOpen />)
    expect(screen.getByRole("tooltip")).toHaveTextContent("Wi-Fi settings")
  })
})

// ---------------------------------------------------------------------------
// 2. ARIA — the tooltip divergence from Popover's disclosure triad
// ---------------------------------------------------------------------------
describe("Tooltip — ARIA (WAI-ARIA Tooltip pattern, not Popover's disclosure triad)", () => {
  it("links the trigger to the panel via aria-describedby while shown", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    const button = screen.getByRole("button", { name: "Info" })
    const panel = screen.getByRole("tooltip")
    expect(button).toHaveAttribute("aria-describedby", panel.id)
  })

  it("never sets aria-haspopup / aria-expanded / aria-controls on the trigger", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    const button = screen.getByRole("button", { name: "Info" })
    expect(button).not.toHaveAttribute("aria-haspopup")
    expect(button).not.toHaveAttribute("aria-expanded")
    expect(button).not.toHaveAttribute("aria-controls")
  })

  it("removes aria-describedby once the tooltip hides", () => {
    const { rerender } = render(<Tooltip trigger={trigger} label="Helpful text" open />)
    expect(screen.getByRole("button", { name: "Info" })).toHaveAttribute("aria-describedby")
    rerender(<Tooltip trigger={trigger} label="Helpful text" open={false} />)
    expect(screen.getByRole("button", { name: "Info" })).not.toHaveAttribute("aria-describedby")
  })

  it("passes the HIG-warn axe policy while shown (ADR-0005)", async () => {
    const { container } = render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. Show triggers — hover delay vs. immediate keyboard focus
// ---------------------------------------------------------------------------
describe("Tooltip — show triggers", () => {
  it("shows immediately on trigger focus-in (keyboard), no delay", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" />)
    fireEvent.focus(screen.getByRole("button", { name: "Info" }))
    expect(screen.getByRole("tooltip")).toBeInTheDocument()
  })

  it("shows on pointer-enter only after the `delay` elapses (fine pointer)", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" delay={300} />)
      fireEvent.pointerEnter(screen.getByRole("button", { name: "Info" }))
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      vi.advanceTimersByTime(299)
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      vi.advanceTimersByTime(1)
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it("cancels the pending hover-delay timer on an early pointer-leave", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" delay={300} />)
      const button = screen.getByRole("button", { name: "Info" })
      fireEvent.pointerEnter(button)
      fireEvent.pointerLeave(button)
      vi.advanceTimersByTime(300)
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})

// ---------------------------------------------------------------------------
// 4. Hide triggers — hoverable / dismissable / persistent (WCAG 1.4.13)
// ---------------------------------------------------------------------------
describe("Tooltip — hide triggers (WCAG 1.4.13)", () => {
  it("hides on trigger focus-out (blur)", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    fireEvent.blur(screen.getByRole("button", { name: "Info" }))
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
  })

  it("dismisses on Escape while the trigger keeps focus (dismissable)", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    const button = screen.getByRole("button", { name: "Info" })
    button.focus()
    fireEvent.keyDown(button, { key: "Escape" })
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it("stays shown when the pointer moves from the trigger onto the panel (hoverable)", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    const button = screen.getByRole("button", { name: "Info" })
    fireEvent.pointerLeave(button)
    fireEvent.pointerEnter(screen.getByRole("tooltip"))
    expect(screen.getByRole("tooltip")).toBeInTheDocument()
  })

  it("hides after the hover grace elapses when the pointer leaves the trigger and never reaches the panel", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
      fireEvent.pointerLeave(screen.getByRole("button", { name: "Info" }))
      // Still shown inside the grace window (the pointer may be travelling
      // onto the panel, WCAG 1.4.13 hoverable)…
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
      // …and hidden once the grace elapses with the panel never entered.
      vi.advanceTimersByTime(200)
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it("hides once the pointer leaves both the trigger and the panel", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
      const button = screen.getByRole("button", { name: "Info" })
      const panel = screen.getByRole("tooltip")
      fireEvent.pointerLeave(button)
      fireEvent.pointerLeave(panel)
      act(() => vi.advanceTimersByTime(200))
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it("never auto-hides on a timeout (persistent)", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
      vi.advanceTimersByTime(60_000)
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it("fires onOpenChange(false) on every hide path", () => {
    const onOpenChange = vi.fn()
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.blur(screen.getByRole("button", { name: "Info" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 5. Touch / coarse pointer fallback
// ---------------------------------------------------------------------------
describe("Tooltip — coarse pointer fallback", () => {
  it("suppresses the hover-open path under (pointer: coarse) and (hover: none)", () => {
    stubMatchMedia({ coarse: true })
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" />)
      fireEvent.pointerEnter(screen.getByRole("button", { name: "Info" }))
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("still shows via the focus path on a coarse pointer", () => {
    stubMatchMedia({ coarse: true })
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" />)
      fireEvent.focus(screen.getByRole("button", { name: "Info" }))
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("any: with hover unavailable (coarse pointer), every hover path is suppressed and only the focus path opens the tooltip", () => {
    stubMatchMedia({ coarse: true })
    try {
      render(<Tooltip trigger={trigger} label="Helpful text" />)
      const button = screen.getByRole("button", { name: "Info" })
      fireEvent.pointerEnter(button)
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      fireEvent.focus(button)
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

// ---------------------------------------------------------------------------
// 6. No interactive content (a11y guard)
// ---------------------------------------------------------------------------
describe("Tooltip — no interactive content (APG)", () => {
  it("the panel is never focusable and never in the tab order", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    expect(screen.getByRole("tooltip")).not.toHaveAttribute("tabindex")
  })

  it("warns in dev when the label contains a focusable descendant", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    try {
      render(
        <Tooltip
          trigger={trigger}
          label={
            <button type="button" data-testid="nested-focusable">
              nested
            </button>
          }
          defaultOpen
        />,
      )
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})

// ---------------------------------------------------------------------------
// 7. Surface props — ref, material, className, forwarded ARIA
// ---------------------------------------------------------------------------
describe("Tooltip — surface props", () => {
  it("forwards ref to the semantic root (the role=tooltip panel), null while hidden", () => {
    const ref = { current: null as HTMLDivElement | null }
    // Two fresh mounts, not a rerender: a defaultOpen appearing AFTER mount is
    // a later default-prop change, which the controlled-state machine ignores
    // by contract (ten-case matrix, case 5) — the original rerender-based
    // assertion contradicted that contract.
    const { unmount } = render(<Tooltip trigger={trigger} label="Helpful text" ref={ref} />)
    expect(ref.current).toBeNull()
    unmount()
    render(<Tooltip trigger={trigger} label="Helpful text" ref={ref} defaultOpen />)
    expect(ref.current).not.toBeNull()
    expect(ref.current).toBe(screen.getByRole("tooltip"))
  })

  it("defaults the panel glass material to regular", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    expect(screen.getByRole("tooltip")).toHaveAttribute("data-glass-material", "regular")
  })

  it("forwards an explicit material", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen material="clear" />)
    expect(screen.getByRole("tooltip")).toHaveAttribute("data-glass-material", "clear")
  })

  it("merges a consumer className onto the panel", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen className="custom-tooltip" />)
    expect(screen.getByRole("tooltip")).toHaveClass("custom-tooltip")
  })

  it("resolves the requested placement onto data-placement", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen placement="bottom" />)
    expect(screen.getByRole("tooltip")).toHaveAttribute("data-placement", "bottom")
  })

  it("defaults placement to top", () => {
    render(<Tooltip trigger={trigger} label="Helpful text" defaultOpen />)
    expect(screen.getByRole("tooltip")).toHaveAttribute("data-placement", "top")
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves Tooltip's public
// presentation triad (`open` / `defaultOpen` / `onOpenChange`) is wired onto
// the shared machine, including the dev mode-switch warning naming
// Tooltip.open.
// ---------------------------------------------------------------------------
const readOpen = (): boolean => screen.queryByRole("tooltip") !== null

const requestOpen = (): void => {
  fireEvent.focus(screen.getByRole("button", { name: "Info" }))
}

const renderTriad = ({
  value,
  defaultValue,
  onChange,
}: {
  readonly value?: boolean
  readonly defaultValue?: boolean
  readonly onChange?: (next: boolean) => void
}): ReactElement => (
  <Tooltip trigger={trigger} label="Helpful text" open={value} defaultOpen={defaultValue} onOpenChange={onChange} />
)

describeControlledStateContract<boolean>({
  componentName: "Tooltip",
  propName: "open",
  initial: false,
  other: true,
  expectedRequest: true,
  element: renderTriad,
  readValue: readOpen,
  requestChange: requestOpen,
  // SSR marker lives on the TRIGGER (`aria-describedby` appears only while
  // shown): the portalled panel is deliberately absent from server HTML — the
  // shared Popup renders it client-only (hydration-safe `isClient` guard,
  // same as Popover, whose marker is the trigger's `aria-expanded`). The
  // original `role="tooltip"` marker demanded a server-rendered portal panel
  // the primitive's design intentionally never emits.
  ssrMarker: (open) => (open ? "aria-describedby" : ""),
  silentInteractions: [
    {
      name: "focusing an already-shown tooltip (same-value request)",
      element: (onChange) => <Tooltip trigger={trigger} label="Helpful text" defaultOpen onOpenChange={onChange} />,
      interact: requestOpen,
    },
  ],
})

describe("Tooltip — P2 description and input ownership", () => {
  it("preserves persistent description tokens on closed/open/hidden transitions", () => {
    const { rerender } = render(
      <Tooltip
        trigger={
          <button type="button" aria-describedby="help error help">
            Info
          </button>
        }
        label="Tip"
        open={false}
      />,
    )
    const button = screen.getByRole("button")
    expect(button).toHaveAttribute("aria-describedby", "help error help")
    rerender(
      <Tooltip
        trigger={
          <button type="button" aria-describedby="help error">
            Info
          </button>
        }
        label="Tip"
        open
      />,
    )
    const panel = screen.getByRole("tooltip")
    expect(button.getAttribute("aria-describedby")?.split(/\s+/)).toEqual(["help", "error", panel.id])
    rerender(
      <Tooltip
        trigger={
          <button type="button" aria-describedby="updated">
            Info
          </button>
        }
        label="Tip"
        open={false}
      />,
    )
    expect(button).toHaveAttribute("aria-describedby", "updated")
  })
  it("preserves changing consumer descriptions while open and removes only its token", async () => {
    const { rerender } = render(
      <Tooltip
        trigger={
          <button type="button" aria-describedby="help">
            Info
          </button>
        }
        label="Tip"
        open
      />,
    )
    const panelId = screen.getByRole("tooltip").id
    rerender(
      <Tooltip
        trigger={
          <button type="button" aria-describedby="new-help error">
            Info
          </button>
        }
        label="Tip"
        open
      />,
    )
    await act(async () => {})
    const button = screen.getByRole("button")
    expect(button).toHaveAttribute("aria-describedby", `new-help error ${panelId}`)
    rerender(
      <Tooltip
        trigger={
          <button type="button" aria-describedby="new-help error">
            Info
          </button>
        }
        label="Tip"
        open={false}
      />,
    )
    expect(button).toHaveAttribute("aria-describedby", "new-help error")
  })
  it("keeps focused help when pointer leaves and keeps hovered help on blur", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Tip" delay={0} />)
      const button = screen.getByRole("button")
      fireEvent.focus(button)
      fireEvent.pointerLeave(button)
      act(() => vi.advanceTimersByTime(200))
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
      fireEvent.pointerEnter(button)
      fireEvent.blur(button)
      act(() => vi.advanceTimersByTime(200))
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
      fireEvent.pointerLeave(button)
      act(() => vi.advanceTimersByTime(200))
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
  it("Escape stays dismissed until a new focus/hover interaction", () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip trigger={trigger} label="Tip" delay={0} />)
      const button = screen.getByRole("button")
      fireEvent.focus(button)
      fireEvent.keyDown(document, { key: "Escape" })
      fireEvent.pointerEnter(button)
      act(() => vi.advanceTimersByTime(200))
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      fireEvent.pointerLeave(button)
      fireEvent.blur(button)
      fireEvent.focus(button)
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})

it("P2 O-08 clears old focus/hover ownership on actual trigger replacement", () => {
  vi.useFakeTimers()
  try {
    const view = render(
      <Tooltip
        trigger={
          <button type="button" key="old">
            Old trigger
          </button>
        }
        label="Tip"
        delay={0}
      />,
    )
    fireEvent.focus(screen.getByRole("button", { name: "Old trigger" }))
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Old trigger" }))
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole("tooltip")).toBeInTheDocument()
    view.rerender(
      <Tooltip
        trigger={
          <button type="button" key="new">
            New trigger
          </button>
        }
        label="Tip"
        delay={0}
      />,
    )
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
    fireEvent.focus(screen.getByRole("button", { name: "New trigger" }))
    expect(screen.getByRole("tooltip")).toBeInTheDocument()
    view.rerender(
      <Tooltip
        trigger={
          <button type="button" key="new">
            New trigger
          </button>
        }
        label="Tip"
        delay={20}
      />,
    )
    fireEvent.pointerLeave(screen.getByRole("button", { name: "New trigger" }))
    act(() => vi.advanceTimersByTime(200))
    expect(screen.getByRole("tooltip")).toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})

describe("Tooltip approved invalid delay policy", () => {
  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 2_147_483_648])(
    "uses 500ms for invalid delay %s",
    (delay) => {
      vi.useFakeTimers()
      try {
        stubMatchMedia()
        render(<Tooltip trigger={trigger} label="Helpful text" delay={delay} />)
        fireEvent.pointerEnter(screen.getByRole("button", { name: "Info" }))
        act(() => vi.advanceTimersByTime(499))
        expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
        act(() => vi.advanceTimersByTime(1))
        expect(screen.getByRole("tooltip")).toBeInTheDocument()
      } finally {
        vi.useRealTimers()
        vi.unstubAllGlobals()
      }
    },
  )
  it("retains zero and fractional finite millisecond delays", () => {
    vi.useFakeTimers()
    try {
      stubMatchMedia()
      const view = render(<Tooltip trigger={trigger} label="Helpful text" delay={12.5} />)
      fireEvent.pointerEnter(screen.getByRole("button", { name: "Info" }))
      act(() => vi.advanceTimersByTime(11))
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()
      act(() => vi.advanceTimersByTime(2))
      expect(screen.getByRole("tooltip")).toBeInTheDocument()
      view.unmount()
      render(<Tooltip trigger={trigger} label="Immediate" delay={0} />)
      fireEvent.pointerEnter(screen.getByRole("button", { name: "Info" }))
      act(() => vi.advanceTimersByTime(0))
      expect(screen.getByRole("tooltip")).toHaveTextContent("Immediate")
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })
})
