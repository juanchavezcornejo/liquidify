/**
 * Unit suite for the Presence primitive (audit 2026-07 §6.2).
 *
 * Presence is the ONE internal exit-animation/presence primitive built to
 * replace the three incompatible patterns in the tree (Overlay/DisclosureGroup
 * effect-derived exit, Popup render-phase adjustment, Sheet render-time ref
 * mutation — all still live; adoption is Phase 3). It owns the state machine
 *
 *   unmounted → entering → mounted → exiting → unmounted
 *
 * and exposes exactly two things: the `present` prop (in) and a `data-state`
 * attribute stamped on its single child (out). It renders NO wrapper element —
 * the child element itself is what lands in the DOM, `data-state` stamped on
 * it, the child's own props/ref preserved.
 *
 * Contract encoded below:
 * - `data-state` values are the machine's mounted states: `"entering"`,
 *   `"mounted"`, `"exiting"` (unmounted = not rendered at all).
 * - `entering → mounted` and `exiting → unmounted` advance on the FIRST
 *   `animationend` whose target IS the child node (bubbled descendant
 *   animations must not advance the machine; layered simultaneous animations
 *   on the node settle early — see the migration notes in presence.tsx).
 * - Flipping `present` to `false` preserves the SAME DOM node through the exit
 *   (no unmount-then-remount — the mechanism behind Sheet's wrong-detent
 *   exit-height bug) and never paints a null frame.
 * - Interrupted close/reopen re-enters on the same node; interrupted
 *   open/close exits cleanly.
 * - Under `prefers-reduced-motion: reduce` (or where `matchMedia` is absent —
 *   SSR/legacy jsdom) no animation is awaited: mount lands as `"mounted"`,
 *   unmount is immediate.
 * - Survives StrictMode double-mount.
 * - An `animationcancel` on the node advances the machine ONLY when the
 *   canceled animation is still the node's computed `animation-name` (an
 *   external kill, e.g. an ancestor going `display: none` mid-exit — the node
 *   must not strand mounted at `data-state="exiting"` forever). A cancel whose
 *   name is no longer specified is the browser replacing the animation on a
 *   state flip (enter ↔ exit swap) and must NOT advance the machine.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `e.target === node` guard on the exit
 * animationend handler — the "a descendant's animationend must not unmount"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Presence } from "./presence"

afterEach(() => {
  cleanup()
})

/**
 * Install a `window.matchMedia` stub answering every query with
 * `prefersReduced`. jsdom ships none by default, and the primitive treats an
 * absent matchMedia as "cannot animate", so every suite that exercises the
 * animated paths installs this with `false` first.
 */
const stubMatchMedia = (prefersReduced: boolean): void => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: prefersReduced,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

/** Restore jsdom's default (no matchMedia). */
const unstubMatchMedia = (): void => {
  window.matchMedia = undefined as unknown as typeof window.matchMedia
}

/** The presented child node, or null when unmounted. */
const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-testid="panel"]')

/**
 * Dispatch a native `animationcancel` on `target`. React has no synthetic
 * `onAnimationCancel` (the primitive listens natively) and jsdom has no
 * `AnimationEvent` constructor, so a plain bubbling `Event` carries the
 * `animationName` the handler reads.
 */
const dispatchAnimationCancel = (target: Element, animationName: string): void => {
  const event = new Event("animationcancel", { bubbles: true })
  Object.defineProperty(event, "animationName", { value: animationName })
  target.dispatchEvent(event)
}

/**
 * Stub `getComputedStyle` so the node's specified `animation-name` is
 * `animationName` — jsdom computes none itself, and the cancel handler
 * discriminates external kills from state-flip replacements by comparing the
 * canceled name against it.
 */
const stubComputedAnimationName = (animationName: string): void => {
  vi.spyOn(window, "getComputedStyle").mockReturnValue({ animationName } as CSSStyleDeclaration)
}

// ---------------------------------------------------------------------------
// 1. The state machine (animations available, motion not reduced)
// ---------------------------------------------------------------------------
describe("Presence — state machine", () => {
  beforeEach(() => stubMatchMedia(false))
  afterEach(unstubMatchMedia)

  it("renders nothing while present=false (unmounted)", () => {
    const { container } = render(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).not.toBeInTheDocument()
    expect(container.firstElementChild).toBeNull()
  })

  it("mounts as data-state='entering' when present=true", () => {
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "entering")
  })

  it("advances entering → mounted on the node's own animationend", () => {
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })

  it("a descendant's animationend does NOT advance entering → mounted", () => {
    render(
      <Presence present>
        <div data-testid="panel">
          <span data-testid="inner" />
        </div>
      </Presence>,
    )
    fireEvent.animationEnd(document.querySelector('[data-testid="inner"]') as Element)
    expect(panel()).toHaveAttribute("data-state", "entering")
  })

  it("flips to data-state='exiting' and stays mounted when present turns false", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "exiting")
  })

  it("unmounts on the node's own animationend while exiting", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).not.toBeInTheDocument()
  })

  it("a descendant's animationend must not unmount the exiting node", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel">
          <span data-testid="inner" />
        </div>
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel">
          <span data-testid="inner" />
        </div>
      </Presence>,
    )
    fireEvent.animationEnd(document.querySelector('[data-testid="inner"]') as Element)
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "exiting")
  })

  it("cycles cleanly: unmounted → entering → mounted → exiting → unmounted → entering again", () => {
    const { rerender } = render(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).not.toBeInTheDocument()

    rerender(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "entering")
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).toHaveAttribute("data-state", "mounted")

    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "exiting")
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).not.toBeInTheDocument()

    rerender(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "entering")
  })
})

// ---------------------------------------------------------------------------
// 2. Node preservation — no unmount-then-remount, no painted null frame
// ---------------------------------------------------------------------------
describe("Presence — preserves the DOM node during exit", () => {
  beforeEach(() => stubMatchMedia(false))
  afterEach(unstubMatchMedia)

  it("the exiting node is the SAME node that was mounted (no remount)", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    const mountedNode = panel() as HTMLElement
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    // Overlay's legacy pattern unmounts for one commit and remounts a FRESH
    // node for the exit animation — the captured node would be disconnected.
    expect(mountedNode.isConnected).toBe(true)
    expect(panel()).toBe(mountedNode)
  })

  it("closing while still entering exits on the same node (interrupted open/close)", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    const enteringNode = panel() as HTMLElement
    expect(enteringNode).toHaveAttribute("data-state", "entering")
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toBe(enteringNode)
    expect(enteringNode).toHaveAttribute("data-state", "exiting")
    fireEvent.animationEnd(enteringNode)
    expect(panel()).not.toBeInTheDocument()
  })

  it("renders no wrapper element — the child itself is stamped", () => {
    const { container } = render(
      <Presence present>
        <div data-testid="panel" className="my-panel" />
      </Presence>,
    )
    const first = container.firstElementChild as HTMLElement
    expect(first).toBe(panel())
    expect(first).toHaveClass("my-panel")
    expect(first).toHaveAttribute("data-state")
  })

  it("forwards the child's own ref to the presented node", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Presence present>
        <div data-testid="panel" ref={ref} />
      </Presence>,
    )
    expect(ref.current).toBe(panel())
  })
})

// ---------------------------------------------------------------------------
// 3. Interrupted close/reopen
// ---------------------------------------------------------------------------
describe("Presence — interrupted close/reopen", () => {
  beforeEach(() => stubMatchMedia(false))
  afterEach(unstubMatchMedia)

  it("re-presenting mid-exit re-enters on the same node (never unmounts)", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    const node = panel() as HTMLElement

    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(node).toHaveAttribute("data-state", "exiting")

    rerender(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toBe(node)
    expect(node).toHaveAttribute("data-state", "entering")
  })

  it("the stale exit animation's animationend after reopen must NOT unmount", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    rerender(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    // The interrupted exit keyframes still finish on the real node — that end
    // event now belongs to the (re)enter, not the abandoned exit.
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })

  it("close after an interrupted reopen still exits and unmounts", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    rerender(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "exiting")
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Reduced motion / no matchMedia — no animation is awaited
// ---------------------------------------------------------------------------
describe("Presence — reduced motion", () => {
  afterEach(unstubMatchMedia)

  it("prefers-reduced-motion mounts directly as data-state='mounted' (no enter wait)", () => {
    stubMatchMedia(true)
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })

  it("prefers-reduced-motion unmounts immediately on present=false (exit skipped)", () => {
    stubMatchMedia(true)
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).not.toBeInTheDocument()
  })

  it("without matchMedia (SSR-like) presence is synchronous both ways", () => {
    unstubMatchMedia()
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "mounted")
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. StrictMode double-mount
// ---------------------------------------------------------------------------
describe("Presence — StrictMode", () => {
  beforeEach(() => stubMatchMedia(false))
  afterEach(unstubMatchMedia)

  it("mounts exactly one node with a valid state under StrictMode", () => {
    render(
      <StrictMode>
        <Presence present>
          <div data-testid="panel" />
        </Presence>
      </StrictMode>,
    )
    expect(document.querySelectorAll('[data-testid="panel"]')).toHaveLength(1)
    expect(panel()).toHaveAttribute("data-state", "entering")
  })

  it("runs the full lifecycle under StrictMode double-invoked effects", () => {
    const { rerender } = render(
      <StrictMode>
        <Presence present>
          <div data-testid="panel" />
        </Presence>
      </StrictMode>,
    )
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).toHaveAttribute("data-state", "mounted")

    rerender(
      <StrictMode>
        <Presence present={false}>
          <div data-testid="panel" />
        </Presence>
      </StrictMode>,
    )
    expect(panel()).toHaveAttribute("data-state", "exiting")
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).not.toBeInTheDocument()
  })

  it("survives an interrupted close/reopen under StrictMode", () => {
    const { rerender } = render(
      <StrictMode>
        <Presence present>
          <div data-testid="panel" />
        </Presence>
      </StrictMode>,
    )
    fireEvent.animationEnd(panel() as Element)
    const node = panel() as HTMLElement
    rerender(
      <StrictMode>
        <Presence present={false}>
          <div data-testid="panel" />
        </Presence>
      </StrictMode>,
    )
    rerender(
      <StrictMode>
        <Presence present>
          <div data-testid="panel" />
        </Presence>
      </StrictMode>,
    )
    expect(panel()).toBe(node)
    expect(node).toHaveAttribute("data-state", "entering")
  })
})

// ---------------------------------------------------------------------------
// 6. animationcancel — externally killed animations must not strand the node
// ---------------------------------------------------------------------------
describe("Presence — animationcancel", () => {
  beforeEach(() => stubMatchMedia(false))
  afterEach(() => {
    vi.restoreAllMocks()
    unstubMatchMedia()
  })

  it("a canceled exit animation still unmounts (ancestor display:none kills the exit)", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "exiting")
    // The exit keyframes are killed externally (e.g. an ancestor goes
    // display:none): animationend never fires — the cancel must unmount, or
    // the node is stranded at data-state="exiting" forever.
    stubComputedAnimationName("lq-exit")
    dispatchAnimationCancel(panel() as Element, "lq-exit")
    expect(panel()).not.toBeInTheDocument()
  })

  it("a canceled enter animation settles the node as mounted", () => {
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "entering")
    stubComputedAnimationName("lq-enter")
    dispatchAnimationCancel(panel() as Element, "lq-enter")
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })

  it("the enter animation's replacement-cancel on close must NOT skip the exit", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "exiting")
    // Flipping data-state entering → exiting swaps the CSS animation; the
    // browser fires animationcancel for the ABANDONED enter. Its name is no
    // longer the node's specified animation-name — the machine must hold.
    stubComputedAnimationName("lq-exit")
    dispatchAnimationCancel(panel() as Element, "lq-enter")
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "exiting")
  })

  it("the exit animation's replacement-cancel on reopen must NOT unmount", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    rerender(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    expect(panel()).toHaveAttribute("data-state", "entering")
    // The abandoned exit's cancel fires after the reopen swapped the
    // animation back to the enter — it must not touch the machine.
    stubComputedAnimationName("lq-enter")
    dispatchAnimationCancel(panel() as Element, "lq-exit")
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "entering")
  })

  it("a descendant's animationcancel does not advance the machine", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel">
          <span data-testid="inner" />
        </div>
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel">
          <span data-testid="inner" />
        </div>
      </Presence>,
    )
    stubComputedAnimationName("lq-exit")
    dispatchAnimationCancel(document.querySelector('[data-testid="inner"]') as Element, "lq-exit")
    expect(panel()).toBeInTheDocument()
    expect(panel()).toHaveAttribute("data-state", "exiting")
  })

  it("unmounts on a canceled exit whose name is one of several layered animations", () => {
    const { rerender } = render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    rerender(
      <Presence present={false}>
        <div data-testid="panel" />
      </Presence>,
    )
    stubComputedAnimationName("lq-fade, lq-exit")
    dispatchAnimationCancel(panel() as Element, "lq-exit")
    expect(panel()).not.toBeInTheDocument()
  })

  it("ignores an animationcancel that carries no animation name (presence.tsx:164)", () => {
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element) // → mounted
    // A cancel whose `animationName` is not a string (undefined here) is
    // discarded before the computed-name comparison; the node holds.
    const node = panel() as Element
    const event = new Event("animationcancel", { bubbles: true })
    node.dispatchEvent(event) // no animationName property → typeof !== "string"
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })

  it("a matching-name cancel while already mounted is a no-op (presence.tsx:172)", () => {
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element) // entering → mounted
    // The cancel passes every guard but the state updater's fall-through keeps
    // a `mounted` node mounted (neither entering nor exiting).
    stubComputedAnimationName("lq-enter")
    dispatchAnimationCancel(panel() as Element, "lq-enter")
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })
})

// ---------------------------------------------------------------------------
// 7. onAnimationEnd — child's own handler + stray-frame fall-through
// ---------------------------------------------------------------------------
describe("Presence — onAnimationEnd passthrough", () => {
  beforeEach(() => stubMatchMedia(false))
  afterEach(unstubMatchMedia)

  it("forwards animationend to the child's own onAnimationEnd (presence.tsx:146)", () => {
    const childHandler = vi.fn()
    render(
      <Presence present>
        <div data-testid="panel" onAnimationEnd={childHandler} />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element)
    expect(childHandler).toHaveBeenCalledTimes(1)
  })

  it("a stray animationend while mounted holds the state (presence.tsx:148 fall-through)", () => {
    render(
      <Presence present>
        <div data-testid="panel" />
      </Presence>,
    )
    fireEvent.animationEnd(panel() as Element) // entering → mounted
    expect(panel()).toHaveAttribute("data-state", "mounted")
    // A second animationend arrives while mounted — the updater's `: current`
    // arm leaves the machine untouched.
    fireEvent.animationEnd(panel() as Element)
    expect(panel()).toHaveAttribute("data-state", "mounted")
  })

  it("reopening under reduced motion re-enters directly as mounted (presence.tsx:137)", () => {
    unstubMatchMedia()
    stubMatchMedia(true) // prefers-reduced-motion: reduce → cannot animate
    try {
      const { rerender } = render(
        <Presence present>
          <div data-testid="panel" />
        </Presence>,
      )
      expect(panel()).toHaveAttribute("data-state", "mounted")
      rerender(
        <Presence present={false}>
          <div data-testid="panel" />
        </Presence>,
      )
      expect(panel()).not.toBeInTheDocument() // exit is immediate under reduce
      rerender(
        <Presence present>
          <div data-testid="panel" />
        </Presence>,
      )
      // The present flip re-enters, and with animation unavailable the
      // `canAnimate() ? "entering" : "mounted"` arm lands directly on mounted.
      expect(panel()).toHaveAttribute("data-state", "mounted")
    } finally {
      unstubMatchMedia()
    }
  })
})
