/**
 * Unit suite for the DisclosureGroup component (LQ-721).
 *
 * DisclosureGroup is the WAI-ARIA Disclosure (show/hide) control — a header
 * `<button>` (label + rotating chevron) toggling a content region that is
 * UNMOUNTED (not merely hidden) while collapsed. Its boolean state follows
 * the presentation triad (`expanded`/`defaultExpanded`/`onExpandedChange`,
 * ADR-0015), the same posture as `Sheet`/`Alert`, NOT the value-bearing
 * `checked`/`onChange` shape — `controlled_props.py` is a deliberate no-op
 * here (spec Acceptance criterion #8).
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip the `variant` default in
 * disclosure-group.tsx from `"plain"` to `"translucent"` — the "defaults
 * variant to plain, no lq-glass class" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, cleanup)
 *   - `@testing-library/user-event` for Space/Enter keyboard activation
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { act, createRef, type ReactElement, StrictMode, useState } from "react"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { DisclosureGroup } from "./disclosure-group"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Anatomy & accessibility (spec ## Anatomy, ## Accessibility, Acceptance #5)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — anatomy & accessibility", () => {
  it("renders the header as a native <button type='button'>", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    const button = screen.getByRole("button", { name: "Advanced options" })
    expect(button.tagName).toBe("BUTTON")
    expect(button).toHaveAttribute("type", "button")
  })

  it("aria-expanded reflects the resolved collapsed state (false by default)", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    expect(screen.getByRole("button", { name: "Advanced options" })).toHaveAttribute("aria-expanded", "false")
  })

  it("aria-expanded reflects the resolved expanded state", () => {
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    expect(screen.getByRole("button", { name: "Advanced options" })).toHaveAttribute("aria-expanded", "true")
  })

  it("aria-controls references the content region's id", () => {
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    const button = screen.getByRole("button", { name: "Advanced options" })
    const controls = button.getAttribute("aria-controls")
    expect(controls).toBeTruthy()
    const content = document.getElementById(controls as string)
    expect(content).toBeInTheDocument()
    expect(content).toHaveClass("lq-disclosure-group-content")
  })

  it("the content region is absent from the DOM while collapsed", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    expect(screen.queryByText("content")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
  })

  it("the content region is present, carrying children, while expanded", () => {
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    expect(screen.getByText("content")).toBeInTheDocument()
  })

  it("has no blocking axe violations when collapsed (unit, HIG-warn policy)", async () => {
    const { container } = render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("has no blocking axe violations when expanded (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Label — string vs. composite ReactNode (spec ## Anatomy, ## Variants)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — label", () => {
  it("renders a string label through Text with the headline/bold/primary defaults", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    const text = screen.getByText("Advanced options")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-weight", "bold")
    expect(text).toHaveAttribute("data-color", "primary")
  })

  it("renders a composite ReactNode label unwrapped (caller owns typography)", () => {
    render(
      <DisclosureGroup
        label={
          <span data-testid="custom-label">
            <strong>Advanced</strong> options
          </span>
        }
      >
        content
      </DisclosureGroup>,
    )
    expect(screen.getByTestId("custom-label")).toBeInTheDocument()
    expect(screen.getByTestId("custom-label").querySelector(".lq-text")).not.toBeInTheDocument()
  })

  it("passes a custom <Text> label through unwrapped, owning its own typography (no double-wrap)", () => {
    render(<DisclosureGroup label={<Text color="secondary">Advanced options</Text>}>content</DisclosureGroup>)
    const text = screen.getByText("Advanced options")
    expect(text).toHaveAttribute("data-color", "secondary")
    // The custom Text is NOT re-wrapped by TextLabel — exactly one .lq-text.
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })

  // -------------------------------------------------------------------------
  // labelProps seam (charter §2 — fixes DatePicker §7 spec phantom)
  // -------------------------------------------------------------------------
  it("labelProps overrides the header TextLabel's default headline/bold/primary axes", () => {
    render(
      <DisclosureGroup label="Advanced options" labelProps={{ weight: "regular", color: "secondary" }}>
        content
      </DisclosureGroup>,
    )
    const text = screen.getByText("Advanced options")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-weight", "regular")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("a whole <Text> node label ignores labelProps (passes through unwrapped, owns typography)", () => {
    render(
      <DisclosureGroup
        label={<Text color="secondary">Advanced options</Text>}
        labelProps={{ color: "primary", weight: "bold" }}
      >
        content
      </DisclosureGroup>,
    )
    const text = screen.getByText("Advanced options")
    // labelProps is never applied to a caller-supplied node — it keeps its own axes.
    expect(text).toHaveAttribute("data-color", "secondary")
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// 3. Controlled / uncontrolled (spec ## Interaction, Acceptance #6)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — controlled / uncontrolled", () => {
  it("uncontrolled: defaultExpanded seeds internal state", () => {
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    expect(screen.getByText("content")).toBeInTheDocument()
  })

  it("uncontrolled: defaults to collapsed when defaultExpanded is omitted", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    expect(screen.queryByText("content")).not.toBeInTheDocument()
  })

  it("uncontrolled: clicking the header toggles the internal state and fires onExpandedChange", () => {
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup label="Advanced options" onExpandedChange={onExpandedChange}>
        content
      </DisclosureGroup>,
    )
    const button = screen.getByRole("button", { name: "Advanced options" })
    fireEvent.click(button)
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    expect(button).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("content")).toBeInTheDocument()

    fireEvent.click(button)
    expect(onExpandedChange).toHaveBeenCalledWith(false)
    expect(button).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("content")).not.toBeInTheDocument()
  })

  it("uncontrolled: toggles even with no onExpandedChange supplied", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    expect(screen.getByText("content")).toBeInTheDocument()
  })

  it("controlled: expanded prop drives the rendered state; a click does not mutate it internally", () => {
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup label="Advanced options" expanded={false} onExpandedChange={onExpandedChange}>
        content
      </DisclosureGroup>,
    )
    const button = screen.getByRole("button", { name: "Advanced options" })
    expect(button).toHaveAttribute("aria-expanded", "false")

    fireEvent.click(button)
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    // The parent did not re-render with the new value — resolved state stays
    // collapsed (no internal state mutation in controlled mode).
    expect(button).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("content")).not.toBeInTheDocument()
  })

  it("controlled: a round-trip through the parent's own state updates the rendered result", () => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    const Harness = () => {
      const [open, setOpen] = useState(false)
      return (
        <DisclosureGroup label="Advanced options" expanded={open} onExpandedChange={setOpen}>
          content
        </DisclosureGroup>
      )
    }
    render(<Harness />)
    const button = screen.getByRole("button", { name: "Advanced options" })
    expect(button).toHaveAttribute("aria-expanded", "false")
    fireEvent.click(button)
    expect(button).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("content")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Keyboard activation (spec ## Interaction, ## Accessibility)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — keyboard", () => {
  it("Space toggles expansion", async () => {
    const user = userEvent.setup()
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup label="Advanced options" onExpandedChange={onExpandedChange}>
        content
      </DisclosureGroup>,
    )
    screen.getByRole("button", { name: "Advanced options" }).focus()
    await user.keyboard(" ")
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    expect(screen.getByText("content")).toBeInTheDocument()
  })

  it("Enter toggles expansion", async () => {
    const user = userEvent.setup()
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup label="Advanced options" onExpandedChange={onExpandedChange}>
        content
      </DisclosureGroup>,
    )
    screen.getByRole("button", { name: "Advanced options" }).focus()
    await user.keyboard("{Enter}")
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    expect(screen.getByText("content")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Chevron rotation (spec ## Anatomy, ## Tokens)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — chevron", () => {
  it("the root carries data-expanded=false at rest (chevron rest orientation)", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    expect(document.querySelector(".lq-disclosure-group")).toHaveAttribute("data-expanded", "false")
    expect(document.querySelector(".lq-disclosure-group-chevron")).toBeInTheDocument()
  })

  it("the root carries data-expanded=true once expanded (chevron rotated)", () => {
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    expect(document.querySelector(".lq-disclosure-group")).toHaveAttribute("data-expanded", "true")
  })

  it("defaults to a chevron-right glyph with an accent tint inside the rotating wrapper", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    const wrapper = document.querySelector(".lq-disclosure-group-chevron")
    expect(wrapper).toBeInTheDocument()
    const icon = wrapper?.querySelector(".lq-icon")
    expect(icon).toHaveAttribute("data-icon", "chevron-right")
    expect(icon).toHaveAttribute("data-tint", "accent")
  })

  it("renders a custom icon inside the rotating chevron wrapper, replacing the default", () => {
    render(
      <DisclosureGroup label="Advanced options" icon={<Icon name="chevron-up-down" tint="green" />}>
        content
      </DisclosureGroup>,
    )
    const wrapper = document.querySelector(".lq-disclosure-group-chevron")
    expect(wrapper?.querySelector('[data-icon="chevron-up-down"]')).toBeInTheDocument()
    expect(wrapper?.querySelector('[data-icon="chevron-right"]')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5b. Roll transition — reveal grid + exit lifecycle (spec ## Motion)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — roll transition", () => {
  it("wraps expanded children in the rolling grid region (content + clipping inner)", () => {
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    const region = document.querySelector(".lq-disclosure-group-content")
    expect(region).toBeInTheDocument()
    const inner = region?.querySelector(".lq-disclosure-group-content-inner")
    expect(inner).toBeInTheDocument()
    expect(inner).toHaveTextContent("content")
  })

  it("does not arm the roll on the initial render — only a real toggle stamps data-animate", () => {
    // Even an initially-expanded group must NOT roll on load: the latch is
    // absent until the user actually toggles.
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded>
        content
      </DisclosureGroup>,
    )
    const root = document.querySelector(".lq-disclosure-group")
    expect(root).not.toHaveAttribute("data-animate")

    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    expect(root).toHaveAttribute("data-animate", "true")
  })

  // The roll is a pure-CSS keyframe (§12 exemption note, cf. button.test.tsx):
  // jsdom has no Web Animations API to schedule or query, so `fireEvent.
  // animationEnd(...)` below dispatches a real AnimationEvent at the content
  // region — the same DOM signal a completed CSS Animation fires in a real
  // browser — and asserts the unmount contract that signal drives.
  //
  // Where matchMedia exists AND reduced-motion is off, collapse is deferred:
  // the region stays mounted (root data-expanded=false plays the roll-out) and
  // unmounts only on the content's animationend — synced with the chevron
  // rotating back on the same duration.
  describe("with an available exit animation", () => {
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

    afterEach(() => {
      // Restore jsdom's default (no matchMedia) so the other suites keep taking
      // the synchronous-unmount path.
      window.matchMedia = undefined as unknown as typeof window.matchMedia
    })

    it("keeps content mounted through the roll-out, then unmounts on animationend", () => {
      stubMatchMedia(false)
      // Collapse via the header (a real toggle arms the roll latch); an external
      // prop flip would not animate and would unmount at once.
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      expect(screen.getByText("content")).toBeInTheDocument()

      fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
      // Still mounted for the roll-out, with the root flipped so the roll-out
      // keyframe + chevron rotate-back run together.
      const region = document.querySelector(".lq-disclosure-group-content")
      expect(region).toBeInTheDocument()
      expect(document.querySelector(".lq-disclosure-group")).toHaveAttribute("data-expanded", "false")

      // The roll-out finished → unmount.
      fireEvent.animationEnd(region as Element)
      expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
    })

    it("ignores the roll-IN's animationend while still expanded", () => {
      stubMatchMedia(false)
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      fireEvent.animationEnd(document.querySelector(".lq-disclosure-group-content") as Element)
      expect(document.querySelector(".lq-disclosure-group-content")).toBeInTheDocument()
    })

    it("prefers-reduced-motion collapses immediately (no roll-out to await)", () => {
      stubMatchMedia(true)
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
      expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
    })

    // -----------------------------------------------------------------------
    // Shared Presence primitive lifecycle (audit §6.2, P1 fixList) — the exit
    // is now driven by unmounted→entering→mounted→exiting→unmounted, replacing
    // the old effect-derived `exiting` flag + ref-based animationend listener.
    // -----------------------------------------------------------------------
    it("collapse preserves the SAME content node through the roll-out (no remount)", () => {
      stubMatchMedia(false)
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      const mountedNode = document.querySelector(".lq-disclosure-group-content")
      fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
      const exitingNode = document.querySelector(".lq-disclosure-group-content")
      expect(exitingNode).toBe(mountedNode)
      expect(exitingNode?.isConnected).toBe(true)
    })

    it("never paints a null frame — the region is present synchronously right after the toggle", () => {
      stubMatchMedia(false)
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
      // No animationend awaited yet — the node must already be in the DOM.
      expect(document.querySelector(".lq-disclosure-group-content")).toBeInTheDocument()
    })

    it("interrupted close/reopen before animationend leaves the region mounted and expanded", () => {
      stubMatchMedia(false)
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      const header = screen.getByRole("button", { name: "Advanced options" })
      fireEvent.click(header) // collapse — begins exiting
      fireEvent.click(header) // re-expand before the roll-out ever finishes
      expect(header).toHaveAttribute("aria-expanded", "true")
      expect(screen.getByText("content")).toBeInTheDocument()
      // No orphaned unmount: a stray animationend from the abandoned exit must
      // not remove the now-expanded region.
      fireEvent.animationEnd(document.querySelector(".lq-disclosure-group-content") as Element)
      expect(screen.getByText("content")).toBeInTheDocument()
    })

    it("unmounting mid roll-out does not throw and tears down cleanly", () => {
      stubMatchMedia(false)
      const { unmount } = render(
        <DisclosureGroup label="Advanced options" defaultExpanded>
          content
        </DisclosureGroup>,
      )
      fireEvent.click(screen.getByRole("button", { name: "Advanced options" })) // begin exiting
      expect(() => unmount()).not.toThrow()
    })
  })
})

// ---------------------------------------------------------------------------
// 5c. animated prop (audit §6.10/§7 — load-bearing for DatePicker's month/
//     year wheel disclosure, spec ## Interaction / ## Tokens Motion)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — animated prop", () => {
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

  afterEach(() => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia
  })

  it("animated={false}: expanding mounts content instantly, with no roll latch", () => {
    stubMatchMedia(false)
    render(
      <DisclosureGroup label="Advanced options" animated={false}>
        content
      </DisclosureGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    expect(screen.getByText("content")).toBeInTheDocument()
    expect(document.querySelector(".lq-disclosure-group")).not.toHaveAttribute("data-animate")
  })

  it("animated={false}: collapsing UNMOUNTS content immediately (no deferred exit)", () => {
    stubMatchMedia(false)
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded animated={false}>
        content
      </DisclosureGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    // No animationend to await — the region is gone at once.
    expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
  })

  it("animated={false} renders under SSR/jsdom without matchMedia and without throwing", () => {
    // No stubMatchMedia() call — window.matchMedia is absent, matching SSR/legacy jsdom.
    expect(() =>
      render(
        <DisclosureGroup label="Advanced options" defaultExpanded animated={false}>
          content
        </DisclosureGroup>,
      ),
    ).not.toThrow()
    expect(screen.getByText("content")).toBeInTheDocument()
  })

  it("animated={true} (default) under prefers-reduced-motion: does not animate (reduced motion wins)", () => {
    stubMatchMedia(true)
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded animated>
        content
      </DisclosureGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
  })

  it("animated={false} under prefers-reduced-motion: still instant (no double negation)", () => {
    stubMatchMedia(true)
    render(
      <DisclosureGroup label="Advanced options" defaultExpanded animated={false}>
        content
      </DisclosureGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 6. Variant — plain (default) vs. translucent (spec ## Variants, ## Tokens)
//    Acceptance criteria #7
// ---------------------------------------------------------------------------
describe("DisclosureGroup — variant", () => {
  it("defaults variant to plain, no lq-glass class", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    const root = document.querySelector(".lq-disclosure-group") as HTMLElement
    expect(root).toHaveAttribute("data-variant", "plain")
    expect(root).not.toHaveClass("lq-glass")
    expect(root).not.toHaveAttribute("data-glass-material")
  })

  it("applies lq-glass + data-glass-* attributes only when variant=translucent", () => {
    render(
      <DisclosureGroup label="Advanced options" variant="translucent">
        content
      </DisclosureGroup>,
    )
    const root = document.querySelector(".lq-disclosure-group") as HTMLElement
    expect(root).toHaveAttribute("data-variant", "translucent")
    expect(root).toHaveClass("lq-glass")
    expect(root).toHaveAttribute("data-glass-material")
    expect(root).toHaveAttribute("data-glass-perf")
  })

  it("has no blocking axe violations when translucent (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <DisclosureGroup label="Advanced options" variant="translucent">
        content
      </DisclosureGroup>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 7. Disabled (spec ## States, ## Accessibility)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — disabled", () => {
  it("renders a native disabled attribute", () => {
    render(
      <DisclosureGroup label="Advanced options" disabled>
        content
      </DisclosureGroup>,
    )
    expect(screen.getByRole("button", { name: "Advanced options" })).toBeDisabled()
  })

  it("stamps data-disabled as a styling hook", () => {
    render(
      <DisclosureGroup label="Advanced options" disabled>
        content
      </DisclosureGroup>,
    )
    expect(screen.getByRole("button", { name: "Advanced options" })).toHaveAttribute("data-disabled", "true")
  })

  it("leaves an unset disabled without the data-disabled hook", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    expect(screen.getByRole("button", { name: "Advanced options" })).not.toHaveAttribute("data-disabled")
  })

  it("a disabled header neither toggles nor fires onExpandedChange on click", () => {
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup label="Advanced options" disabled onExpandedChange={onExpandedChange}>
        content
      </DisclosureGroup>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Advanced options" }))
    expect(onExpandedChange).not.toHaveBeenCalled()
    expect(screen.queryByText("content")).not.toBeInTheDocument()
  })

  it("a disabled header does not toggle on keyboard activation", async () => {
    const user = userEvent.setup()
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup label="Advanced options" disabled onExpandedChange={onExpandedChange}>
        content
      </DisclosureGroup>,
    )
    // A disabled button is removed from the tab order — focus() is a no-op,
    // so Space/Enter never reaches it. Assert no state change either way.
    screen.getByRole("button", { name: "Advanced options" }).focus()
    await user.keyboard(" ")
    expect(onExpandedChange).not.toHaveBeenCalled()
    expect(screen.queryByText("content")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 8. Nesting (spec ## Interaction — Nesting)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — nesting", () => {
  it("a nested DisclosureGroup renders its own independent root and toggles independently", () => {
    render(
      <DisclosureGroup label="Network" defaultExpanded>
        <DisclosureGroup label="Wi-Fi">wifi content</DisclosureGroup>
      </DisclosureGroup>,
    )
    const roots = document.querySelectorAll(".lq-disclosure-group")
    expect(roots).toHaveLength(2)

    const parent = screen.getByRole("button", { name: "Network" })
    const child = screen.getByRole("button", { name: "Wi-Fi" })
    expect(parent).toHaveAttribute("aria-expanded", "true")
    expect(child).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("wifi content")).not.toBeInTheDocument()

    // Expanding the nested group does not affect the parent.
    fireEvent.click(child)
    expect(child).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("wifi content")).toBeInTheDocument()
    expect(parent).toHaveAttribute("aria-expanded", "true")

    // Collapsing the parent unmounts the nested group at its OWN current
    // state (still expanded) rather than resetting it.
    fireEvent.click(parent)
    expect(parent).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("button", { name: "Wi-Fi" })).not.toBeInTheDocument()
  })

  it("nested sibling groups stay architecturally independent across a parent remount (no single-open coordination)", () => {
    // DisclosureGroup is NOT a managed collection (contrast §8) — there is no
    // roving/accordion coordinator, so a parent unmount/remount cycle never
    // forces a nested sibling open, and toggling one sibling never touches
    // the other.
    render(
      <DisclosureGroup label="Network" defaultExpanded>
        <DisclosureGroup label="Wi-Fi">wifi content</DisclosureGroup>
        <DisclosureGroup label="Cellular">cellular content</DisclosureGroup>
      </DisclosureGroup>,
    )
    const parent = screen.getByRole("button", { name: "Network" })
    fireEvent.click(screen.getByRole("button", { name: "Wi-Fi" }))
    expect(screen.getByRole("button", { name: "Wi-Fi" })).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("button", { name: "Cellular" })).toHaveAttribute("aria-expanded", "false")

    // Collapse then re-expand the parent — both nested groups fully unmount
    // and remount as fresh instances, each independently at its own default.
    fireEvent.click(parent)
    fireEvent.click(parent)
    expect(screen.getByRole("button", { name: "Wi-Fi" })).toHaveAttribute("aria-expanded", "false")
    expect(screen.getByRole("button", { name: "Cellular" })).toHaveAttribute("aria-expanded", "false")
  })
})

// ---------------------------------------------------------------------------
// 8b. No public click-level prop (charter §1 rule 5 / spec ## Interaction)
//
// DisclosureGroup's header <button> is an internal interactive element — the
// public surface exposes NO click-level prop, only the semantic
// `onExpandedChange` callback. A stray `onClick` (rejected at the type level
// below) must be a complete runtime no-op: never invoked, and the toggle +
// onExpandedChange still resolve normally.
// ---------------------------------------------------------------------------
describe("DisclosureGroup — no public onClick (charter §1)", () => {
  it("type-rejects onClick — not part of the public props surface (@ts-expect-error)", () => {
    const onClick = vi.fn()
    const onExpandedChange = vi.fn()
    render(
      <DisclosureGroup
        label="Advanced options"
        // @ts-expect-error — DisclosureGroup exposes no click-level prop (charter §1 rule 5)
        onClick={onClick}
        onExpandedChange={onExpandedChange}
      >
        content
      </DisclosureGroup>,
    )
    const button = screen.getByRole("button", { name: "Advanced options" })
    fireEvent.click(button)
    // The stray handler is never wired to the header — zero invocations —
    // while the real semantic callback still fires and the toggle resolves.
    expect(onClick).not.toHaveBeenCalled()
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    expect(button).toHaveAttribute("aria-expanded", "true")
  })

  it("a stray onClick is likewise never invoked on keyboard activation (Enter)", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <DisclosureGroup
        label="Advanced options"
        // @ts-expect-error — DisclosureGroup exposes no click-level prop (charter §1 rule 5)
        onClick={onClick}
      >
        content
      </DisclosureGroup>,
    )
    screen.getByRole("button", { name: "Advanced options" }).focus()
    await user.keyboard("{Enter}")
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByText("content")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 8c. Optional children — a childless group is a pure header toggle
//     (spec ## Anatomy, prop map)
// ---------------------------------------------------------------------------
describe("DisclosureGroup — optional children", () => {
  it("renders a childless group and toggles without mounting a content region", () => {
    const onExpandedChange = vi.fn()
    render(<DisclosureGroup label="Advanced options" onExpandedChange={onExpandedChange} />)
    const button = screen.getByRole("button", { name: "Advanced options" })
    expect(button).toHaveAttribute("aria-expanded", "false")

    fireEvent.click(button)
    expect(onExpandedChange).toHaveBeenCalledWith(true)
    expect(button).toHaveAttribute("aria-expanded", "true")
    // No children → nothing to roll: the reveal region only mounts for a
    // children-bearing group.
    expect(document.querySelector(".lq-disclosure-group-content")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. className composition & ref forwarding
// ---------------------------------------------------------------------------
describe("DisclosureGroup — className & ref", () => {
  it("applies the lq-disclosure-group class and no literal 'undefined'", () => {
    render(<DisclosureGroup label="Advanced options">content</DisclosureGroup>)
    const root = document.querySelector(".lq-disclosure-group") as HTMLElement
    expect(root.className).toContain("lq-disclosure-group")
    expect(root.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(
      <DisclosureGroup label="Advanced options" className="custom-group">
        content
      </DisclosureGroup>,
    )
    const classes = (document.querySelector(".lq-disclosure-group") as HTMLElement).className.split(/\s+/)
    expect(classes).toContain("lq-disclosure-group")
    expect(classes).toContain("custom-group")
  })

  it("forwards an object ref to the rendered root <div> — typed Ref<HTMLDivElement> (charter §4)", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <DisclosureGroup label="Advanced options" ref={ref}>
        content
      </DisclosureGroup>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-disclosure-group")
  })

  it("supports a callback ref", () => {
    let node: HTMLDivElement | null = null
    render(
      <DisclosureGroup
        label="Advanced options"
        ref={(n) => {
          node = n
        }}
      >
        content
      </DisclosureGroup>,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })

  it("type-rejects a ref typed to the wrong element (@ts-expect-error)", () => {
    // The semantic root is a <div>; a Ref<HTMLSpanElement> must not be accepted.
    const wrong = createRef<HTMLSpanElement>()
    render(
      <DisclosureGroup
        label="Advanced options"
        // @ts-expect-error — ref narrows to Ref<HTMLDivElement> (charter §4)
        ref={wrong}
      >
        content
      </DisclosureGroup>,
    )
    expect(document.querySelector(".lq-disclosure-group")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves DisclosureGroup's public
// presentation triad (`expanded` / `defaultExpanded` / `onExpandedChange`) is
// wired onto the shared machine, including the dev mode-switch warning naming
// DisclosureGroup.expanded.
// ---------------------------------------------------------------------------
const matrixHeader = (): HTMLElement => screen.getByRole("button", { name: "Advanced options" })

describeControlledStateContract<boolean>({
  componentName: "DisclosureGroup",
  propName: "expanded",
  initial: false,
  other: true,
  expectedRequest: true,
  element: ({ value, defaultValue, onChange }) => (
    <DisclosureGroup
      label="Advanced options"
      expanded={value}
      defaultExpanded={defaultValue}
      onExpandedChange={onChange}
    >
      content
    </DisclosureGroup>
  ),
  readValue: () => matrixHeader().getAttribute("aria-expanded") === "true",
  requestChange: () => fireEvent.click(matrixHeader()),
  ssrMarker: (expanded) => `aria-expanded="${expanded}"`,
  silentInteractions: [
    {
      name: "a disabled header click",
      element: (onChange) => (
        <DisclosureGroup label="Advanced options" disabled onExpandedChange={onChange}>
          content
        </DisclosureGroup>
      ),
      interact: () => fireEvent.click(matrixHeader()),
    },
  ],
})

it("P3 childless groups omit the unused relationship while keeping callback toggles", () => {
  const onExpandedChange = vi.fn()
  render(<DisclosureGroup label="Advanced" onExpandedChange={onExpandedChange} />)
  const header = screen.getByRole("button", { name: "Advanced" })
  expect(header).not.toHaveAttribute("aria-controls")
  fireEvent.click(header)
  expect(header).toHaveAttribute("aria-expanded", "true")
  expect(header).not.toHaveAttribute("aria-controls")
  expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(true)
})

// Mutation-Probe: remove Presence's server snapshot guard; expanded normal-motion hydration warns.
const HydrationFixture = ({
  controlled,
  expanded,
  animated,
  onChange,
}: {
  controlled: boolean
  expanded: boolean
  animated: boolean
  onChange: (value: boolean) => void
}): ReactElement => {
  const [open, setOpen] = useState(expanded)
  return (
    <DisclosureGroup
      label="Hydrated options"
      expanded={controlled ? open : undefined}
      defaultExpanded={expanded}
      animated={animated}
      onExpandedChange={(next) => {
        onChange(next)
        setOpen(next)
      }}
    >
      <input aria-label="Draft" defaultValue="saved draft" />
    </DisclosureGroup>
  )
}

describe("DisclosureGroup hydration regressions", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  for (const controlled of [false, true])
    for (const expanded of [false, true]) {
      for (const animated of [false, true])
        for (const reduced of [false, true]) {
          for (const strict of [false, true]) {
            it(`hydrates controlled=${controlled} expanded=${expanded} animated=${animated} reduced=${reduced} strict=${strict}`, () => {
              const originalMatchMedia = window.matchMedia
              const actGlobal = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
              const originalActFlag = actGlobal.IS_REACT_ACT_ENVIRONMENT
              actGlobal.IS_REACT_ACT_ENVIRONMENT = true
              const errors: string[] = []
              const recoverable: unknown[] = []
              const errorSpy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
                errors.push(args.map(String).join(" "))
              })
              const warningSpy = vi.spyOn(console, "warn").mockImplementation((...args: unknown[]) => {
                errors.push(args.map(String).join(" "))
              })
              const onChange = vi.fn()
              const fixture = <HydrationFixture {...{ controlled, expanded, animated, onChange }} />
              const ui = strict ? <StrictMode>{fixture}</StrictMode> : fixture
              const container = document.createElement("div")
              document.body.appendChild(container)
              let root: Root | undefined
              try {
                // Match real Node's lack of matchMedia during server rendering, then
                // restore an actual client preference before the first hydration render.
                window.matchMedia = undefined as unknown as typeof window.matchMedia
                container.innerHTML = renderToString(ui)
                const serverId = container.querySelector("button")?.getAttribute("aria-controls")
                window.matchMedia = vi.fn().mockImplementation((query: string) => ({
                  matches: query === "(prefers-reduced-motion: reduce)" && reduced,
                  media: query,
                  addEventListener: vi.fn(),
                  removeEventListener: vi.fn(),
                  addListener: vi.fn(),
                  removeListener: vi.fn(),
                  dispatchEvent: vi.fn(),
                  onchange: null,
                }))
                const serverInput = container.querySelector("input")
                act(() => {
                  root = hydrateRoot(container, ui, { onRecoverableError: (error) => recoverable.push(error) })
                })
                expect(errors.filter((line) => /hydrat|did not match|server rendered|server HTML/i.test(line))).toEqual(
                  [],
                )
                expect(recoverable).toEqual([])
                const header = container.querySelector("button") as HTMLButtonElement
                expect(header.getAttribute("aria-controls")).toBe(serverId)
                if (expanded) {
                  expect(container.querySelector("input")).toBe(serverInput)
                  if (animated)
                    expect(container.querySelector(".lq-disclosure-group-content")).toHaveAttribute(
                      "data-state",
                      "mounted",
                    )
                }
                act(() => {
                  root?.render(ui)
                })
                if (expanded) expect(container.querySelector("input")).toBe(serverInput)
                act(() => {
                  fireEvent.click(header)
                })
                expect(header).toHaveAttribute("aria-expanded", String(!expanded))
                expect(onChange).toHaveBeenCalledExactlyOnceWith(!expanded)
                if (expanded) {
                  const content = container.querySelector(".lq-disclosure-group-content")
                  if (animated && !reduced) {
                    expect(content).toHaveAttribute("data-state", "exiting")
                    expect(container.querySelector("input")).toBe(serverInput)
                    act(() => {
                      fireEvent.animationEnd(content as Element)
                    })
                  }
                  expect(container.querySelector("input")).toBeNull()
                } else {
                  expect(container.querySelector("input")).toHaveValue("saved draft")
                }
                expect(recoverable).toEqual([])
              } finally {
                act(() => {
                  root?.unmount()
                })
                container.remove()
                window.matchMedia = originalMatchMedia
                actGlobal.IS_REACT_ACT_ENVIRONMENT = originalActFlag
                errorSpy.mockRestore()
                warningSpy.mockRestore()
              }
            })
          }
        }
    }
})
