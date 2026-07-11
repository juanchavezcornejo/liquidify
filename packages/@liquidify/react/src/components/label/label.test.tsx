/**
 * Failing-first unit suite for the Label component (LQ-tbd).
 *
 * Tests are derived from spec.md §Acceptance criteria (items 6-11): `title` as
 * the required, always-present accessible name across all three `variant`
 * values; the `iconOnly` visually-hidden-but-present title treatment; the
 * `titleOnly` full icon removal; the icon wrapper's unconditional
 * `aria-hidden="true"`; the glass-free contract (no `lq-glass` class or
 * `data-glass-*` attribute ever mounts, though `useGlass()` is still called
 * every render per ADR-0012 D3); the `TextLabel` (ADR-0028) routing of a
 * `string | number` title into an internal `Text` vs. an unwrapped
 * non-primitive `ReactNode`; `icon` passthrough as-is; the `as` element
 * axis; `titleProps` override precedence; `className` passthrough; and ref
 * forwarding.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip the expected default `data-variant` in the
 * "defaults data-variant to titleAndIcon" test from `"titleAndIcon"` to
 * `"iconOnly"` — confirmed red against the current label.tsx (which resolves
 * `variant = "titleAndIcon"` by default), then restored to the correct value.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Label } from "./label"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Accessible title across all three variants (spec Acceptance criteria #6)
// ---------------------------------------------------------------------------
describe("Label — title present across variants", () => {
  it("renders the title text for variant=titleAndIcon (default)", () => {
    render(<Label title="Settings" icon={<Icon name="gear" />} />)
    expect(screen.getByText("Settings")).toBeInTheDocument()
  })

  it("renders the title text for variant=iconOnly", () => {
    render(<Label title="Settings" icon={<Icon name="gear" />} variant="iconOnly" />)
    expect(screen.getByText("Settings")).toBeInTheDocument()
  })

  it("renders the title text for variant=titleOnly", () => {
    render(<Label title="Settings" variant="titleOnly" />)
    expect(screen.getByText("Settings")).toBeInTheDocument()
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Label title="Settings" icon={<Icon name="gear" />} />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. variant=iconOnly — visually-hidden-but-present title (spec AC #7)
// ---------------------------------------------------------------------------
describe("Label — variant=iconOnly", () => {
  it("wraps the title in .lq-label-visually-hidden, not .lq-label-title", () => {
    render(<Label title="Trash" icon={<Icon name="trash" />} variant="iconOnly" />)
    const title = screen.getByText("Trash")
    const hiddenWrapper = title.closest(".lq-label-visually-hidden")
    expect(hiddenWrapper).toBeInTheDocument()
    expect(title.closest(".lq-label-title")).not.toBeInTheDocument()
  })

  it("keeps the title node reachable — not display:none, not aria-hidden", () => {
    render(<Label title="Trash" icon={<Icon name="trash" />} variant="iconOnly" />)
    const title = screen.getByText("Trash")
    const hiddenWrapper = title.closest(".lq-label-visually-hidden") as HTMLElement
    expect(hiddenWrapper).not.toHaveAttribute("aria-hidden")
    expect(getComputedStyle(hiddenWrapper).display).not.toBe("none")
  })

  it("still renders the icon (visible) alongside the hidden title", () => {
    render(<Label title="Trash" icon={<Icon name="trash" />} variant="iconOnly" />)
    const iconWrapper = document.querySelector(".lq-label-icon")
    expect(iconWrapper).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. variant=titleOnly — icon dropped entirely (spec AC #8)
// ---------------------------------------------------------------------------
describe("Label — variant=titleOnly", () => {
  it("renders no .lq-label-icon node at all, even when icon is supplied", () => {
    render(<Label title="Version" icon={<Icon name="gear" />} variant="titleOnly" />)
    expect(document.querySelector(".lq-label-icon")).not.toBeInTheDocument()
  })

  it("still renders the title visibly via .lq-label-title", () => {
    render(<Label title="Version" icon={<Icon name="gear" />} variant="titleOnly" />)
    const title = screen.getByText("Version")
    expect(title.closest(".lq-label-title")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Icon wrapper — unconditional aria-hidden + passthrough shapes (AC #9)
// ---------------------------------------------------------------------------
describe("Label — icon", () => {
  it("carries aria-hidden=true on the icon wrapper for titleAndIcon", () => {
    render(<Label title="Settings" icon={<Icon name="gear" />} />)
    const iconWrapper = document.querySelector(".lq-label-icon") as HTMLElement
    expect(iconWrapper).toHaveAttribute("aria-hidden", "true")
  })

  it("carries aria-hidden=true on the icon wrapper for iconOnly", () => {
    render(<Label title="Settings" icon={<Icon name="gear" />} variant="iconOnly" />)
    const iconWrapper = document.querySelector(".lq-label-icon") as HTMLElement
    expect(iconWrapper).toHaveAttribute("aria-hidden", "true")
  })

  it("renders no icon wrapper at all when icon is omitted", () => {
    render(<Label title="Settings" />)
    expect(document.querySelector(".lq-label-icon")).not.toBeInTheDocument()
  })

  it("passes a string icon through as-is (not wrapped in Text)", () => {
    render(<Label title="Settings" icon="⚙" />)
    const iconWrapper = document.querySelector(".lq-label-icon") as HTMLElement
    expect(iconWrapper).toHaveTextContent("⚙")
    expect(iconWrapper.querySelector(".lq-text")).not.toBeInTheDocument()
  })

  it("passes a number icon through as-is", () => {
    render(<Label title="Settings" icon={7} />)
    const iconWrapper = document.querySelector(".lq-label-icon") as HTMLElement
    expect(iconWrapper).toHaveTextContent("7")
    expect(iconWrapper.querySelector(".lq-text")).not.toBeInTheDocument()
  })

  it("passes a ReactNode icon through unwrapped", () => {
    render(<Label title="Settings" icon={<Icon name="gear" />} />)
    const iconWrapper = document.querySelector(".lq-label-icon") as HTMLElement
    expect(iconWrapper.querySelector("svg")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Glass-free — Label renders no glass surface (spec AC #10)
// ---------------------------------------------------------------------------
describe("Label — glass-free", () => {
  it("renders no lq-glass class or data-glass-* attributes", () => {
    render(<Label title="Settings" />)
    const root = document.querySelector(".lq-label") as HTMLElement
    expect(root).not.toHaveClass("lq-glass")
    expect(root).not.toHaveAttribute("data-glass-material")
    expect(root).not.toHaveAttribute("data-glass-perf")
  })
})

// ---------------------------------------------------------------------------
// 6. Title routing through TextLabel / Text (spec AC #11, ADR-0028)
// ---------------------------------------------------------------------------
describe("Label — title routing (TextLabel)", () => {
  it("wraps a string title in Text, variant=body color=primary by default", () => {
    render(<Label title="Settings" />)
    const text = screen.getByText("Settings")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-variant", "body")
    expect(text).toHaveAttribute("data-color", "primary")
  })

  it("wraps a number title in Text", () => {
    render(<Label title={42} />)
    const text = screen.getByText("42")
    expect(text).toHaveClass("lq-text")
  })

  it("passes a non-primitive ReactNode title through unwrapped (no double .lq-text)", () => {
    render(<Label title={<span data-testid="custom-title">custom</span>} />)
    const custom = screen.getByTestId("custom-title")
    expect(custom).not.toHaveClass("lq-text")
    const titleWrapper = custom.closest(".lq-label-title") as HTMLElement
    expect(titleWrapper.querySelectorAll(".lq-text")).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// 7. `as` — the title element (spec SwiftUI → React prop map)
// ---------------------------------------------------------------------------
describe("Label — as", () => {
  it("defaults the title element to span", () => {
    render(<Label title="Settings" />)
    const text = screen.getByText("Settings")
    expect(text.tagName).toBe("SPAN")
  })

  it("renders the title as the given element when as='p' is supplied", () => {
    render(<Label title="Settings" as="p" />)
    const text = screen.getByText("Settings")
    expect(text.tagName).toBe("P")
  })
})

// ---------------------------------------------------------------------------
// 8. titleProps — per-instance override wins over the component default
// ---------------------------------------------------------------------------
describe("Label — titleProps override", () => {
  it("lets titleProps.color win over the default color=primary", () => {
    render(<Label title="Settings" titleProps={{ color: "secondary" }} />)
    const text = screen.getByText("Settings")
    expect(text).toHaveAttribute("data-color", "secondary")
  })
})

// ---------------------------------------------------------------------------
// 9. data-variant marker (spec ## Anatomy — structural/query marker)
// ---------------------------------------------------------------------------
describe("Label — data-variant", () => {
  it("defaults data-variant to titleAndIcon", () => {
    render(<Label title="Settings" />)
    const root = document.querySelector(".lq-label") as HTMLElement
    expect(root).toHaveAttribute("data-variant", "titleAndIcon")
  })

  it("mirrors an explicit variant prop onto data-variant", () => {
    render(<Label title="Settings" variant="titleOnly" />)
    const root = document.querySelector(".lq-label") as HTMLElement
    expect(root).toHaveAttribute("data-variant", "titleOnly")
  })
})

// ---------------------------------------------------------------------------
// 10. className composition & ref forwarding
// ---------------------------------------------------------------------------
describe("Label — className & ref", () => {
  it("applies the lq-label class and no literal 'undefined'", () => {
    render(<Label title="Settings" />)
    const root = document.querySelector(".lq-label") as HTMLElement
    expect(root.className).toContain("lq-label")
    expect(root.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Label title="Settings" className="custom-row" />)
    const root = document.querySelector(".lq-label") as HTMLElement
    const classes = root.className.split(/\s+/)
    expect(classes).toContain("lq-label")
    expect(classes).toContain("custom-row")
  })

  it("forwards an object ref to the rendered root <span>", () => {
    const ref = createRef<HTMLElement>()
    render(<Label title="Settings" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("SPAN")
    expect(ref.current).toHaveClass("lq-label")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Label
        title="Settings"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})
