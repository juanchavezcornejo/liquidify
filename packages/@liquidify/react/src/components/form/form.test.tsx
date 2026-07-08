/**
 * Failing-first unit suite for the Form / Section components (LQ-tbd).
 *
 * Tests are derived from spec.md: `Form`'s `role="group"` root with
 * `pageBackground` toggling `data-background` (`"grouped"` default vs.
 * `"hidden"`, spec Acceptance criteria #10), `Section`'s `role="group"` card
 * with conditional `aria-labelledby` (present only when `title`/`header` is
 * supplied) and conditional `aria-describedby` (present only when `footer` is
 * supplied — Acceptance criteria #7), the `title` (string) vs. `header`
 * (string | ReactNode, superseding `title`) vs. `footer` shape axis, the
 * auto-inserted hairline row separators (`N` children ⇒ `N − 1` separators,
 * none above the first / below the last — Acceptance criteria #8),
 * `Form.Section` reference-identity with the standalone `Section` export
 * (Acceptance criteria #9), the inert glass seam (both components call
 * `useGlass()` but never apply `lq-glass`), ref forwarding, and className
 * composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `aria-labelledby` condition in
 * form.tsx's `Section` from `hasHeader ? headerId : undefined` to always
 * `headerId` (unconditional) — the "bare: no aria-labelledby" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Form, Section } from "./form"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Form — anatomy & accessibility (spec ## Accessibility, ## Anatomy)
// ---------------------------------------------------------------------------
describe("Form — anatomy & accessibility", () => {
  it("renders role=group", () => {
    render(<Form>content</Form>)
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("renders a plain <div>, never a native <form>", () => {
    render(<Form>content</Form>)
    expect(screen.getByRole("group").tagName).toBe("DIV")
    expect(document.querySelector("form")).not.toBeInTheDocument()
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(<Form>content</Form>)
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("carries no aria-label — exposes no labelling prop of its own", () => {
    render(<Form>content</Form>)
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-label")
  })

  it("renders children verbatim", () => {
    render(
      <Form>
        <span data-testid="child">hello</span>
      </Form>,
    )
    expect(screen.getByTestId("child")).toBeInTheDocument()
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Form>content</Form>)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Form — pageBackground axis (spec ## Variants, ## States, Acceptance #10)
// ---------------------------------------------------------------------------
describe("Form — pageBackground", () => {
  it('defaults to "grouped" when omitted', () => {
    render(<Form>content</Form>)
    expect(screen.getByRole("group")).toHaveAttribute("data-background", "grouped")
  })

  it('pageBackground="grouped" is explicit-settable', () => {
    render(<Form pageBackground="grouped">content</Form>)
    expect(screen.getByRole("group")).toHaveAttribute("data-background", "grouped")
  })

  it('pageBackground="hidden" paints no page fill (differs from the default)', () => {
    render(<Form pageBackground="hidden">content</Form>)
    expect(screen.getByRole("group")).toHaveAttribute("data-background", "hidden")
  })
})

// ---------------------------------------------------------------------------
// 3. Form — Section stack (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("Form — Section stack", () => {
  it("renders multiple Section children stacked", () => {
    render(
      <Form>
        <Section title="Profile">
          <span>row-a</span>
        </Section>
        <Section title="Preferences">
          <span>row-b</span>
        </Section>
      </Form>,
    )
    expect(document.querySelectorAll(".lq-section")).toHaveLength(2)
  })

  it("draws no card and no separator of its own — only Section does", () => {
    render(
      <Form>
        <Section title="Profile">
          <span>row-a</span>
        </Section>
      </Form>,
    )
    const form = document.querySelector(".lq-form") as HTMLElement
    expect(form.className.split(/\s+/)).not.toContain("lq-section-card")
    expect(document.querySelector(".lq-form > .lq-divider")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Form.Section identity (spec Acceptance criteria #9)
// ---------------------------------------------------------------------------
describe("Form.Section", () => {
  it("is reference-identical to the standalone Section export", () => {
    expect(Form.Section).toBe(Section)
  })

  it("renders identically to the standalone Section when used as Form.Section", () => {
    render(
      <Form>
        <Form.Section title="Profile">
          <span data-testid="row">content</span>
        </Form.Section>
      </Form>,
    )
    expect(screen.getByTestId("row")).toBeInTheDocument()
    expect(screen.getByText("Profile")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Form — glass seam, className & ref (spec ## Anatomy, ## Glass)
// ---------------------------------------------------------------------------
describe("Form — glass seam, className & ref", () => {
  it("never applies the lq-glass class", () => {
    render(<Form>content</Form>)
    expect(screen.getByRole("group")).not.toHaveClass("lq-glass")
  })

  it("carries no data-glass-* attributes", () => {
    render(<Form>content</Form>)
    const el = screen.getByRole("group")
    expect(el).not.toHaveAttribute("data-glass-material")
    expect(el).not.toHaveAttribute("data-glass-perf")
  })

  it("applies the lq-form class and no literal 'undefined'", () => {
    render(<Form>content</Form>)
    const el = screen.getByRole("group")
    expect(el.className).toContain("lq-form")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Form className="custom-form">content</Form>)
    const classes = screen.getByRole("group").className.split(/\s+/)
    expect(classes).toContain("lq-form")
    expect(classes).toContain("custom-form")
  })

  it("forwards an object ref to the rendered root <div>", () => {
    const ref = createRef<HTMLElement>()
    render(<Form ref={ref}>content</Form>)
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-form")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Form
        ref={(n) => {
          node = n
        }}
      >
        content
      </Form>,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})

// ---------------------------------------------------------------------------
// 6. Section — anatomy & accessibility (spec ## Accessibility, ## Anatomy)
// ---------------------------------------------------------------------------
describe("Section — anatomy & accessibility", () => {
  it("renders role=group on the card", () => {
    render(
      <Section title="Profile">
        <span>row</span>
      </Section>,
    )
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(
      <Section title="Profile">
        <span>row</span>
      </Section>,
    )
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("renders children verbatim inside the card", () => {
    render(
      <Section title="Profile">
        <span data-testid="row">content</span>
      </Section>,
    )
    const card = document.querySelector(".lq-section-card") as HTMLElement
    expect(card).toBeInTheDocument()
    expect(card.querySelector('[data-testid="row"]')).toBeInTheDocument()
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <Section title="Profile" footer="Applies to this device only.">
        <span>row</span>
      </Section>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 7. Section — header/footer shape axis (spec ## Variants, ## States,
//    Acceptance criteria #7)
// ---------------------------------------------------------------------------
describe("Section — header/footer shape", () => {
  it("title-only: renders the header through Text (headline/secondary) and wires aria-labelledby, no aria-describedby", () => {
    render(
      <Section title="Profile">
        <span>row</span>
      </Section>,
    )
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    const headerEl = document.getElementById(labelledby as string)
    expect(headerEl).toHaveTextContent("Profile")
    const text = screen.getByText("Profile")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-color", "secondary")
    expect(group).not.toHaveAttribute("aria-describedby")
  })

  it("header-and-footer: wires both aria-labelledby and aria-describedby", () => {
    render(
      <Section header="Preferences" footer="Applies to this device only.">
        <span>row</span>
      </Section>,
    )
    const group = screen.getByRole("group")
    expect(group.getAttribute("aria-labelledby")).toBeTruthy()
    const describedby = group.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    const footerEl = document.getElementById(describedby as string)
    expect(footerEl).toHaveTextContent("Applies to this device only.")
    const footerText = screen.getByText("Applies to this device only.")
    expect(footerText).toHaveAttribute("data-variant", "caption")
    expect(footerText).toHaveAttribute("data-color", "secondary")
  })

  it("header-only (ReactNode): passes the node through unwrapped, still wires aria-labelledby", () => {
    render(
      <Section
        header={
          <>
            <strong>Rich</strong> Header
          </>
        }
      >
        <span>row</span>
      </Section>,
    )
    const group = screen.getByRole("group")
    expect(group.getAttribute("aria-labelledby")).toBeTruthy()
    expect(screen.getByText("Rich")).toBeInTheDocument()
    // Not wrapped in Text — no .lq-text ancestor introduced for the node case.
    expect(document.querySelector(".lq-section-header strong")).toBeInTheDocument()
  })

  it("footer-only: no header region, no aria-labelledby; footer wires aria-describedby", () => {
    render(
      <Section footer="Applies to this device only.">
        <span>row</span>
      </Section>,
    )
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-section-header")).not.toBeInTheDocument()
    expect(group.getAttribute("aria-describedby")).toBeTruthy()
  })

  it("bare: neither header nor footer region renders, neither aria attribute present", () => {
    render(
      <Section>
        <span>row</span>
      </Section>,
    )
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(group).not.toHaveAttribute("aria-describedby")
    expect(document.querySelector(".lq-section-header")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-section-footer")).not.toBeInTheDocument()
  })

  it("header supersedes title when both are supplied", () => {
    render(
      <Section title="Ignored" header="Wins">
        <span>row</span>
      </Section>,
    )
    expect(screen.getByText("Wins")).toBeInTheDocument()
    expect(screen.queryByText("Ignored")).not.toBeInTheDocument()
  })

  it("labelProps overrides the string header's typography (consumer wins)", () => {
    render(
      <Section title="Profile" labelProps={{ variant: "footnote" }}>
        <span>row</span>
      </Section>,
    )
    expect(screen.getByText("Profile")).toHaveAttribute("data-variant", "footnote")
  })
})

// ---------------------------------------------------------------------------
// 8. Section — auto-inserted row separators (spec ## Anatomy, Acceptance #8)
// ---------------------------------------------------------------------------
describe("Section — row separators", () => {
  it("single-row: zero separators", () => {
    render(
      <Section title="Profile">
        <span>only-row</span>
      </Section>,
    )
    expect(document.querySelectorAll(".lq-section-card .lq-divider")).toHaveLength(0)
  })

  it("multi-row (N=2): exactly one separator", () => {
    render(
      <Section title="Profile">
        <span>row-1</span>
        <span>row-2</span>
      </Section>,
    )
    expect(document.querySelectorAll(".lq-section-card .lq-divider")).toHaveLength(1)
  })

  it("multi-row (N=3): exactly two separators, none above the first / below the last", () => {
    render(
      <Section title="Profile">
        <span data-testid="row-1">row-1</span>
        <span data-testid="row-2">row-2</span>
        <span data-testid="row-3">row-3</span>
      </Section>,
    )
    const card = document.querySelector(".lq-section-card") as HTMLElement
    expect(document.querySelectorAll(".lq-section-card .lq-divider")).toHaveLength(2)
    const kids = Array.from(card.children)
    expect(kids[0]).toHaveAttribute("data-testid", "row-1")
    expect(kids.at(-1)).toHaveAttribute("data-testid", "row-3")
  })

  it("separators are drawn by the shared Divider — role=separator, horizontal", () => {
    render(
      <Section title="Profile">
        <span>row-1</span>
        <span>row-2</span>
      </Section>,
    )
    const separator = document.querySelector(".lq-section-card .lq-divider") as HTMLElement
    expect(separator).toHaveClass("lq-divider")
    expect(separator).toHaveAttribute("role", "separator")
    expect(separator).toHaveAttribute("aria-orientation", "horizontal")
  })
})

// ---------------------------------------------------------------------------
// 9. Section — glass seam, className & ref (spec ## Anatomy, ## Glass)
// ---------------------------------------------------------------------------
describe("Section — glass seam, className & ref", () => {
  it("never applies the lq-glass class", () => {
    render(
      <Section title="Profile">
        <span>row</span>
      </Section>,
    )
    expect(document.querySelector(".lq-section")).not.toHaveClass("lq-glass")
    expect(screen.getByRole("group")).not.toHaveClass("lq-glass")
  })

  it("carries no data-glass-* attributes", () => {
    render(
      <Section title="Profile">
        <span>row</span>
      </Section>,
    )
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("data-glass-material")
    expect(group).not.toHaveAttribute("data-glass-perf")
  })

  it("applies the lq-section class and no literal 'undefined'", () => {
    render(
      <Section title="Profile">
        <span>row</span>
      </Section>,
    )
    const el = document.querySelector(".lq-section") as HTMLElement
    expect(el.className).toContain("lq-section")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(
      <Section title="Profile" className="custom-section">
        <span>row</span>
      </Section>,
    )
    const classes = (document.querySelector(".lq-section") as HTMLElement).className.split(/\s+/)
    expect(classes).toContain("lq-section")
    expect(classes).toContain("custom-section")
  })

  it("forwards an object ref to the rendered root <div>", () => {
    const ref = createRef<HTMLElement>()
    render(
      <Section title="Profile" ref={ref}>
        <span>row</span>
      </Section>,
    )
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-section")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Section
        title="Profile"
        ref={(n) => {
          node = n
        }}
      >
        <span>row</span>
      </Section>,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})

// ---------------------------------------------------------------------------
// 10. Form.Body — header/footer-less opaque card (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("Form.Body — anatomy & accessibility", () => {
  it("renders a role=group card with the lq-form-body class", () => {
    render(
      <Form.Body>
        <span>row</span>
      </Form.Body>,
    )
    expect(screen.getByRole("group")).toHaveClass("lq-form-body")
  })

  it("renders arbitrary children verbatim inside the card", () => {
    render(
      <Form.Body>
        <span data-testid="row">content</span>
      </Form.Body>,
    )
    const card = document.querySelector(".lq-form-body") as HTMLElement
    expect(card.querySelector('[data-testid="row"]')).toBeInTheDocument()
  })

  it("exposes no header/footer region and no aria-labelledby/aria-describedby", () => {
    render(
      <Form.Body>
        <span>row</span>
      </Form.Body>,
    )
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(group).not.toHaveAttribute("aria-describedby")
    expect(document.querySelector(".lq-section-header")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-section-footer")).not.toBeInTheDocument()
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(
      <Form.Body>
        <span>row</span>
      </Form.Body>,
    )
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("never applies the lq-glass class and carries no data-glass-*", () => {
    render(
      <Form.Body>
        <span>row</span>
      </Form.Body>,
    )
    const group = screen.getByRole("group")
    expect(group).not.toHaveClass("lq-glass")
    expect(group).not.toHaveAttribute("data-glass-material")
    expect(group).not.toHaveAttribute("data-glass-perf")
  })

  it("forwards a consumer className without a literal 'undefined'", () => {
    render(
      <Form.Body className="custom-body">
        <span>row</span>
      </Form.Body>,
    )
    const classes = (document.querySelector(".lq-form-body") as HTMLElement).className.split(/\s+/)
    expect(classes).toContain("lq-form-body")
    expect(classes).toContain("custom-body")
    expect(classes).not.toContain("undefined")
  })

  it("forwards an object ref to the rendered card <div>", () => {
    const ref = createRef<HTMLElement>()
    render(
      <Form.Body ref={ref}>
        <span>row</span>
      </Form.Body>,
    )
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-form-body")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <Form.Body>
        <span>row</span>
      </Form.Body>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 11. Form.Body — auto-inserted row separators (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("Form.Body — row separators", () => {
  it("single-row: zero separators", () => {
    render(
      <Form.Body>
        <span>only-row</span>
      </Form.Body>,
    )
    expect(document.querySelectorAll(".lq-form-body .lq-divider")).toHaveLength(0)
  })

  it("multi-row (N=3): exactly two separators, none above the first / below the last", () => {
    render(
      <Form.Body>
        <span data-testid="row-1">row-1</span>
        <span data-testid="row-2">row-2</span>
        <span data-testid="row-3">row-3</span>
      </Form.Body>,
    )
    const card = document.querySelector(".lq-form-body") as HTMLElement
    expect(document.querySelectorAll(".lq-form-body > .lq-divider")).toHaveLength(2)
    const kids = Array.from(card.children)
    expect(kids[0]).toHaveAttribute("data-testid", "row-1")
    expect(kids.at(-1)).toHaveAttribute("data-testid", "row-3")
  })

  it("reuses the shared Divider — role=separator, horizontal", () => {
    render(
      <Form.Body>
        <span>row-1</span>
        <span>row-2</span>
      </Form.Body>,
    )
    const separator = document.querySelector(".lq-form-body > .lq-divider") as HTMLElement
    expect(separator).toHaveAttribute("role", "separator")
    expect(separator).toHaveAttribute("aria-orientation", "horizontal")
  })
})

// ---------------------------------------------------------------------------
// 12. Form.Body.Row — two-slot flex row (spec ## Variants)
// ---------------------------------------------------------------------------
describe("Form.Body.Row", () => {
  it("wraps children in a lq-form-body-row container, first child left", () => {
    render(
      <Form.Body.Row>
        <span data-testid="left">Name</span>
        <span data-testid="right">Ada</span>
      </Form.Body.Row>,
    )
    const row = document.querySelector(".lq-form-body-row") as HTMLElement
    expect(row).toBeInTheDocument()
    expect(row.children[0]).toHaveAttribute("data-testid", "left")
    expect(row.children[1]).toHaveAttribute("data-testid", "right")
  })

  it("renders a single child without error (no arity guard)", () => {
    render(
      <Form.Body.Row>
        <span data-testid="solo">Solo</span>
      </Form.Body.Row>,
    )
    const row = document.querySelector(".lq-form-body-row") as HTMLElement
    expect(row.children).toHaveLength(1)
    expect(row.children[0]).toHaveAttribute("data-testid", "solo")
  })

  it("renders three children without error or warning (no arity guard)", () => {
    render(
      <Form.Body.Row>
        <span data-testid="a">a</span>
        <span data-testid="b">b</span>
        <span data-testid="c">c</span>
      </Form.Body.Row>,
    )
    expect((document.querySelector(".lq-form-body-row") as HTMLElement).children).toHaveLength(3)
  })

  it("does NOT insert Dividers between its own two children", () => {
    render(
      <Form.Body.Row>
        <span>left</span>
        <span>right</span>
      </Form.Body.Row>,
    )
    expect(document.querySelectorAll(".lq-form-body-row .lq-divider")).toHaveLength(0)
  })

  it("forwards a consumer className and an object ref to the row <div>", () => {
    const ref = createRef<HTMLElement>()
    render(
      <Form.Body.Row className="custom-row" ref={ref}>
        <span>left</span>
        <span>right</span>
      </Form.Body.Row>,
    )
    const row = document.querySelector(".lq-form-body-row") as HTMLElement
    expect(row.className.split(/\s+/)).toContain("custom-row")
    expect(ref.current).toBe(row)
  })
})

// ---------------------------------------------------------------------------
// 13. Form.Body + Row composition (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("Form.Body + Form.Body.Row composition", () => {
  it("two Rows in a Body get one Divider between them, none inside a Row", () => {
    render(
      <Form.Body>
        <Form.Body.Row>
          <span>Name</span>
          <span>Ada</span>
        </Form.Body.Row>
        <Form.Body.Row>
          <span>Theme</span>
          <span>Auto</span>
        </Form.Body.Row>
      </Form.Body>,
    )
    expect(document.querySelectorAll(".lq-form-body > .lq-divider")).toHaveLength(1)
    expect(document.querySelectorAll(".lq-form-body-row .lq-divider")).toHaveLength(0)
  })

  it("Form draws no card of its own — only Body does", () => {
    render(
      <Form>
        <Form.Body>
          <Form.Body.Row>
            <span>Name</span>
            <span>Ada</span>
          </Form.Body.Row>
        </Form.Body>
      </Form>,
    )
    const form = document.querySelector(".lq-form") as HTMLElement
    expect(form.className.split(/\s+/)).not.toContain("lq-form-body")
    expect(form.querySelector(".lq-form-body")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 14. Form.Header / Form.Footer — typography & rendering (spec ## Anatomy)
// ---------------------------------------------------------------------------
describe("Form.Header / Form.Footer — typography", () => {
  it("Form.Header renders a string through Text (headline/secondary) in .lq-form-header", () => {
    render(<Form.Header>Profile</Form.Header>)
    expect(document.querySelector(".lq-form-header")).toBeInTheDocument()
    const text = screen.getByText("Profile")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("Form.Footer renders a string through Text (caption/secondary) in .lq-form-footer", () => {
    render(<Form.Footer>Applies to this device only.</Form.Footer>)
    expect(document.querySelector(".lq-form-footer")).toBeInTheDocument()
    const text = screen.getByText("Applies to this device only.")
    expect(text).toHaveAttribute("data-variant", "caption")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("Form.Header passes a ReactNode child through unwrapped", () => {
    render(
      <Form.Header>
        <strong>Rich</strong> Header
      </Form.Header>,
    )
    expect(document.querySelector(".lq-form-header strong")).toBeInTheDocument()
  })

  it("Form.Header labelProps overrides the string typography (consumer wins)", () => {
    render(<Form.Header labelProps={{ variant: "footnote" }}>Profile</Form.Header>)
    expect(screen.getByText("Profile")).toHaveAttribute("data-variant", "footnote")
  })

  it("forwards className and an object ref on both regions", () => {
    const hRef = createRef<HTMLElement>()
    const fRef = createRef<HTMLElement>()
    render(
      <>
        <Form.Header className="custom-h" ref={hRef}>
          H
        </Form.Header>
        <Form.Footer className="custom-f" ref={fRef}>
          F
        </Form.Footer>
      </>,
    )
    expect((document.querySelector(".lq-form-header") as HTMLElement).className.split(/\s+/)).toContain("custom-h")
    expect((document.querySelector(".lq-form-footer") as HTMLElement).className.split(/\s+/)).toContain("custom-f")
    expect(hRef.current).toHaveClass("lq-form-header")
    expect(fRef.current).toHaveClass("lq-form-footer")
  })
})

// ---------------------------------------------------------------------------
// 15. Form.Header / Form.Footer — auto-association with adjacent Body
//     (spec ## Accessibility)
// ---------------------------------------------------------------------------
describe("Form.Header / Form.Footer — Body association", () => {
  it("Header immediately before a Body names it via aria-labelledby", () => {
    render(
      <Form>
        <Form.Header>Profile</Form.Header>
        <Form.Body>
          <span>row</span>
        </Form.Body>
      </Form>,
    )
    const body = document.querySelector(".lq-form-body") as HTMLElement
    const header = document.querySelector(".lq-form-header") as HTMLElement
    const labelledby = body.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(header.id).toBe(labelledby)
  })

  it("Footer immediately after a Body describes it via aria-describedby", () => {
    render(
      <Form>
        <Form.Body>
          <span>row</span>
        </Form.Body>
        <Form.Footer>Note</Form.Footer>
      </Form>,
    )
    const body = document.querySelector(".lq-form-body") as HTMLElement
    const footer = document.querySelector(".lq-form-footer") as HTMLElement
    const describedby = body.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    expect(footer.id).toBe(describedby)
  })

  it("Header + Body + Footer wires both aria attributes on the same Body", () => {
    render(
      <Form>
        <Form.Header>Profile</Form.Header>
        <Form.Body>
          <span>row</span>
        </Form.Body>
        <Form.Footer>Note</Form.Footer>
      </Form>,
    )
    const body = document.querySelector(".lq-form-body") as HTMLElement
    const header = document.querySelector(".lq-form-header") as HTMLElement
    const footer = document.querySelector(".lq-form-footer") as HTMLElement
    expect(body.getAttribute("aria-labelledby")).toBe(header.id)
    expect(body.getAttribute("aria-describedby")).toBe(footer.id)
  })

  it("a Body with no adjacent Header/Footer carries neither aria attribute", () => {
    render(
      <Form>
        <Form.Body>
          <span>row</span>
        </Form.Body>
      </Form>,
    )
    const body = document.querySelector(".lq-form-body") as HTMLElement
    expect(body).not.toHaveAttribute("aria-labelledby")
    expect(body).not.toHaveAttribute("aria-describedby")
  })

  it("two Header/Body pairs associate each Header with its own following Body", () => {
    render(
      <Form>
        <Form.Header>Profile</Form.Header>
        <Form.Body>
          <span>a</span>
        </Form.Body>
        <Form.Header>Preferences</Form.Header>
        <Form.Body>
          <span>b</span>
        </Form.Body>
      </Form>,
    )
    const bodies = document.querySelectorAll(".lq-form-body")
    const headers = document.querySelectorAll(".lq-form-header")
    expect((bodies[0] as HTMLElement).getAttribute("aria-labelledby")).toBe((headers[0] as HTMLElement).id)
    expect((bodies[1] as HTMLElement).getAttribute("aria-labelledby")).toBe((headers[1] as HTMLElement).id)
    expect((headers[0] as HTMLElement).id).not.toBe((headers[1] as HTMLElement).id)
  })

  it("has no blocking axe violations for a Header + Body + Footer group", async () => {
    const { container } = render(
      <Form>
        <Form.Header>Profile</Form.Header>
        <Form.Body>
          <span>row</span>
        </Form.Body>
        <Form.Footer>Note</Form.Footer>
      </Form>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("Form.Header / Form.Footer are reachable as compound accessors", () => {
    expect(typeof Form.Header).toBe("function")
    expect(typeof Form.Footer).toBe("function")
  })
})
