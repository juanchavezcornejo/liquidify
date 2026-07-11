/**
 * Failing-first unit suite for the LabeledContent component (LQ-tbd).
 *
 * Tests are derived from spec.md: the `role="group"` + `aria-labelledby`
 * single-accessible-element contract, the `value` / `children` mutually
 * exclusive trailing-content shapes (both `color="secondary"`), the
 * `label-node` composite-label shape (unwrapped, caller-owned typography),
 * the glass-free contract (no `lq-glass` class ever mounts, though
 * `useGlass()` is still called every render per ADR-0012 D3), ref
 * forwarding, and className composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip the `align` default in labeled-content.tsx
 * from `"baseline"` to `"center"` — the "defaults align to baseline" test
 * goes red.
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
import { LabeledContent } from "./labeled-content"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Anatomy & accessible-name wiring (spec ## Accessibility, ## Anatomy)
// ---------------------------------------------------------------------------
describe("LabeledContent — anatomy & accessibility", () => {
  it("renders role=group", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("wires aria-labelledby to the label element's id", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    const labelEl = document.getElementById(labelledby as string)
    expect(labelEl).toHaveClass("lq-labeled-content-label")
    expect(labelEl).toHaveTextContent("Version")
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<LabeledContent label="Version" value="2.6.0" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Label — string vs. composite ReactNode (spec ## Anatomy, ## States)
// ---------------------------------------------------------------------------
describe("LabeledContent — label", () => {
  it("renders a string label through Text, color=primary", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const text = screen.getByText("Version")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "primary")
  })

  it("renders a composite ReactNode label unwrapped (caller owns typography/icon)", () => {
    render(
      <LabeledContent
        label={
          <>
            <Icon name="dot.radiowaves.right" />
            Bluetooth
          </>
        }
        value="On"
      />,
    )
    const group = screen.getByRole("group")
    expect(group.querySelector("svg")).toBeInTheDocument()
    expect(screen.getByText("Bluetooth")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Trailing content — value vs. children, mutually exclusive
//    (spec ## Anatomy, ## States, Acceptance criteria #7)
// ---------------------------------------------------------------------------
describe("LabeledContent — value / children", () => {
  it("renders the value-string path trailing, color=secondary", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const text = screen.getByText("2.6.0")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("renders a bare string children through TextLabel, color=secondary", () => {
    render(<LabeledContent label="Storage">128 GB</LabeledContent>)
    const text = screen.getByText("128 GB")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("renders a bare number children through TextLabel, color=secondary", () => {
    render(<LabeledContent label="Count">{42}</LabeledContent>)
    const text = screen.getByText("42")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("passes a ReactNode children through unwrapped (no second .lq-text cascade)", () => {
    render(
      <LabeledContent label="Downloaded">
        <time dateTime="2026-07-07" data-testid="formatted-date">
          7 Jul
        </time>
      </LabeledContent>,
    )
    const node = screen.getByTestId("formatted-date")
    expect(node.tagName).toBe("TIME")
    expect(node).not.toHaveClass("lq-text")
    expect(screen.getByText("7 Jul")).toBeInTheDocument()
  })

  it("value wins when both value and children are supplied", () => {
    render(
      <LabeledContent label="Version" value="2.6.0">
        ignored
      </LabeledContent>,
    )
    expect(screen.getByText("2.6.0")).toBeInTheDocument()
    expect(screen.queryByText("ignored")).not.toBeInTheDocument()
  })

  it("renders nothing trailing when neither value nor children is supplied", () => {
    render(<LabeledContent label="Version" />)
    const value = document.querySelector(".lq-labeled-content-value") as HTMLElement
    expect(value).toBeInTheDocument()
    expect(value).toBeEmptyDOMElement()
  })
})

// ---------------------------------------------------------------------------
// 4. Glass-free — LabeledContent renders no glass surface (spec ## Variants)
// ---------------------------------------------------------------------------
describe("LabeledContent — glass-free", () => {
  it("renders no lq-glass class or data-glass-* attributes", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const group = screen.getByRole("group")
    expect(group).not.toHaveClass("lq-glass")
    expect(group).not.toHaveAttribute("data-glass-material")
    expect(group).not.toHaveAttribute("data-glass-perf")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<LabeledContent label="Version" value="2.6.0" />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 4b. Align — baseline (default) vs. center (spec ## Variants)
//     Absorbed from the removed Form.Body.Row: `center` seats a control
//     (Toggle/Slider/Picker) against a label; `baseline` is text-on-text.
// ---------------------------------------------------------------------------
describe("LabeledContent — align", () => {
  it("defaults align to baseline", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    expect(screen.getByRole("group")).toHaveAttribute("data-align", "baseline")
  })

  it("reflects align=center on the root data-align", () => {
    render(<LabeledContent label="Version" value="2.6.0" align="center" />)
    expect(screen.getByRole("group")).toHaveAttribute("data-align", "center")
  })

  it("seats a control child unwrapped in the trailing slot", () => {
    render(
      <LabeledContent label="Notifications" align="center">
        <button type="button" data-testid="control">
          on
        </button>
      </LabeledContent>,
    )
    const control = screen.getByTestId("control")
    expect(control.tagName).toBe("BUTTON")
    expect(control).not.toHaveClass("lq-text")
    const value = document.querySelector(".lq-labeled-content-value") as HTMLElement
    expect(value).toContainElement(control)
  })
})

// ---------------------------------------------------------------------------
// 5. className composition & ref forwarding
// ---------------------------------------------------------------------------
describe("LabeledContent — className & ref", () => {
  it("applies the lq-labeled-content class and no literal 'undefined'", () => {
    render(<LabeledContent label="Version" value="2.6.0" />)
    const el = screen.getByRole("group")
    expect(el.className).toContain("lq-labeled-content")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<LabeledContent label="Version" value="2.6.0" className="custom-row" />)
    const classes = screen.getByRole("group").className.split(/\s+/)
    expect(classes).toContain("lq-labeled-content")
    expect(classes).toContain("custom-row")
  })

  it("forwards an object ref to the rendered root <div>", () => {
    const ref = createRef<HTMLElement>()
    render(<LabeledContent label="Version" value="2.6.0" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-labeled-content")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <LabeledContent
        label="Version"
        value="2.6.0"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})
