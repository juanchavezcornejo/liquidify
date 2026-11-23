/**
 * Failing-first unit suite for the EmptyState component.
 *
 * Tests are derived from spec.md: the flat `title`/`description`/`icon`/
 * `children` prop surface, the content-shape States (`described`,
 * `actionable`, `minimal`, `search`), the `role="region"` accessibility wiring
 * (`aria-labelledby` → title, `aria-describedby` → description), decorative-icon
 * `aria-hidden`, the three-group layout order (icon → body → children), ref
 * forwarding to the `<section>` root, and — per the Phase 3 charter migration
 * — that EmptyState does NOT participate in the glass engine at all (no
 * `useGlass` call).
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the slot-presence guards in
 * empty-state.tsx (the `!= null` checks for `description`/`icon`/`children`)
 * back to `!== undefined` — the "shared presence idiom" `null`-input tests
 * below go red (a `description={null}`/`icon={null}`/`children={null}` slot
 * renders again, and `aria-describedby` reappears for `description={null}`).
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach, vi)
 */

/// <reference types="@testing-library/jest-dom" />
import { useGlass } from "@liquidify/glass"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, StrictMode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { EmptyState } from "./empty-state"

describe("EmptyState — semantic title level", () => {
  it.each(["h2", "h3", "h4"] as const)("names its region from the %s title", (headingAs) => {
    render(<EmptyState title="No results" headingAs={headingAs} />)
    const title = screen.getByRole("heading", { level: Number(headingAs.slice(1)), name: "No results" })
    expect(title).toHaveClass("lq-empty-state-title")
    expect(screen.getByRole("region", { name: "No results" })).toHaveAttribute("aria-labelledby", title.id)
  })
})

// Spy on the real useGlass so the "does not call the glass engine" test can
// assert zero invocations without stubbing away its actual behaviour for any
// other component under test in the same file.
vi.mock("@liquidify/glass", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@liquidify/glass")>()
  return { ...actual, useGlass: vi.fn(actual.useGlass) }
})

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
  vi.mocked(useGlass).mockClear()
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

  it("the ref node is the same element getByRole('region') returns (charter §4 truthful ref)", () => {
    const ref = createRef<HTMLElement>()
    render(<EmptyState title="x" ref={ref} />)
    expect(ref.current).toBe(screen.getByRole("region"))
  })
})

// ---------------------------------------------------------------------------
// 6. Phase 3 charter migration — glass engine (obligatory-discarded-useglass)
// ---------------------------------------------------------------------------
describe("EmptyState — glass engine (Phase 3)", () => {
  it("never calls the glass engine seam (useGlass) — no engine lifecycle participation", () => {
    render(<EmptyState title="x" />)
    expect(useGlass).not.toHaveBeenCalled()
  })

  it("writes no data-glass-* attribute", () => {
    render(<EmptyState title="x" />)
    const region = screen.getByRole("region")
    expect(region).not.toHaveAttribute("data-glass-material")
    expect(region).not.toHaveAttribute("data-glass-perf")
  })
})

// ---------------------------------------------------------------------------
// 7. Phase 3 charter migration — shared presence idiom (`!= null`)
// ---------------------------------------------------------------------------
describe("EmptyState — shared presence idiom (null vs. undefined)", () => {
  it("description={null} renders no description node and omits aria-describedby", () => {
    render(<EmptyState title="No Bookmarks" description={null} />)
    expect(document.querySelector(".lq-empty-state-description")).not.toBeInTheDocument()
    expect(screen.getByRole("region")).not.toHaveAttribute("aria-describedby")
  })

  it("icon={null} renders no icon wrapper", () => {
    render(<EmptyState title="No Bookmarks" icon={null} />)
    expect(document.querySelector(".lq-empty-state-icon")).not.toBeInTheDocument()
  })

  it("children={null} renders no actions group", () => {
    render(<EmptyState title="No Bookmarks">{null}</EmptyState>)
    expect(document.querySelector(".lq-empty-state-actions")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 8. Phase 3 charter migration — no live region ("search" is a composed state)
// ---------------------------------------------------------------------------
describe("EmptyState — no live region (stale-css-comment lock)", () => {
  it('renders no role="status" and no .lq-empty-state-status node for the "search" composition', () => {
    render(
      <EmptyState
        title={'No Results for "parrot"'}
        icon={<Icon name="search" />}
        description="Check the spelling or try a new search."
      />,
    )
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(document.querySelector(".lq-empty-state-status")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. Section 8/9 contracts — controlled matrix N/A, callback truth, teardown
// ---------------------------------------------------------------------------
describe("EmptyState — controlled matrix (N/A, asserted-absent)", () => {
  it("type-rejects value/onChange (@ts-expect-error) — no controlled/uncontrolled axis", () => {
    render(
      // @ts-expect-error — EmptyState exposes no value/onChange; it is not a controlled component.
      <EmptyState title="x" value="y" onChange={() => {}} />,
    )
  })

  it("a prop-driven re-render fully re-derives with no stale frame (described → search)", () => {
    const { rerender } = render(<EmptyState title="No Bookmarks" description="Bookmarked pages will appear here." />)
    expect(screen.getByText("No Bookmarks")).toBeInTheDocument()

    rerender(
      <EmptyState
        title={'No Results for "parrot"'}
        icon={<Icon name="search" />}
        description="Check the spelling or try a new search."
      />,
    )
    expect(screen.queryByText("No Bookmarks")).not.toBeInTheDocument()
    expect(screen.getByText('No Results for "parrot"')).toBeInTheDocument()
    expect(document.querySelector('[data-icon="search"]')).toBeInTheDocument()
  })
})

describe("EmptyState — callback truth", () => {
  it("a caller onClick placed in children fires exactly once per click, untouched by EmptyState", async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(
      <EmptyState title="No Network">
        <button type="button" onClick={onClick}>
          Retry
        </button>
      </EmptyState>,
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe("EmptyState — effect/teardown (StrictMode)", () => {
  it("renders identical DOM under StrictMode double-invocation and leaves no residual node after unmount", () => {
    const { unmount, container } = render(
      <StrictMode>
        <EmptyState
          title="No Bookmarks"
          icon={<Icon name="bookmark" />}
          description="Bookmarked pages will appear here."
        >
          <button type="button">Retry</button>
        </EmptyState>
      </StrictMode>,
    )
    expect(screen.getByRole("region")).toBeInTheDocument()
    expect(container.querySelectorAll(".lq-empty-state")).toHaveLength(1)

    unmount()
    expect(container.querySelectorAll(".lq-empty-state")).toHaveLength(0)
    expect(document.body.querySelector(".lq-empty-state")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. Section 9 scenarios — SSR
// ---------------------------------------------------------------------------
describe("EmptyState — SSR", () => {
  it("renderToStaticMarkup does not throw and emits an h2 title with matching aria-labelledby/aria-describedby ids", () => {
    const markup = renderToStaticMarkup(
      <EmptyState
        title="No Bookmarks"
        icon={<Icon name="bookmark" />}
        description="Bookmarked pages will appear here."
      />,
    )
    expect(markup).toContain("<h2")
    const labelledbyMatch = markup.match(/aria-labelledby="([^"]+)"/)
    const describedbyMatch = markup.match(/aria-describedby="([^"]+)"/)
    expect(labelledbyMatch).not.toBeNull()
    expect(describedbyMatch).not.toBeNull()
    expect(markup).toContain(`id="${labelledbyMatch?.[1]}"`)
    expect(markup).toContain(`id="${describedbyMatch?.[1]}"`)
  })
})
