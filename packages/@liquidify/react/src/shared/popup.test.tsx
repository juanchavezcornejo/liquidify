/**
 * Unit suite for the Popup primitive (LQ-726).
 *
 * Popup is the shared anchored-popover substrate ActionSheet (and future
 * anchored surfaces) build on — a compound `Popup` / `Popup.Trigger` /
 * `Popup.Content` that portals a floating glass panel anchored to its trigger,
 * with an open/defaultOpen/onOpenChange controlled triad, Escape +
 * outside-pointerdown dismissal (focus returns to the trigger on Escape),
 * reflow on scroll/resize, a `color-scheme` re-stamp across the portal, and an
 * pointing at the anchor. Distinct from the future `Popover`
 * component — hence the reserved `Popup` name and `lq-popup-` namespace.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): make `aria-controls` always the content id (drop
 * the `isOpen ?` guard) — the "closed trigger has no aria-controls" test goes
 * red.
 */

/// <reference types="@testing-library/jest-dom" />
import { Theme } from "@liquidify/glass"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createRef, type ReactElement } from "react"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Popup } from "./popup"

afterEach(() => {
  cleanup()
})

const Basic = (props: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (o: boolean) => void
  placement?: "top" | "bottom" | "left" | "right"
}): ReactElement => (
  <Popup
    open={props.open}
    defaultOpen={props.defaultOpen}
    onOpenChange={props.onOpenChange}
    placement={props.placement}
  >
    <Popup.Trigger>Show actions</Popup.Trigger>
    <Popup.Content role="menu" aria-label="Actions">
      <button type="button">Take Photo</button>
    </Popup.Content>
  </Popup>
)

const openTrigger = (): void => {
  fireEvent.click(document.body.querySelector(".lq-popup-trigger") as Element)
}

// ---------------------------------------------------------------------------
// 1. Trigger
// ---------------------------------------------------------------------------
describe("Popup.Trigger", () => {
  it("renders a native button with the label", () => {
    render(<Basic />)
    const trigger = document.body.querySelector(".lq-popup-trigger")
    expect(trigger?.tagName).toBe("BUTTON")
    expect(trigger).toHaveTextContent("Show actions")
    expect(trigger).toHaveAttribute("type", "button")
  })

  it("is collapsed by default: aria-expanded=false, no aria-controls", () => {
    render(<Basic />)
    const trigger = document.body.querySelector(".lq-popup-trigger")
    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(trigger).not.toHaveAttribute("aria-controls")
    expect(trigger).toHaveAttribute("aria-haspopup", "menu")
  })

  it("opens on click and wires aria-expanded + aria-controls", () => {
    render(<Basic />)
    openTrigger()
    const trigger = document.body.querySelector(".lq-popup-trigger") as HTMLElement
    const panel = document.body.querySelector(".lq-popup-content") as HTMLElement
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id)
  })

  it("toggles closed on a second click", () => {
    render(<Basic />)
    openTrigger()
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
    openTrigger()
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })

  it("a disabled trigger does not open", () => {
    render(
      <Popup>
        <Popup.Trigger disabled>Show</Popup.Trigger>
        <Popup.Content role="menu">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    const trigger = document.body.querySelector(".lq-popup-trigger") as HTMLElement
    expect(trigger).toBeDisabled()
    fireEvent.click(trigger)
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })

  it("supports a configurable aria-haspopup", () => {
    render(
      <Popup hasPopup="dialog">
        <Popup.Trigger>Show</Popup.Trigger>
        <Popup.Content>
          <p>x</p>
        </Popup.Content>
      </Popup>,
    )
    expect(document.body.querySelector(".lq-popup-trigger")).toHaveAttribute("aria-haspopup", "dialog")
  })

  it("asChild merges the trigger props onto a custom child element", () => {
    render(
      <Popup>
        <Popup.Trigger asChild>
          <a href="#go" data-custom="yes">
            Custom
          </a>
        </Popup.Trigger>
        <Popup.Content role="menu">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    const link = document.body.querySelector("a[data-custom='yes']") as HTMLElement
    expect(link).toBeInTheDocument()
    expect(link).toHaveClass("lq-popup-trigger")
    expect(link).toHaveAttribute("aria-haspopup", "menu")
    fireEvent.click(link)
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("throws when used outside <Popup>", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Popup.Trigger>x</Popup.Trigger>)).toThrow(/Popup\.Trigger/)
    spy.mockRestore()
  })
})

// ---------------------------------------------------------------------------
// 2. Content
// ---------------------------------------------------------------------------
describe("Popup.Content", () => {
  it("is not in the DOM while closed", () => {
    render(<Basic />)
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })

  it("portals the panel to document.body when open", () => {
    const { container } = render(<Basic />)
    openTrigger()
    expect(container.querySelector(".lq-popup-content")).not.toBeInTheDocument()
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("is a glass surface carrying the consumer role, id, and data-state", () => {
    render(<Basic />)
    openTrigger()
    const panel = document.body.querySelector(".lq-popup-content") as HTMLElement
    expect(panel).toHaveClass("lq-glass")
    expect(panel).toHaveAttribute("role", "menu")
    expect(panel).toHaveAttribute("data-state", "open")
    expect(panel.id).toBeTruthy()
  })

  it("reflects the placement via data-placement (default bottom)", () => {
    render(<Basic />)
    openTrigger()
    expect(document.body.querySelector(".lq-popup-content")).toHaveAttribute("data-placement", "bottom")
  })

  it.each(["top", "bottom", "left", "right"] as const)("honours the %s placement", (placement) => {
    render(<Basic placement={placement} />)
    openTrigger()
    expect(document.body.querySelector(".lq-popup-content")).toHaveAttribute("data-placement", placement)
  })

  it("forwards material + className to the glass panel", () => {
    render(
      <Popup defaultOpen>
        <Popup.Trigger>Show</Popup.Trigger>
        <Popup.Content role="menu" material="frosted" className="extra">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    const panel = document.body.querySelector(".lq-popup-content") as HTMLElement
    expect(panel).toHaveClass("extra")
    expect(panel).toHaveAttribute("data-glass-material", "frosted")
  })

  it("renders its children inside the panel", () => {
    render(<Basic />)
    openTrigger()
    expect(document.body.querySelector(".lq-popup-content")).toHaveTextContent("Take Photo")
  })

  it("throws when used outside <Popup>", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() =>
      render(
        <Popup.Content>
          <p>x</p>
        </Popup.Content>,
      ),
    ).toThrow(/Popup\.Content/)
    spy.mockRestore()
  })
})

// ---------------------------------------------------------------------------
// 2b. Close animation (exit)
// ---------------------------------------------------------------------------
describe("Popup — close animation", () => {
  const realMatchMedia = window.matchMedia

  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  const stubMotion = (reduced: boolean): void => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: reduced }) as unknown as typeof window.matchMedia
  }

  it("holds the panel mounted as data-state='closed' through the exit, then unmounts on animationend", () => {
    stubMotion(false) // motion allowed → exit animation plays
    const { rerender } = render(<Basic open />)
    expect(document.body.querySelector(".lq-popup-content")).toHaveAttribute("data-state", "open")

    // Closing keeps the SAME node mounted (no unmount/remount flicker), flipped
    // to data-state="closed" so the bloom-out plays.
    rerender(<Basic open={false} />)
    const closing = document.body.querySelector(".lq-popup-content") as HTMLElement
    expect(closing).toBeInTheDocument()
    expect(closing).toHaveAttribute("data-state", "closed")

    // The panel's own animationend unmounts it.
    fireEvent.animationEnd(closing)
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })

  it("unmounts at once on close when no exit animation actually runs (exit-hold safety valve)", () => {
    // A custom stateVocab (Tooltip's shown/hidden) matches no bloom-out
    // keyframes, so animationend never fires — the valve checks the Web
    // Animations API after the closing commit and unmounts on zero running
    // animations. jsdom has no getAnimations; stub an empty registry.
    stubMotion(false)
    const proto = window.HTMLElement.prototype as HTMLElement & { getAnimations?: () => Animation[] }
    const previousGetAnimations = proto.getAnimations
    proto.getAnimations = () => []
    try {
      const { rerender } = render(<Basic open />)
      expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
      rerender(<Basic open={false} />)
      expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
    } finally {
      if (previousGetAnimations === undefined) Reflect.deleteProperty(proto, "getAnimations")
      else proto.getAnimations = previousGetAnimations
    }
  })

  it("unmounts at once on close under reduced motion (no exit animation)", () => {
    stubMotion(true)
    const { rerender } = render(<Basic open />)
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
    rerender(<Basic open={false} />)
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Controlled / uncontrolled
// ---------------------------------------------------------------------------
describe("Popup — controlled/uncontrolled", () => {
  it("defaultOpen seeds the uncontrolled open state", () => {
    render(<Basic defaultOpen />)
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("controlled open prop drives visibility; click only notifies", () => {
    const onOpenChange = vi.fn()
    render(<Basic open={false} onOpenChange={onOpenChange} />)
    openTrigger()
    expect(onOpenChange).toHaveBeenCalledWith(true)
    // open is still false → stays closed (parent owns it).
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })

  it("uncontrolled fires onOpenChange on open and close", () => {
    const onOpenChange = vi.fn()
    render(<Basic onOpenChange={onOpenChange} />)
    openTrigger()
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    openTrigger()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 4. Dismissal
// ---------------------------------------------------------------------------
describe("Popup — dismissal", () => {
  // Mutation-Probe: remove either composition guard; Escape is cancelled and the panel closes.
  for (const fallback of [false, true]) {
    it(`leaves composing Escape ${fallback ? "keyCode=229" : "isComposing"} to the input`, () => {
      const onOpenChange = vi.fn()
      render(
        <Popup defaultOpen onOpenChange={onOpenChange}>
          <Popup.Trigger>Open editor</Popup.Trigger>
          <Popup.Content role="dialog" aria-label="Editor">
            <input aria-label="Draft" defaultValue="候補 draft" />
          </Popup.Content>
        </Popup>,
      )
      const input = screen.getByRole("textbox", { name: "Draft" })
      act(() => input.focus())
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
      expect(screen.getByRole("dialog", { name: "Editor" })).toBeInTheDocument()
      expect(screen.getByRole("textbox", { name: "Draft" })).toBe(input)
      expect(input).toHaveFocus()
      expect(input).toHaveValue("候補 draft")

      fireEvent.compositionEnd(input)
      fireEvent.keyDown(input, { key: "Escape" })
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      expect(screen.getByRole("button", { name: "Open editor" })).toHaveFocus()
    })
  }

  it("Escape closes and restores focus to the trigger", () => {
    render(<Basic />)
    openTrigger()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
    expect(document.activeElement).toBe(document.body.querySelector(".lq-popup-trigger"))
  })

  it("an outside pointer-down closes", () => {
    render(<Basic />)
    openTrigger()
    fireEvent.pointerDown(document.body)
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })

  it("a pointer-down on the trigger does not close via the outside handler", () => {
    const onOpenChange = vi.fn()
    render(<Basic onOpenChange={onOpenChange} />)
    openTrigger()
    onOpenChange.mockClear()
    fireEvent.pointerDown(document.body.querySelector(".lq-popup-trigger") as Element)
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("a pointer-down inside the panel does not close", () => {
    render(<Basic />)
    openTrigger()
    fireEvent.pointerDown(document.body.querySelector(".lq-popup-content") as Element)
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("a non-Escape key is ignored", () => {
    render(<Basic />)
    openTrigger()
    fireEvent.keyDown(document, { key: "a" })
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("repositions on scroll and resize without error", () => {
    render(<Basic />)
    openTrigger()
    expect(() => {
      fireEvent.scroll(document)
      fireEvent(window, new Event("resize"))
    }).not.toThrow()
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Theme re-stamp across the portal
// ---------------------------------------------------------------------------
describe("Popup — theme re-stamp", () => {
  it("stamps the enclosing <Theme> scheme on the portalled panel", () => {
    render(
      <Theme type="dark">
        <Basic defaultOpen />
      </Theme>,
    )
    expect((document.body.querySelector(".lq-popup-content") as HTMLElement).style.colorScheme).toBe("dark")
  })

  it("maps a system Theme to 'light dark'", () => {
    render(
      <Theme type="system">
        <Basic defaultOpen />
      </Theme>,
    )
    expect((document.body.querySelector(".lq-popup-content") as HTMLElement).style.colorScheme).toBe("light dark")
  })

  it("stamps no color-scheme when there is no enclosing <Theme>", () => {
    render(<Basic defaultOpen />)
    expect((document.body.querySelector(".lq-popup-content") as HTMLElement).style.colorScheme).toBe("")
  })
})

// ---------------------------------------------------------------------------
// 6. Production-grade positioning (audit §6.3, decided §16.9)
// ---------------------------------------------------------------------------
// Contract pinned by these tests — the engine choice (proven floating library
// vs in-house placement matrix) stays free as long as it satisfies them:
//
//   - `data-placement` on the panel carries the RESOLVED physical side after
//     collision handling (flip) and logical-placement resolution (RTL).
//   - The geometry layer stamps the resolved panel position on the panel as
//     `--lq-popup-x` / `--lq-popup-y` (px, viewport coordinates of the panel's
//     top-left corner), shifted along the alignment axis so the panel stays
//     inside the viewport with the default collision padding of 8px.
//   - It stamps `--lq-popup-available-width` / `--lq-popup-available-height`
//     (px) — the space available to the panel on its resolved side — so the
//     content can max-size itself (long menus scroll instead of overflowing).
//   - `placement` additionally accepts the logical sides `"start"` / `"end"`,
//     resolved against the document direction (LTR: start→left, end→right;
//     RTL mirrored).
//
// Floating engines resolve positions asynchronously (promise-based), so every
// geometry assertion polls via `waitFor`.
describe("Popup — production positioning (§6.3/§16.9)", () => {
  const VIEWPORT = { width: 1024, height: 768 } as const
  const COLLISION_PADDING = 8

  const domRect = (left: number, top: number, width: number, height: number): DOMRect =>
    ({
      x: left,
      y: top,
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      toJSON: () => ({}),
    }) as DOMRect

  let rectSpy: ReturnType<typeof vi.spyOn> | undefined

  /** Route rect measurement by element: trigger rect, panel rect, else viewport. */
  const stubRects = (trigger: DOMRect, panel: DOMRect): void => {
    rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains("lq-popup-trigger") || this.closest(".lq-popup-trigger") !== null) return trigger
      if (this.classList.contains("lq-popup-content") || this.closest(".lq-popup-content") !== null) return panel
      return domRect(0, 0, VIEWPORT.width, VIEWPORT.height)
    })
  }

  // jsdom reports zero client sizes and no ResizeObserver; pin a deterministic
  // viewport so any engine (library or in-house) measures the same geometry.
  const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")
  const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight")

  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: VIEWPORT.width })
    Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: VIEWPORT.height })
    Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, value: VIEWPORT.width })
    Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: VIEWPORT.height })
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.getBoundingClientRect().width
      },
    })
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.getBoundingClientRect().height
      },
    })
    if (typeof globalThis.ResizeObserver === "undefined") {
      vi.stubGlobal(
        "ResizeObserver",
        class {
          observe(): void {}
          unobserve(): void {}
          disconnect(): void {}
        },
      )
    }
  })

  afterEach(() => {
    rectSpy?.mockRestore()
    rectSpy = undefined
    Reflect.deleteProperty(document.documentElement, "clientWidth")
    Reflect.deleteProperty(document.documentElement, "clientHeight")
    if (originalOffsetWidth) Object.defineProperty(HTMLElement.prototype, "offsetWidth", originalOffsetWidth)
    if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, "offsetHeight", originalOffsetHeight)
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute("dir")
  })

  const panelEl = (): HTMLElement => document.body.querySelector(".lq-popup-content") as HTMLElement

  it("hydrates a default-open portal with geometry, theme, focus entry, and focus-out dismissal", async () => {
    stubRects(domRect(400, 100, 120, 40), domRect(0, 0, 200, 300))
    const onOpenChange = vi.fn()
    const element = (
      <Theme type="dark">
        <Popup defaultOpen onOpenChange={onOpenChange}>
          <Popup.Trigger>Hydrated actions</Popup.Trigger>
          <Popup.Content role="dialog" aria-label="Hydrated popup" focusOnOpen closeOnFocusOut>
            <button type="button">Hydrated action</button>
          </Popup.Content>
        </Popup>
        <input aria-label="Hydrated outside" />
      </Theme>
    )
    const container = document.createElement("div")
    container.innerHTML = renderToString(element)
    document.body.append(container)
    expect(container.querySelector(".lq-popup-content")).toBeNull()
    let root: ReturnType<typeof hydrateRoot> | undefined
    try {
      await act(async () => {
        root = hydrateRoot(container, element)
      })
      await waitFor(() => {
        const panel = panelEl()
        expect(Number.parseFloat(panel.style.getPropertyValue("--lq-popup-available-width"))).toBeGreaterThan(0)
        expect(Number.parseFloat(panel.style.getPropertyValue("--lq-popup-available-height"))).toBeGreaterThan(0)
        expect(panel.style.getPropertyValue("color-scheme")).toBe("dark")
        expect(document.activeElement?.textContent).toBe("Hydrated action")
      })
      const outside = document.querySelector<HTMLInputElement>(
        'input[aria-label="Hydrated outside"]',
      ) as HTMLInputElement
      await act(async () => {
        outside.focus()
      })
      expect(document.activeElement).toBe(outside)
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(document.body.querySelector(".lq-popup-content")).toBeNull()
    } finally {
      await act(async () => {
        root?.unmount()
      })
      container.remove()
    }
  })

  it("flips bottom→top when there is no room below the trigger", async () => {
    // Trigger sits 28px above the bottom edge; a 300px-tall panel cannot fit
    // below but fits comfortably above → the resolved side must flip to top.
    stubRects(domRect(400, 700, 120, 40), domRect(0, 0, 200, 300))
    render(<Basic placement="bottom" />)
    openTrigger()
    await waitFor(() => {
      expect(panelEl()).toHaveAttribute("data-placement", "top")
    })
  })

  it("keeps the requested side when the panel fits (no gratuitous flip)", async () => {
    stubRects(domRect(400, 100, 120, 40), domRect(0, 0, 200, 300))
    render(<Basic placement="bottom" />)
    openTrigger()
    await waitFor(() => {
      expect(panelEl()).toHaveAttribute("data-placement", "bottom")
    })
  })

  it("shifts along the alignment axis to stay inside the viewport padding", async () => {
    // Trigger hugs the left edge (centre x = 20); a 300px-wide centre-aligned
    // panel would start at x = -130. The engine must shift it right so the
    // panel sits fully inside the viewport with the 8px collision padding —
    // and shifting, not flipping, keeps the resolved side "bottom".
    stubRects(domRect(0, 300, 40, 30), domRect(0, 0, 300, 150))
    render(<Basic placement="bottom" />)
    openTrigger()
    await waitFor(() => {
      const panel = panelEl()
      const x = Number.parseFloat(panel.style.getPropertyValue("--lq-popup-x"))
      const y = Number.parseFloat(panel.style.getPropertyValue("--lq-popup-y"))
      expect(Number.isNaN(x)).toBe(false)
      expect(Number.isNaN(y)).toBe(false)
      expect(x).toBeGreaterThanOrEqual(COLLISION_PADDING)
      expect(x + 300).toBeLessThanOrEqual(VIEWPORT.width - COLLISION_PADDING)
      expect(y).toBeGreaterThanOrEqual(330) // still below the trigger
      expect(panel).toHaveAttribute("data-placement", "bottom")
    })
  })

  it("re-resolves the stamped position when the anchor moves (scroll/resize reflow)", async () => {
    // First pass: trigger at y=100 → panel top = 100 + 40 + 8px gap = 148.
    stubRects(domRect(400, 100, 120, 40), domRect(0, 0, 200, 150))
    render(<Basic placement="bottom" />)
    openTrigger()
    await waitFor(() => {
      expect(Number.parseFloat(panelEl().style.getPropertyValue("--lq-popup-y"))).toBe(148)
    })
    // The anchor moves (as a scroll would move it) and the scroll fires: the
    // observer must re-resolve, not merely not-throw — the stamped position
    // follows the anchor to 300 + 40 + 8 = 348.
    rectSpy?.mockRestore()
    stubRects(domRect(400, 300, 120, 40), domRect(0, 0, 200, 150))
    fireEvent.scroll(window)
    await waitFor(() => {
      expect(Number.parseFloat(panelEl().style.getPropertyValue("--lq-popup-y"))).toBe(348)
    })
  })

  describe("cross-axis alignment (corner seating)", () => {
    const trigger = domRect(400, 100, 120, 40)
    const panel = domRect(0, 0, 200, 150)

    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Aligned = (props: { align: "start" | "end" }): ReactElement => (
      <Popup placement="bottom" align={props.align}>
        <Popup.Trigger>Show actions</Popup.Trigger>
        <Popup.Content role="menu" aria-label="Actions">
          <button type="button">Take Photo</button>
        </Popup.Content>
      </Popup>
    )

    it("align='start' seats the panel's left edge on the trigger's left edge", async () => {
      stubRects(trigger, panel)
      render(<Aligned align="start" />)
      openTrigger()
      await waitFor(() => {
        expect(panelEl()).toHaveAttribute("data-align", "start")
        expect(Number.parseFloat(panelEl().style.getPropertyValue("--lq-popup-x"))).toBe(400)
      })
    })

    it("align='end' seats the panel's right edge on the trigger's right edge", async () => {
      stubRects(trigger, panel)
      render(<Aligned align="end" />)
      openTrigger()
      await waitFor(() => {
        expect(panelEl()).toHaveAttribute("data-align", "end")
        // trigger right edge 520 − panel width 200 = 320.
        expect(Number.parseFloat(panelEl().style.getPropertyValue("--lq-popup-x"))).toBe(320)
      })
    })

    it("defaults to centre alignment (data-align='center', panel centred on the trigger)", async () => {
      stubRects(trigger, panel)
      render(<Basic placement="bottom" />)
      openTrigger()
      await waitFor(() => {
        expect(panelEl()).toHaveAttribute("data-align", "center")
        // trigger centre 460 − half the panel width 100 = 360.
        expect(Number.parseFloat(panelEl().style.getPropertyValue("--lq-popup-x"))).toBe(360)
      })
    })
  })

  it("stamps --lq-popup-available-width/height for the resolved side", async () => {
    // Trigger bottom edge at y = 140 → at most 628px of space below (before
    // padding). The stamped available size lets content max-height itself.
    stubRects(domRect(400, 100, 120, 40), domRect(0, 0, 200, 150))
    render(<Basic placement="bottom" />)
    openTrigger()
    await waitFor(() => {
      const panel = panelEl()
      const availableWidth = Number.parseFloat(panel.style.getPropertyValue("--lq-popup-available-width"))
      const availableHeight = Number.parseFloat(panel.style.getPropertyValue("--lq-popup-available-height"))
      expect(Number.isNaN(availableWidth)).toBe(false)
      expect(Number.isNaN(availableHeight)).toBe(false)
      expect(availableHeight).toBeGreaterThan(0)
      expect(availableHeight).toBeLessThanOrEqual(VIEWPORT.height - 140)
      expect(availableWidth).toBeGreaterThan(0)
      expect(availableWidth).toBeLessThanOrEqual(VIEWPORT.width)
    })
  })

  it("drops the prior resolved side on reopen so a fresh pass starts from the request (popup.tsx:359)", async () => {
    stubRects(domRect(400, 100, 120, 40), domRect(0, 0, 200, 150))
    const { rerender } = render(<Basic open placement="bottom" />)
    // Wait for the first pass to resolve and stamp geometry — that also records
    // the resolved side in state, the precondition for the reopen reset branch.
    await waitFor(() => {
      expect(panelEl().style.getPropertyValue("--lq-popup-x")).not.toBe("")
    })
    rerender(<Basic open={false} placement="bottom" />)
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
    // Reopen: the open edge carries a non-null resolved side from the prior pass,
    // so the render-phase reset clears it before the new geometry pass.
    rerender(<Basic open placement="bottom" />)
    await waitFor(() => {
      expect(panelEl()).toHaveAttribute("data-placement", "bottom")
    })
  })

  describe("logical placement (RTL)", () => {
    // A roomy centred trigger so collision handling never interferes with the
    // logical→physical resolution under test.
    const centredTrigger = domRect(500, 300, 100, 40)
    const smallPanel = domRect(0, 0, 200, 150)

    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Logical = (props: { placement: "start" | "end" }): ReactElement => (
      <Popup placement={props.placement}>
        <Popup.Trigger>Show actions</Popup.Trigger>
        <Popup.Content role="menu" aria-label="Actions">
          <button type="button">Take Photo</button>
        </Popup.Content>
      </Popup>
    )

    it("'end' resolves to the right side in LTR", async () => {
      stubRects(centredTrigger, smallPanel)
      render(<Logical placement="end" />)
      openTrigger()
      await waitFor(() => {
        expect(panelEl()).toHaveAttribute("data-placement", "right")
      })
    })

    it("'end' resolves to the left side under dir='rtl'", async () => {
      document.documentElement.setAttribute("dir", "rtl")
      stubRects(centredTrigger, smallPanel)
      render(<Logical placement="end" />)
      openTrigger()
      await waitFor(() => {
        expect(panelEl()).toHaveAttribute("data-placement", "left")
      })
    })

    it("'start' resolves to the right side under dir='rtl'", async () => {
      document.documentElement.setAttribute("dir", "rtl")
      stubRects(centredTrigger, smallPanel)
      render(<Logical placement="start" />)
      openTrigger()
      await waitFor(() => {
        expect(panelEl()).toHaveAttribute("data-placement", "right")
      })
    })
  })
})

// ---------------------------------------------------------------------------
// 7. Popup.Content ref (P0.B6) + PopupTrigger onClick passthrough (§6.3)
// ---------------------------------------------------------------------------
describe("Popup.Content — ref forwarding (P0.B6)", () => {
  it("threads a consumer ref through to the panel DOM node", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Popup defaultOpen>
        <Popup.Trigger>Show</Popup.Trigger>
        <Popup.Content ref={ref} role="menu" aria-label="Actions">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    expect(ref.current).not.toBeNull()
    expect(ref.current).toHaveClass("lq-popup-content")
  })

  it("the ref is null while closed and populated after open", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Popup>
        <Popup.Trigger>Show</Popup.Trigger>
        <Popup.Content ref={ref} role="menu" aria-label="Actions">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    expect(ref.current).toBeNull()
    openTrigger()
    expect(ref.current).not.toBeNull()
    expect(ref.current).toBe(document.body.querySelector(".lq-popup-content"))
  })
})

describe("Popup.Trigger — onClick passthrough (§6.3)", () => {
  it("fires a consumer onClick on the non-asChild path, alongside the toggle", () => {
    const onClick = vi.fn()
    render(
      <Popup>
        <Popup.Trigger onClick={onClick}>Show</Popup.Trigger>
        <Popup.Content role="menu" aria-label="Actions">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    openTrigger()
    expect(onClick).toHaveBeenCalledTimes(1)
    // Passthrough augments the built-in toggle — it must not replace it.
    expect(document.body.querySelector(".lq-popup-content")).toBeInTheDocument()
  })

  it("does not fire the consumer onClick when disabled", () => {
    const onClick = vi.fn()
    render(
      <Popup>
        <Popup.Trigger disabled onClick={onClick}>
          Show
        </Popup.Trigger>
        <Popup.Content role="menu" aria-label="Actions">
          <button type="button">x</button>
        </Popup.Content>
      </Popup>,
    )
    openTrigger()
    expect(onClick).not.toHaveBeenCalled()
    expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
  })
})

describe("Popup — native Tab departure", () => {
  // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
  const FocusFixture = ({
    onOpenChange,
    cancelTab = false,
    role = "dialog",
  }: {
    onOpenChange?: (open: boolean) => void
    cancelTab?: boolean
    role?: "dialog" | "menu"
  }): ReactElement => (
    <Popup open onOpenChange={onOpenChange}>
      <Popup.Trigger>Open focus panel</Popup.Trigger>
      <Popup.Content role={role} aria-label="Focus panel" closeOnFocusOut>
        <button
          type="button"
          onKeyDown={(event) => {
            if (cancelTab && event.key === "Tab") event.preventDefault()
          }}
        >
          First
        </button>
        <button type="button">Second</button>
      </Popup.Content>
    </Popup>
  )

  it("dismisses a menu on uncanceled Tab even when the engine retains activeElement", () => {
    vi.useFakeTimers()
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(true)
    try {
      const changed = vi.fn()
      render(<FocusFixture role="menu" onOpenChange={changed} />)
      const first = screen.getByRole("button", { name: "First" })
      act(() => first.focus())
      fireEvent.keyDown(first, { key: "Tab", shiftKey: true })
      act(() => vi.advanceTimersByTime(1))
      expect(first).toHaveFocus()
      expect(changed).toHaveBeenCalledExactlyOnceWith(false)
    } finally {
      hasFocus.mockRestore()
      vi.useRealTimers()
    }
  })

  it("requests one close at the browser boundary even when a controlled parent rejects it", () => {
    vi.useFakeTimers()
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false)
    try {
      const changed = vi.fn()
      render(<FocusFixture onOpenChange={changed} />)
      const first = screen.getByRole("button", { name: "First" })
      act(() => first.focus())
      fireEvent.keyDown(first, { key: "Tab" })
      fireEvent.focusOut(first, { relatedTarget: null })
      act(() => vi.advanceTimersByTime(1))
      expect(changed).toHaveBeenCalledExactlyOnceWith(false)
      expect(screen.getByRole("dialog")).toBeInTheDocument()
    } finally {
      hasFocus.mockRestore()
      vi.useRealTimers()
    }
  })

  it("does not duplicate the ordinary focusout close request", () => {
    vi.useFakeTimers()
    try {
      const changed = vi.fn()
      render(<FocusFixture onOpenChange={changed} />)
      const first = screen.getByRole("button", { name: "First" })
      act(() => first.focus())
      fireEvent.keyDown(first, { key: "Tab" })
      fireEvent.focusOut(first, { relatedTarget: document.body })
      act(() => vi.advanceTimersByTime(1))
      expect(changed).toHaveBeenCalledExactlyOnceWith(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it("keeps internal Tab moves and canceled Tab events open", () => {
    vi.useFakeTimers()
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(true)
    try {
      const changed = vi.fn()
      const { rerender } = render(<FocusFixture onOpenChange={changed} />)
      const first = screen.getByRole("button", { name: "First" })
      const second = screen.getByRole("button", { name: "Second" })
      act(() => first.focus())
      fireEvent.keyDown(first, { key: "Tab" })
      act(() => second.focus())
      act(() => vi.advanceTimersByTime(1))
      expect(changed).not.toHaveBeenCalled()
      rerender(<FocusFixture onOpenChange={changed} cancelTab />)
      act(() => first.focus())
      hasFocus.mockReturnValue(false)
      fireEvent.keyDown(first, { key: "Tab" })
      act(() => vi.advanceTimersByTime(1))
      expect(changed).not.toHaveBeenCalled()
    } finally {
      hasFocus.mockRestore()
      vi.useRealTimers()
    }
  })

  it("preserves incidental null-target blur and cancels pending checks on active unmount", () => {
    vi.useFakeTimers()
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false)
    try {
      const changed = vi.fn()
      const { unmount } = render(<FocusFixture onOpenChange={changed} />)
      const first = screen.getByRole("button", { name: "First" })
      act(() => first.focus())
      fireEvent.focusOut(first, { relatedTarget: null })
      act(() => vi.advanceTimersByTime(1))
      expect(changed).not.toHaveBeenCalled()
      fireEvent.keyDown(first, { key: "Tab" })
      unmount()
      act(() => vi.advanceTimersByTime(1))
      expect(changed).not.toHaveBeenCalled()
    } finally {
      hasFocus.mockRestore()
      vi.useRealTimers()
    }
  })
})

it("preserves focus moved by the owner while accepting a Tab dismissal", async () => {
  const outside = createRef<HTMLButtonElement>()
  render(
    <>
      <button type="button" ref={outside}>
        Owner destination
      </button>
      <Popup defaultOpen onOpenChange={() => outside.current?.focus()}>
        <Popup.Trigger>Open</Popup.Trigger>
        <Popup.Content role="menu" aria-label="Owner menu" manageMenuFocus>
          <button type="button">Command</button>
        </Popup.Content>
      </Popup>
    </>,
  )
  const command = screen.getByRole("button", { name: "Command" })
  act(() => command.focus())
  expect(command).toHaveFocus()
  fireEvent.keyDown(command, { key: "Tab" })
  expect(outside.current).toHaveFocus()
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
})
