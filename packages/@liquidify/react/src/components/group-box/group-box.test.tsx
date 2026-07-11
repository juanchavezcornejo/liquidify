/**
 * Failing-first unit suite for the GroupBox component (LQ-tbd).
 *
 * Tests are derived from spec.md: the `role="group"` container with
 * conditional `aria-labelledby` (present only when `label` is supplied,
 * absent for `label-less`), the `label-string` / `label-node` / `label-less`
 * shapes (a string routes through `TextLabel` at `variant="headline"`
 * `weight="semibold"` `color="secondary"`, a `ReactNode` passes through unwrapped), the
 * `top-level` / `nested` fill-elevation axis resolved structurally via the
 * `.lq-group-box .lq-group-box` descendant selector (no prop), the inert
 * glass seam (GroupBox participates in the engine lifecycle via `useGlass()`
 * but never applies `lq-glass`), ref forwarding, and className composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `aria-labelledby` condition in
 * group-box.tsx from `hasLabel ? labelId : undefined` to always `labelId`
 * (unconditional) — the "label-less: no aria-labelledby" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

import { readFileSync } from "node:fs"
import { join } from "node:path"
/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { GroupBox } from "./group-box"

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
describe("GroupBox — anatomy & accessibility", () => {
  it("renders role=group", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("label-string: wires aria-labelledby to the label element's id", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    const labelEl = document.getElementById(labelledby as string)
    expect(labelEl).toHaveClass("lq-group-box-label")
    expect(labelEl).toHaveTextContent("Account")
  })

  it("label-less: renders no label region and no aria-labelledby", () => {
    render(<GroupBox>content</GroupBox>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-group-box-label")).not.toBeInTheDocument()
  })

  it("label-less: carries no aria-label either — an intentionally unnamed group", () => {
    render(<GroupBox>content</GroupBox>)
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-label")
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("renders children verbatim inside the content region", () => {
    render(
      <GroupBox label="Account">
        <span data-testid="child">hello</span>
      </GroupBox>,
    )
    const content = document.querySelector(".lq-group-box-content") as HTMLElement
    expect(content).toBeInTheDocument()
    expect(content.querySelector('[data-testid="child"]')).toBeInTheDocument()
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<GroupBox label="Account">content</GroupBox>)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Label shape — string vs. composite ReactNode vs. omitted (spec
//    ## Variants, ## States, Acceptance criteria #6 / #8)
// ---------------------------------------------------------------------------
describe("GroupBox — label shape", () => {
  it("label-string: renders through Text, variant=headline weight=semibold color=secondary", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    const text = screen.getByText("Account")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-weight", "semibold")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("label-node: renders a composite ReactNode label unwrapped (caller owns typography/icon)", () => {
    render(
      <GroupBox
        label={
          <>
            <Icon name="doc.text" />
            Terms
          </>
        }
      >
        content
      </GroupBox>,
    )
    const group = screen.getByRole("group")
    expect(group.querySelector("svg")).toBeInTheDocument()
    expect(screen.getByText("Terms")).toBeInTheDocument()
  })

  it("label-node: the label element's id still drives aria-labelledby", () => {
    render(
      <GroupBox
        label={
          <>
            <Icon name="doc.text" />
            Terms
          </>
        }
      >
        content
      </GroupBox>,
    )
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Terms")
  })
})

// ---------------------------------------------------------------------------
// 3. Fill elevation — top-level vs. nested (spec ## Anatomy, ## States,
//    Acceptance criteria #7)
// ---------------------------------------------------------------------------
describe("GroupBox — nesting (fill elevation)", () => {
  it("top-level: a bare instance carries the lq-group-box root class only once", () => {
    render(<GroupBox label="Storage">content</GroupBox>)
    expect(document.querySelectorAll(".lq-group-box")).toHaveLength(1)
  })

  it("nested: a GroupBox rendered inside another GroupBox's children is a structural descendant", () => {
    render(
      <GroupBox label="Storage">
        <GroupBox>inner</GroupBox>
      </GroupBox>,
    )
    const boxes = document.querySelectorAll(".lq-group-box")
    expect(boxes).toHaveLength(2)
    const outer = boxes[0] as HTMLElement
    const inner = boxes[1] as HTMLElement
    expect(outer.contains(inner)).toBe(true)
    // The inner box sits inside the outer's own content region, not beside it.
    expect(outer.querySelector(".lq-group-box-content")?.contains(inner)).toBe(true)
  })

  it("nested: the inner instance is label-less, carrying no aria-labelledby of its own", () => {
    render(
      <GroupBox label="Storage">
        <GroupBox>inner</GroupBox>
      </GroupBox>,
    )
    const boxes = screen.getAllByRole("group")
    const inner = boxes[1] as HTMLElement
    expect(inner).not.toHaveAttribute("aria-labelledby")
  })

  it("the descendant selector resolving the nested fill exists in the compiled stylesheet", () => {
    // jsdom applies no stylesheet (no computed-style resolution here), so —
    // mirroring styles-tint-accent.test.ts — assert the source rule directly:
    // the nested step is a pure CSS-cascade consequence of composition, with
    // no prop/data-attribute involved (spec ## Anatomy).
    const css = readFileSync(join(import.meta.dirname, "..", "..", "styles.css"), "utf8")
    const topLevelRule = css.match(/\.lq-group-box\s*\{[^}]*\}/)?.[0] ?? ""
    const nestedRule = css.match(/\.lq-group-box \.lq-group-box\s*\{[^}]*\}/)?.[0] ?? ""
    expect(topLevelRule, "top-level .lq-group-box rule not found").not.toBe("")
    expect(nestedRule, ".lq-group-box .lq-group-box descendant rule not found").not.toBe("")
    expect(topLevelRule).toContain("--lq-color-bg-secondary")
    // Nested steps ONE valid token clearer than the root in BOTH schemes
    // (spec ## Tokens): light bg-primary (whiter), dark gray-4-default-dark
    // (one grouped tier lighter than the root's gray-5), paired via light-dark()
    // so it no longer falls back to a flat bg-primary white in dark mode.
    expect(nestedRule).toContain("--lq-color-bg-primary")
    expect(nestedRule).toContain("--lq-color-system-gray-4-default-dark")
    expect(nestedRule).toContain("light-dark(")
  })
})

// ---------------------------------------------------------------------------
// 4. Glass seam — never applies lq-glass (spec ## Anatomy, ## Glass)
// ---------------------------------------------------------------------------
describe("GroupBox — glass seam", () => {
  it("never applies the lq-glass class", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    expect(screen.getByRole("group")).not.toHaveClass("lq-glass")
  })

  it("carries no data-glass-* attributes", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("data-glass-material")
    expect(group).not.toHaveAttribute("data-glass-perf")
  })
})

// ---------------------------------------------------------------------------
// 5. className composition & ref forwarding
// ---------------------------------------------------------------------------
describe("GroupBox — className & ref", () => {
  it("applies the lq-group-box class and no literal 'undefined'", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    const el = screen.getByRole("group")
    expect(el.className).toContain("lq-group-box")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(
      <GroupBox label="Account" className="custom-box">
        content
      </GroupBox>,
    )
    const classes = screen.getByRole("group").className.split(/\s+/)
    expect(classes).toContain("lq-group-box")
    expect(classes).toContain("custom-box")
  })

  it("forwards an object ref to the rendered root <div>", () => {
    const ref = createRef<HTMLElement>()
    render(
      <GroupBox label="Account" ref={ref}>
        content
      </GroupBox>,
    )
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-group-box")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <GroupBox
        label="Account"
        ref={(n) => {
          node = n
        }}
      >
        content
      </GroupBox>,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})
