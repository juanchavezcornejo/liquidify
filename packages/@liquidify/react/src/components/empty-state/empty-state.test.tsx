/**
 * Failing-first unit suite for the EmptyState component.
 *
 * Tests are derived from spec.md: the flat `title`/`description`/`icon`/
 * `children` prop surface, the content-shape States (`described`,
 * `actionable`, `minimal`, `search`), the `role="region"` accessibility wiring
 * (`aria-labelledby` → title, `aria-describedby` → description), decorative-icon
 * `aria-hidden`, the three-group layout order (icon → body → children), ref
 * forwarding to the `<section>` root, and the inert glass seam (EmptyState
 * participates in the engine lifecycle but renders no `lq-glass` surface).
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `hasDescription` guard in
 * empty-state.tsx so `aria-describedby` is written even when `description`
 * is `undefined` — the "omits aria-describedby when no description is
 * supplied" test goes red.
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
import { EmptyState } from "./empty-state"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Rendering & anatomy
// ---------------------------------------------------------------------------
describe("EmptyState — rendering & anatomy", () => {
  it("renders a <section> root with role=region", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(screen.getByRole("region")).toBeInTheDocument()
    expect(screen.getByRole("region").tagName).toBe("SECTION")
  })

  it("renders the title", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(screen.getByText("No Bookmarks")).toBeInTheDocument()
  })

  it("renders the title as a heading-level element (h2, v1)", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(screen.getByText("No Bookmarks").tagName).toBe("H2")
  })

  it("renders an optional description", () => {
    render(<EmptyState title="No Bookmarks" description="Bookmarked pages will appear here." />)
    expect(screen.getByText("Bookmarked pages will appear here.")).toBeInTheDocument()
  })

  it("omits the description node when none is supplied", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(document.querySelector(".lq-empty-state-description")).not.toBeInTheDocument()
  })

  it("wraps title and description in a body group", () => {
    render(<EmptyState title="No Bookmarks" description="Bookmarked pages will appear here." />)
    const body = document.querySelector(".lq-empty-state-body")
    expect(body).toBeInTheDocument()
    expect(body).toContainElement(screen.getByText("No Bookmarks"))
    expect(body).toContainElement(screen.getByText("Bookmarked pages will appear here."))
  })

  it("renders a caller-supplied icon", () => {
    render(<EmptyState title="No Bookmarks" icon={<Icon name="bookmark" />} />)
    expect(document.querySelector('[data-icon="bookmark"]')).toBeInTheDocument()
  })

  it("omits the icon wrapper when no icon is supplied", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(document.querySelector(".lq-empty-state-icon")).not.toBeInTheDocument()
  })

  it("renders children (recovery actions) inside the actions group", () => {
    render(
      <EmptyState title="No Network">
        <button type="button">Retry</button>
      </EmptyState>,
    )
    const action = screen.getByRole("button", { name: "Retry" })
    expect(action).toBeInTheDocument()
    expect(action.closest(".lq-empty-state-actions")).toBeInTheDocument()
  })

  it("omits the actions group when no children are supplied", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(document.querySelector(".lq-empty-state-actions")).not.toBeInTheDocument()
  })

  it("renders icon → body → children in DOM order", () => {
    render(
      <EmptyState title="No Bookmarks" icon={<Icon name="bookmark" />} description="Bookmarked pages will appear here.">
        <button type="button">Add a bookmark</button>
      </EmptyState>,
    )
    const region = screen.getByRole("region")
    const order = Array.from(region.children).map((el) => el.className)
    expect(order).toEqual(["lq-empty-state-icon", "lq-empty-state-body", "lq-empty-state-actions"])
  })
})

// ---------------------------------------------------------------------------
// 2. States (spec ## States)
// ---------------------------------------------------------------------------
describe("EmptyState — states", () => {
  it("described: description present, children absent → region labelled by the title", () => {
    render(<EmptyState title="No Bookmarks" description="Bookmarked pages will appear here." />)
    const region = screen.getByRole("region")
    const title = screen.getByText("No Bookmarks")
    expect(region).toHaveAttribute("aria-labelledby", title.id)
    expect(region.querySelector(".lq-empty-state-actions")).not.toBeInTheDocument()
  })

  it("actionable: description and children both present, focusable in source order", () => {
    render(
      <EmptyState title="No Network" description="Check your connection.">
        <button type="button">Retry</button>
        <button type="button">Open Settings</button>
      </EmptyState>,
    )
    const buttons = screen.getAllByRole("button")
    expect(buttons.map((b) => b.textContent)).toEqual(["Retry", "Open Settings"])
  })

  it("minimal: description and children both absent — icon + title only", () => {
    render(<EmptyState title="No Bookmarks" icon={<Icon name="bookmark" />} />)
    const region = screen.getByRole("region")
    expect(region.querySelector(".lq-empty-state-description")).not.toBeInTheDocument()
    expect(region.querySelector(".lq-empty-state-actions")).not.toBeInTheDocument()
    expect(screen.getByText("No Bookmarks")).toBeInTheDocument()
  })

  it("search: an author-supplied query-bearing title echoes the query", () => {
    render(
      <EmptyState
        title={'No Results for "parrot"'}
        icon={<Icon name="search" />}
        description="Check the spelling or try a new search."
      />,
    )
    expect(screen.getByText('No Results for "parrot"')).toBeInTheDocument()
    expect(document.querySelector('[data-icon="search"]')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Accessibility
// ---------------------------------------------------------------------------
describe("EmptyState — accessibility", () => {
  it("role=region with aria-labelledby referencing the title id", () => {
    render(<EmptyState title="No Bookmarks" />)
    const region = screen.getByRole("region")
    const title = screen.getByText("No Bookmarks")
    expect(title.id).toBeTruthy()
    expect(region).toHaveAttribute("aria-labelledby", title.id)
  })

  it("aria-describedby references the description id when present", () => {
    render(<EmptyState title="No Bookmarks" description="Bookmarked pages will appear here." />)
    const region = screen.getByRole("region")
    const description = screen.getByText("Bookmarked pages will appear here.")
    expect(description.id).toBeTruthy()
    expect(region).toHaveAttribute("aria-describedby", description.id)
  })

  it("omits aria-describedby when no description is supplied", () => {
    render(<EmptyState title="No Bookmarks" />)
    expect(screen.getByRole("region")).not.toHaveAttribute("aria-describedby")
  })

  it("never renders role=alert (an empty state is not an error)", () => {
    render(<EmptyState title="No Results" />)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("caller-supplied icon is always aria-hidden, regardless of the node's own attributes", () => {
    render(<EmptyState title="No Bookmarks" icon={<Icon name="bookmark" aria-label="Bookmark" />} />)
    const wrapper = document.querySelector('[data-icon="bookmark"]')?.closest(".lq-empty-state-icon")
    expect(wrapper).toHaveAttribute("aria-hidden", "true")
  })

  it("children render outside the labelling/description text nodes", () => {
    render(
      <EmptyState title="No Bookmarks" description="Bookmarked pages will appear here.">
        <button type="button">Add a bookmark</button>
      </EmptyState>,
    )
    const body = document.querySelector(".lq-empty-state-body")
    const action = screen.getByRole("button", { name: "Add a bookmark" })
    expect(body).not.toContainElement(action)
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <EmptyState title="No Bookmarks" icon={<Icon name="bookmark" />} description="Bookmarked pages will appear here.">
        <button type="button">Add a bookmark</button>
      </EmptyState>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 4. className composition & inert glass seam
// ---------------------------------------------------------------------------
describe("EmptyState — className & glass seam", () => {
  it("applies the lq-empty-state class and no literal 'undefined'", () => {
    render(<EmptyState title="x" />)
    const el = screen.getByRole("region")
    expect(el.className).toContain("lq-empty-state")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<EmptyState title="x" className="custom-empty" />)
    const classes = screen.getByRole("region").className.split(/\s+/)
    expect(classes).toContain("lq-empty-state")
    expect(classes).toContain("custom-empty")
  })

  it("renders no glass surface — never applies the lq-glass class", () => {
    render(<EmptyState title="x" />)
    expect(screen.getByRole("region")).not.toHaveClass("lq-glass")
  })
})

// ---------------------------------------------------------------------------
// 5. ref forwarding
// ---------------------------------------------------------------------------
describe("EmptyState — ref", () => {
  it("forwards a ref to the rendered <section> root", () => {
    const ref = createRef<HTMLElement>()
    render(<EmptyState title="x" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("SECTION")
    expect(ref.current).toHaveClass("lq-empty-state")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <EmptyState
        title="x"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLElement)
    expect((node as HTMLElement | null)?.tagName).toBe("SECTION")
  })
})
