/**
 * Failing-first unit suite for the Panel component (LQ-754).
 *
 * Tests are derived from spec.md: the `role="group"` glass container with
 * conditional `aria-labelledby` (present only when `label` is a renderable
 * node, absent for `label-less` — including the non-renderable values
 * `false`/`null`/`true`/`""`, audit §7), the `label-string` / `label-node` /
 * `label-less` shapes (a string routes through `TextLabel` at
 * `variant="headline"` `weight="semibold"` `color="secondary"`, overridable
 * per-instance via `labelProps` spread last (ADR-0028 charter §2), a
 * `ReactNode` passes through unwrapped and unaffected by `labelProps`), and —
 * the axis that distinguishes Panel from its opaque sibling `GroupBox` — the
 * LIVE glass seam: Panel APPLIES `lq-glass` and the engine's `data-glass-*`
 * output on its root every render, with `material` (all three tiers) and
 * `perf` forwarded straight through as public knobs — `PresentationalProps`
 * being the only base permitted to carry them.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probes (ADR-0002):
 *   - change the `aria-labelledby` condition in panel.tsx from
 *     `hasLabel ? labelId : undefined` to always `labelId` (unconditional)
 *     — the "label-less: no aria-labelledby" test goes red.
 *   - drop `{...glassAttrs}` from the root (the GroupBox posture, where the
 *     engine seam is called but never applied) — every assertion in the
 *     "glass seam" block goes red. This is the single most important probe
 *     here: it is the entire reason Panel exists apart from GroupBox.
 *   - weaken the renderable-node presence guard to `label !== undefined`
 *     — the `label` false-value presence-bug tests go red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, expectTypeOf, beforeEach, afterEach)
 */

import { readFileSync } from "node:fs"
import { join } from "node:path"
/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import type { Ref } from "react"
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, it } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Panel, type PanelProps } from "./panel"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Anatomy & accessible-name wiring (spec ## Accessibility, ## Anatomy,
//    Acceptance criteria #6)
// ---------------------------------------------------------------------------
describe("Panel — anatomy & accessibility", () => {
  it("renders role=group", () => {
    render(<Panel label="Account">content</Panel>)
    expect(screen.getByRole("group")).toBeInTheDocument()
  })

  it("label-string: wires aria-labelledby to the label element's id", () => {
    render(<Panel label="Account">content</Panel>)
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    const labelEl = document.getElementById(labelledby as string)
    expect(labelEl).toHaveClass("lq-panel-label")
    expect(labelEl).toHaveTextContent("Account")
  })

  it("label-less: renders no label region and no aria-labelledby", () => {
    render(<Panel>content</Panel>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-panel-label")).not.toBeInTheDocument()
  })

  it("label-less: carries no aria-label either — an intentionally unnamed group", () => {
    render(<Panel>content</Panel>)
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-label")
  })

  // -------------------------------------------------------------------------
  // Presence guard (audit §7): `label={false}`, `label={null}`,
  // `label={true}`, and `label=""` must all be treated identically to an
  // omitted `label` — no rendered-but-empty label region, no dangling
  // `aria-labelledby` (spec ## Anatomy item 1, Acceptance criteria #6).
  // -------------------------------------------------------------------------
  it("label={false}: renders no label region and no aria-labelledby", () => {
    render(<Panel label={false}>content</Panel>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-panel-label")).not.toBeInTheDocument()
  })

  it("label={null}: renders no label region and no aria-labelledby", () => {
    render(<Panel label={null}>content</Panel>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-panel-label")).not.toBeInTheDocument()
  })

  it("label={true}: renders no label region and no aria-labelledby", () => {
    render(<Panel label={true}>content</Panel>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-panel-label")).not.toBeInTheDocument()
  })

  it('label="": renders no label region and no aria-labelledby', () => {
    render(<Panel label="">content</Panel>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-panel-label")).not.toBeInTheDocument()
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(<Panel label="Account">content</Panel>)
    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex")
  })

  it("renders children verbatim inside the content region", () => {
    render(
      <Panel label="Account">
        <span data-testid="child">hello</span>
      </Panel>,
    )
    const content = document.querySelector(".lq-panel-content") as HTMLElement
    expect(content).toBeInTheDocument()
    expect(content.querySelector('[data-testid="child"]')).toBeInTheDocument()
  })

  it("children role: content — an arbitrary mixed-node tree is not restructured or wrapped", () => {
    render(
      <Panel label="Account">
        <span data-testid="a">first</span>
        {"a bare text node"}
        <div data-testid="b">
          <em data-testid="c">nested</em>
        </div>
      </Panel>,
    )
    const content = document.querySelector(".lq-panel-content") as HTMLElement
    expect(content).toBeInTheDocument()
    // Verbatim children in original order, no extra wrapper injected around any of them.
    expect(content.children).toHaveLength(2)
    expect(content.children[0]).toHaveAttribute("data-testid", "a")
    expect(content.children[1]).toHaveAttribute("data-testid", "b")
    expect(content).toHaveTextContent("firsta bare text node")
    expect(content.querySelector('[data-testid="c"]')).toBeInTheDocument()
  })

  it("label precedes content in DOM order (fixed vertical order, spec ## Anatomy)", () => {
    render(<Panel label="Account">body</Panel>)
    const group = screen.getByRole("group")
    const label = group.querySelector(".lq-panel-label") as HTMLElement
    const content = group.querySelector(".lq-panel-content") as HTMLElement
    expect(label.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it("mounts no portal — an inline flow surface, not an overlay", () => {
    const { container } = render(<Panel label="Account">content</Panel>)
    // The group lives inside the render container itself, not relocated to body.
    expect(container.querySelector('[role="group"]')).toBe(screen.getByRole("group"))
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Panel label="Account">content</Panel>)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Label shape — string vs. composite ReactNode vs. omitted (spec
//    ## Variants, ## States, Acceptance criteria #8)
// ---------------------------------------------------------------------------
describe("Panel — label shape", () => {
  it("label-string: renders through Text, variant=headline weight=semibold color=secondary", () => {
    render(<Panel label="Account">content</Panel>)
    const text = screen.getByText("Account")
    expect(text).toHaveClass("lq-text")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-weight", "semibold")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("label-node: renders a composite ReactNode label unwrapped (caller owns typography/icon)", () => {
    render(
      <Panel
        label={
          <>
            <Icon name="doc-text" />
            Terms
          </>
        }
      >
        content
      </Panel>,
    )
    const group = screen.getByRole("group")
    expect(group.querySelector("svg")).toBeInTheDocument()
    expect(screen.getByText("Terms")).toBeInTheDocument()
  })

  it("label-node: the label element's id still drives aria-labelledby", () => {
    render(
      <Panel
        label={
          <>
            <Icon name="doc-text" />
            Terms
          </>
        }
      >
        content
      </Panel>,
    )
    const group = screen.getByRole("group")
    const labelledby = group.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Terms")
  })
})

// ---------------------------------------------------------------------------
// 2b. labelProps seam (charter §2, ADR-0028) — per-instance typography
//    override on the string-`label` path, spread last so an explicit
//    consumer value wins over the computed default.
// ---------------------------------------------------------------------------
describe("Panel — labelProps seam", () => {
  it("default (no labelProps): variant=headline weight=semibold color=secondary", () => {
    render(<Panel label="Account">content</Panel>)
    const text = screen.getByText("Account")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-weight", "semibold")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("labelProps={{ weight: 'bold' }} overrides the semibold default", () => {
    render(
      <Panel label="Account" labelProps={{ weight: "bold" }}>
        content
      </Panel>,
    )
    expect(screen.getByText("Account")).toHaveAttribute("data-weight", "bold")
  })

  it("labelProps={{ color: 'primary' }} overrides the secondary default (spread last)", () => {
    render(
      <Panel label="Account" labelProps={{ color: "primary" }}>
        content
      </Panel>,
    )
    expect(screen.getByText("Account")).toHaveAttribute("data-color", "primary")
  })

  it("labelProps has no effect on a ReactNode label — no extra .lq-text wrapper injected", () => {
    render(
      <Panel
        label={
          <>
            <Icon name="doc-text" />
            Terms
          </>
        }
        labelProps={{ weight: "bold" }}
      >
        content
      </Panel>,
    )
    const group = screen.getByRole("group")
    expect(group.querySelectorAll(".lq-text")).toHaveLength(0)
    expect(screen.getByText("Terms")).toBeInTheDocument()
  })

  it("type contract: labelProps accepts only the LabelProps Pick keys (type-only)", () => {
    // @ts-expect-error — `className` is not part of the LabelProps Pick shape.
    const badClassName: PanelProps["labelProps"] = { className: "nope" }
    expect(badClassName).toBeDefined()
    // @ts-expect-error — `children` is not part of the LabelProps Pick shape.
    const badChildren: PanelProps["labelProps"] = { children: "nope" }
    expect(badChildren).toBeDefined()
    // @ts-expect-error — `as` is not part of the LabelProps Pick shape.
    const badAs: PanelProps["labelProps"] = { as: "span" }
    expect(badAs).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 3. Glass seam — the axis that distinguishes Panel from GroupBox. Panel
//    APPLIES the engine's output (spec ## Anatomy, ## Tokens § Glass,
//    Acceptance criteria #7). GroupBox's own suite asserts the exact inverse.
// ---------------------------------------------------------------------------
describe("Panel — glass seam (live, unlike GroupBox)", () => {
  it("applies the lq-glass class on the role=group root", () => {
    render(<Panel label="Account">content</Panel>)
    expect(screen.getByRole("group")).toHaveClass("lq-glass")
  })

  it("stamps the engine's data-glass-* output on the root", () => {
    render(<Panel label="Account">content</Panel>)
    const group = screen.getByRole("group")
    expect(group).toHaveAttribute("data-glass-material")
    expect(group).toHaveAttribute("data-glass-perf")
    expect(group).toHaveAttribute("data-glass-backdrop")
    expect(group).toHaveAttribute("data-glass-shape")
  })

  it("omitting material resolves the engine default (regular, absent a <Material> provider)", () => {
    render(<Panel label="Account">content</Panel>)
    expect(screen.getByRole("group")).toHaveAttribute("data-glass-material", "regular")
  })

  it.each(["frosted", "regular", "clear"] as const)(
    'material="%s" resolves the matching engine glass tier',
    (material) => {
      render(
        <Panel label="Account" material={material}>
          content
        </Panel>,
      )
      expect(screen.getByRole("group")).toHaveAttribute("data-glass-material", material)
    },
  )

  it("forwards perf to the engine as data-glass-perf", () => {
    render(
      <Panel label="Account" perf="high">
        content
      </Panel>,
    )
    expect(screen.getByRole("group")).toHaveAttribute("data-glass-perf", "high")
  })

  it("omitting perf resolves the engine default (low, absent a <Backdrop> provider)", () => {
    render(<Panel label="Account">content</Panel>)
    expect(screen.getByRole("group")).toHaveAttribute("data-glass-perf", "low")
  })

  it("writes the engine's --lq-glass-* custom properties onto the root", () => {
    render(<Panel label="Account">content</Panel>)
    const group = screen.getByRole("group") as HTMLElement
    // The engine's STANDARD_SURFACE_VARS land via the spread `style` — the one
    // sanctioned inline-style carve-out (ADR-0003); the component itself
    // writes no literal style attribute.
    expect(group.getAttribute("style")).toContain("--lq-glass-")
  })

  it("nested Panels each mount their own independent glass surface (glass-on-glass)", () => {
    render(
      <Panel label="Storage">
        <Panel>inner</Panel>
      </Panel>,
    )
    const groups = screen.getAllByRole("group")
    expect(groups).toHaveLength(2)
    for (const group of groups) expect(group).toHaveClass("lq-glass")
    expect(groups[0]?.contains(groups[1] as Node)).toBe(true)
    // No fill-elevation ladder: the nested instance is not stepped by a
    // depth prop or data-attribute (spec ## Out of scope § two-tier nesting).
    expect(groups[1]).not.toHaveAttribute("data-depth")
  })
})

// ---------------------------------------------------------------------------
// 4. Tokens — the component's own geometry rules exist and declare no
//    vestigial checker-only anchors (spec ## Tokens).
// ---------------------------------------------------------------------------
describe("Panel — token surface", () => {
  it("declares the pad/label-gap geometry tokens and the 22 radius", () => {
    // jsdom applies no stylesheet, so — mirroring group-box's suite — assert
    // the source rule directly.
    const css = readFileSync(join(import.meta.dirname, "..", "..", "styles.css"), "utf8")
    const rootRule = css.match(/\.lq-panel\s*\{[^}]*\}/)?.[0] ?? ""
    expect(rootRule, "root .lq-panel rule not found").not.toBe("")
    expect(rootRule).toContain("--lq-panel-pad")
    expect(rootRule).toContain("--lq-panel-label-gap")
    expect(rootRule).toContain("--lq-radius-22")
  })

  it("paints no opaque grouped-background fill — that is GroupBox's posture", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "..", "styles.css"), "utf8")
    const rootRule = css.match(/\.lq-panel\s*\{[^}]*\}/)?.[0] ?? ""
    expect(rootRule).not.toContain("--lq-color-bg-secondary")
    expect(rootRule).not.toContain("background-color")
  })

  it("declares no vestigial checker-only track/thumb tokens (audit §6.8/§16.5)", () => {
    // Panel is static and non-interactive — no moving thumb/track, so it is
    // correctly excluded from padding_symmetry's MOVING_THUMB_REGISTRY and
    // must never declare fake track-h/thumb-h anchors.
    const css = readFileSync(join(import.meta.dirname, "..", "..", "styles.css"), "utf8")
    expect(css).not.toContain("--lq-panel-track-h")
    expect(css).not.toContain("--lq-panel-thumb-h")
    expect(css).not.toContain("--lq-panel-hpad")
  })
})

// ---------------------------------------------------------------------------
// 5. className composition, id & ref forwarding (Acceptance criteria #9)
// ---------------------------------------------------------------------------
describe("Panel — className, id & ref", () => {
  it("applies the lq-panel class and no literal 'undefined'", () => {
    render(<Panel label="Account">content</Panel>)
    const el = screen.getByRole("group")
    expect(el.className).toContain("lq-panel")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("leads the class list with lq-panel, keeping the surface targetable", () => {
    render(<Panel label="Account">content</Panel>)
    expect(screen.getByRole("group").className.split(/\s+/)[0]).toBe("lq-panel")
  })

  it("forwards a consumer className alongside the glass class", () => {
    render(
      <Panel label="Account" className="custom-panel">
        content
      </Panel>,
    )
    const classes = screen.getByRole("group").className.split(/\s+/)
    expect(classes).toContain("lq-panel")
    expect(classes).toContain("lq-glass")
    expect(classes).toContain("custom-panel")
  })

  it("forwards a consumer id to the root (no inherited prop silently discarded)", () => {
    render(
      <Panel label="Account" id="billing">
        content
      </Panel>,
    )
    expect(screen.getByRole("group")).toHaveAttribute("id", "billing")
  })

  it("forwards an object ref typed HTMLDivElement to the role=group glass root", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Panel label="Account" ref={ref}>
        content
      </Panel>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-panel")
    expect(ref.current).toBe(screen.getByRole("group"))
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Panel
        label="Account"
        ref={(n) => {
          node = n
        }}
      >
        content
      </Panel>,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})

// ---------------------------------------------------------------------------
// 6. Type contracts (charter §4, §8) — compile-time, enforced by
//    `pnpm run typecheck` (tsc --noEmit). `expectTypeOf` assertions run as
//    harmless no-ops under `vitest run`; a `@ts-expect-error` line fails
//    typecheck if the guarded error stops occurring (the contract regressed).
// ---------------------------------------------------------------------------
describe("Panel — type contracts", () => {
  it("ref is narrowed to Ref<HTMLDivElement>", () => {
    expectTypeOf<PanelProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })

  it("rejects a ref typed to a different element (type-only)", () => {
    // @ts-expect-error — `Ref<HTMLSpanElement>` is not assignable to `Ref<HTMLDivElement>`.
    const bad: PanelProps = { ref: createRef<HTMLSpanElement>(), children: "content" }
    expect(bad).toBeDefined()
  })

  it("exposes material/perf — the presentational base's public glass knobs", () => {
    expectTypeOf<PanelProps>().toHaveProperty("material")
    expectTypeOf<PanelProps>().toHaveProperty("perf")
  })

  it("exposes no tint/size/value — not tintable, not sizable, not controlled", () => {
    expectTypeOf<PanelProps>().not.toHaveProperty("tint")
    expectTypeOf<PanelProps>().not.toHaveProperty("size")
    expectTypeOf<PanelProps>().not.toHaveProperty("value")
    expectTypeOf<PanelProps>().not.toHaveProperty("defaultValue")
    expectTypeOf<PanelProps>().not.toHaveProperty("onChange")
    expectTypeOf<PanelProps>().not.toHaveProperty("items")
    expectTypeOf<PanelProps>().not.toHaveProperty("asChild")
  })
})

// ---------------------------------------------------------------------------
// 7. Purity — re-rendering with identical props mutates no state (Panel is a
//    pure function of props; no controlled-state machine, spec ## Interaction).
// ---------------------------------------------------------------------------
describe("Panel — purity (no internal state)", () => {
  it("re-rendering with identical props yields an identical DOM shape", () => {
    const { container, rerender } = render(<Panel label="Account">content</Panel>)
    const before = container.innerHTML
    rerender(<Panel label="Account">content</Panel>)
    expect(container.innerHTML).toBe(before)
  })

  it("a material swap is prop-driven with no transition state retained", () => {
    const { rerender } = render(
      <Panel label="Account" material="frosted">
        content
      </Panel>,
    )
    expect(screen.getByRole("group")).toHaveAttribute("data-glass-material", "frosted")
    rerender(
      <Panel label="Account" material="clear">
        content
      </Panel>,
    )
    expect(screen.getByRole("group")).toHaveAttribute("data-glass-material", "clear")
  })

  it("the label-shape and material axes move independently (orthogonal)", () => {
    const { rerender } = render(
      <Panel label="Account" material="clear">
        content
      </Panel>,
    )
    rerender(<Panel material="clear">content</Panel>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(group).toHaveAttribute("data-glass-material", "clear")
  })
})

// ---------------------------------------------------------------------------
// 8. StrictMode teardown (§8 effect/transient-state contract — the
//    `useGlass` seam double-invokes under StrictMode)
// ---------------------------------------------------------------------------
describe("Panel — StrictMode", () => {
  it("renders exactly one group under StrictMode and tears down cleanly on unmount", () => {
    const { unmount } = render(
      <StrictMode>
        <Panel label="Account">content</Panel>
      </StrictMode>,
    )
    expect(screen.getAllByRole("group")).toHaveLength(1)
    expect(() => unmount()).not.toThrow()
    expect(screen.queryByRole("group")).not.toBeInTheDocument()
  })

  it("re-renders stably under StrictMode with no duplicated nodes", () => {
    const { rerender } = render(
      <StrictMode>
        <Panel label="Account">content</Panel>
      </StrictMode>,
    )
    rerender(
      <StrictMode>
        <Panel label="Storage">content</Panel>
      </StrictMode>,
    )
    expect(screen.getAllByRole("group")).toHaveLength(1)
    expect(screen.getByText("Storage")).toBeInTheDocument()
  })
})
