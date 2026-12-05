/**
 * Failing-first unit suite for the GroupBox component (LQ-tbd).
 *
 * Tests are derived from spec.md: the `role="group"` container with
 * conditional `aria-labelledby` (present only when `label` is a renderable
 * node, absent for `label-less` — including the non-renderable values
 * `false`/`null`/`true`/`""`, audit §7), the `label-string` / `label-node` /
 * `label-less` shapes (a string routes through `TextLabel` at
 * `variant="headline"` `weight="semibold"` `color="secondary"`, overridable
 * per-instance via `labelProps` spread last (ADR-0028 charter §2), a
 * `ReactNode` passes through unwrapped and unaffected by `labelProps`), the
 * `top-level` / `nested` fill-elevation axis resolved structurally via the
 * `.lq-group-box .lq-group-box` descendant selector (no prop), the inert
 * glass seam (GroupBox participates in the engine lifecycle via `useGlass()`
 * but never applies `lq-glass`), `ref` narrowed to `Ref<HTMLDivElement>`
 * (charter §4) truthfully targeting the `role="group"` root, and className
 * composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probes (ADR-0002):
 *   - change the `aria-labelledby` condition in group-box.tsx from
 *     `hasLabel ? labelId : undefined` to always `labelId` (unconditional)
 *     — the "label-less: no aria-labelledby" test goes red.
 *   - revert the renderable-node presence guard back to `label !== undefined`
 *     — the `label` false-value presence-bug test (§ label shape) goes red.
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
import { GroupBox, type GroupBoxProps } from "./group-box"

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

  // -------------------------------------------------------------------------
  // Presence-bug fix (audit §7 CONFIRMED / spec-drift): `label={false}`,
  // `label={null}`, `label={true}`, and `label=""` must all be treated
  // identically to an omitted `label` — no rendered-but-empty label region,
  // no dangling `aria-labelledby`. Red against the prior `label !== undefined`
  // presence check (mutation probe).
  // -------------------------------------------------------------------------
  it("label={false}: renders no label region and no aria-labelledby", () => {
    render(<GroupBox label={false}>content</GroupBox>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-group-box-label")).not.toBeInTheDocument()
  })

  it("label={null}: renders no label region and no aria-labelledby", () => {
    render(<GroupBox label={null}>content</GroupBox>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-group-box-label")).not.toBeInTheDocument()
  })

  it("label={true}: renders no label region and no aria-labelledby", () => {
    render(<GroupBox label={true}>content</GroupBox>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-group-box-label")).not.toBeInTheDocument()
  })

  it('label="": renders no label region and no aria-labelledby', () => {
    render(<GroupBox label="">content</GroupBox>)
    const group = screen.getByRole("group")
    expect(group).not.toHaveAttribute("aria-labelledby")
    expect(document.querySelector(".lq-group-box-label")).not.toBeInTheDocument()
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

  it("children role: content — an arbitrary mixed-node tree is not restructured or wrapped", () => {
    render(
      <GroupBox label="Account">
        <span data-testid="a">first</span>
        {"a bare text node"}
        <div data-testid="b">
          <em data-testid="c">nested</em>
        </div>
      </GroupBox>,
    )
    const content = document.querySelector(".lq-group-box-content") as HTMLElement
    expect(content).toBeInTheDocument()
    // Verbatim children in original order, no extra wrapper injected around any of them.
    expect(content.children).toHaveLength(2)
    expect(content.children[0]).toHaveAttribute("data-testid", "a")
    expect(content.children[1]).toHaveAttribute("data-testid", "b")
    expect(content).toHaveTextContent("firsta bare text node")
    expect(content.querySelector('[data-testid="c"]')).toBeInTheDocument()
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
            <Icon name="doc-text" />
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
            <Icon name="doc-text" />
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
// 2b. labelProps seam (charter §2, ADR-0028) — per-instance typography
//    override on the string-`label` path, spread last so an explicit
//    consumer value wins over the computed default.
// ---------------------------------------------------------------------------
describe("GroupBox — labelProps seam", () => {
  it("default (no labelProps): variant=headline weight=semibold color=secondary", () => {
    render(<GroupBox label="Account">content</GroupBox>)
    const text = screen.getByText("Account")
    expect(text).toHaveAttribute("data-variant", "headline")
    expect(text).toHaveAttribute("data-weight", "semibold")
    expect(text).toHaveAttribute("data-color", "secondary")
  })

  it("labelProps={{ weight: 'bold' }} overrides the semibold default", () => {
    render(
      <GroupBox label="Account" labelProps={{ weight: "bold" }}>
        content
      </GroupBox>,
    )
    const text = screen.getByText("Account")
    expect(text).toHaveAttribute("data-weight", "bold")
  })

  it("labelProps={{ color: 'primary' }} overrides the secondary default (spread last)", () => {
    render(
      <GroupBox label="Account" labelProps={{ color: "primary" }}>
        content
      </GroupBox>,
    )
    const text = screen.getByText("Account")
    expect(text).toHaveAttribute("data-color", "primary")
  })

  it("labelProps has no effect on a ReactNode label — no extra .lq-text wrapper injected", () => {
    render(
      <GroupBox
        label={
          <>
            <Icon name="doc-text" />
            Terms
          </>
        }
        labelProps={{ weight: "bold" }}
      >
        content
      </GroupBox>,
    )
    const group = screen.getByRole("group")
    expect(group.querySelectorAll(".lq-text")).toHaveLength(0)
    expect(screen.getByText("Terms")).toBeInTheDocument()
  })

  it("type contract: labelProps accepts only the LabelProps Pick keys (type-only)", () => {
    // @ts-expect-error — `className` is not part of the LabelProps Pick shape.
    const badClassName: GroupBoxProps["labelProps"] = { className: "nope" }
    expect(badClassName).toBeDefined()
    // @ts-expect-error — `children` is not part of the LabelProps Pick shape.
    const badChildren: GroupBoxProps["labelProps"] = { children: "nope" }
    expect(badChildren).toBeDefined()
    // @ts-expect-error — `as` is not part of the LabelProps Pick shape.
    const badAs: GroupBoxProps["labelProps"] = { as: "span" }
    expect(badAs).toBeDefined()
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
    const topLevelRule = css.match(/\.lq-group-box\.lq-card\s*\{[^}]*\}/)?.[0] ?? ""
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

  it("declares no vestigial checker-only track/thumb tokens (audit §6.8/§16.5)", () => {
    // GroupBox is static and non-interactive — it has no moving thumb/track,
    // so it is correctly excluded from padding_symmetry's MOVING_THUMB_REGISTRY
    // and must never declare (or reintroduce) fake track-h/thumb-h anchors.
    const css = readFileSync(join(import.meta.dirname, "..", "..", "styles.css"), "utf8")
    const topLevelRule = css.match(/\.lq-group-box\.lq-card\s*\{[^}]*\}/)?.[0] ?? ""
    expect(topLevelRule).not.toContain("--lq-group-box-track-h")
    expect(topLevelRule).not.toContain("--lq-group-box-thumb-h")
    expect(css).not.toContain("--lq-group-box-track-h")
    expect(css).not.toContain("--lq-group-box-thumb-h")
    expect(css).not.toContain("--lq-group-box-hpad")
    // The regression lock for the registry side lives in padding_symmetry.py
    // itself (scripts/checks/): group-box is absent from MOVING_THUMB_REGISTRY,
    // so if it were ever added, the checker would then require these exact
    // track-h/thumb-h tokens to exist — which the assertions above pin absent.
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

  // Sanctioned breaking-change test swap (charter §§13-14): the ref
  // narrowing from `Ref<HTMLElement>` to `Ref<HTMLDivElement>` (charter §4)
  // invalidates the old `createRef<HTMLElement>()` object-ref test — deleted
  // and replaced below with the `HTMLDivElement`-typed equivalent, recorded
  // in the migration breaking table.
  it("forwards an object ref typed HTMLDivElement to the role=group root", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <GroupBox label="Account" ref={ref}>
        content
      </GroupBox>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-group-box")
    expect(ref.current).toBe(screen.getByRole("group"))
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

// ---------------------------------------------------------------------------
// 6. Type contracts (charter §4, §8) — compile-time, enforced by
//    `pnpm run typecheck` (tsc --noEmit). `expectTypeOf` assertions run as
//    harmless no-ops under `vitest run`; a `@ts-expect-error` line fails
//    typecheck if the guarded error stops occurring (the contract regressed).
// ---------------------------------------------------------------------------
describe("GroupBox — type contracts", () => {
  it("ref is narrowed to Ref<HTMLDivElement>", () => {
    expectTypeOf<GroupBoxProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })

  it("rejects a ref typed to a different element (type-only)", () => {
    // @ts-expect-error — `Ref<HTMLSpanElement>` is not assignable to `Ref<HTMLDivElement>`.
    const bad: GroupBoxProps = { ref: createRef<HTMLSpanElement>(), children: "content" }
    expect(bad).toBeDefined()
  })

  it("exposes no controlled/collection/callback props — non-controlled, non-collection, no callbacks", () => {
    expectTypeOf<GroupBoxProps>().not.toHaveProperty("value")
    expectTypeOf<GroupBoxProps>().not.toHaveProperty("defaultValue")
    expectTypeOf<GroupBoxProps>().not.toHaveProperty("onChange")
    expectTypeOf<GroupBoxProps>().not.toHaveProperty("items")
    expectTypeOf<GroupBoxProps>().not.toHaveProperty("onClick")
  })
})

// ---------------------------------------------------------------------------
// 7. Purity — re-rendering with identical props mutates no state (GroupBox
//    is a pure function of props; no controlled-state machine, spec ##
//    Interaction). The controlled-value matrix and collection-identity
//    matrix are N/A for GroupBox (no value/collection props).
// ---------------------------------------------------------------------------
describe("GroupBox — purity (no internal state)", () => {
  it("re-rendering with identical props yields an identical DOM shape", () => {
    const { container, rerender } = render(<GroupBox label="Account">content</GroupBox>)
    const before = container.innerHTML
    rerender(<GroupBox label="Account">content</GroupBox>)
    expect(container.innerHTML).toBe(before)
  })
})

// ---------------------------------------------------------------------------
// 8. StrictMode teardown (§8 effect/transient-state contract — the
//    obligatory-glass `useGlass` seam double-invokes under StrictMode)
// ---------------------------------------------------------------------------
describe("GroupBox — StrictMode", () => {
  it("renders exactly one group under StrictMode and tears down cleanly on unmount", () => {
    const { unmount } = render(
      <StrictMode>
        <GroupBox label="Account">content</GroupBox>
      </StrictMode>,
    )
    expect(screen.getAllByRole("group")).toHaveLength(1)
    expect(() => unmount()).not.toThrow()
    expect(screen.queryByRole("group")).not.toBeInTheDocument()
  })

  it("re-renders stably under StrictMode with no duplicated nodes", () => {
    const { rerender } = render(
      <StrictMode>
        <GroupBox label="Account">content</GroupBox>
      </StrictMode>,
    )
    rerender(
      <StrictMode>
        <GroupBox label="Storage">content</GroupBox>
      </StrictMode>,
    )
    expect(screen.getAllByRole("group")).toHaveLength(1)
    expect(screen.getByText("Storage")).toBeInTheDocument()
  })
})
