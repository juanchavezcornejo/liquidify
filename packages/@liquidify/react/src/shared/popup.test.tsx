/**
 * Unit suite for the Popup primitive (LQ-726).
 *
 * Popup is the shared anchored-popover substrate ActionSheet (and future
 * anchored surfaces) build on — a compound `Popup` / `Popup.Trigger` /
 * `Popup.Content` that portals a floating glass panel anchored to its trigger,
 * with an open/defaultOpen/onOpenChange controlled triad, Escape +
 * outside-pointerdown dismissal (focus returns to the trigger on Escape),
 * reflow on scroll/resize, a `color-scheme` re-stamp across the portal, and an
 * optional caret pointing at the anchor. Distinct from the future `Popover`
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
import { cleanup, fireEvent, render } from "@testing-library/react"
import type { ReactElement } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Popup } from "./popup"

afterEach(() => {
  cleanup()
})

const Basic = (props: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (o: boolean) => void
  placement?: "top" | "bottom" | "left" | "right"
  caret?: boolean
}): ReactElement => (
  <Popup
    open={props.open}
    defaultOpen={props.defaultOpen}
    onOpenChange={props.onOpenChange}
    placement={props.placement}
  >
    <Popup.Trigger>Show actions</Popup.Trigger>
    <Popup.Content role="menu" caret={props.caret} aria-label="Actions">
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

  it("renders a caret only when requested", () => {
    const { rerender } = render(<Basic caret={false} />)
    openTrigger()
    expect(document.body.querySelector(".lq-popup-caret")).not.toBeInTheDocument()
    rerender(<Basic caret />)
    expect(document.body.querySelector(".lq-popup-caret")).toBeInTheDocument()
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
