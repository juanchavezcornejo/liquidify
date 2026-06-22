/**
 * Unit suite for the PressableSurface + PressableContent primitives.
 *
 * Shared pressable primitive: a polymorphic root + the leading→label→trailing
 * content row, reused by Button, the Picker menu trigger, and Toggle's button
 * variant. Coverage target (ADR-0002): 100% line, 85% branch.
 *
 * Mutation probe (ADR-0002): in PressableContent, render `{children}` only
 * (drop the leading/trailing slots) — the "renders icons in DOM order" test
 * goes red.
 */

import { cleanup, render } from "@testing-library/react"
/// <reference types="@testing-library/jest-dom" />
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { PressableContent, PressableSurface } from "./pressable-surface"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})
afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

describe("PressableContent", () => {
  it("renders leading, label, and trailing in DOM order", () => {
    const { container } = render(
      <PressableContent leadingIcon={<i data-testid="lead" />} trailingIcon={<i data-testid="trail" />}>
        Label
      </PressableContent>,
    )
    const row = container.querySelector(".lq-pressable-content")
    expect(row?.textContent).toBe("Label")
    const kids = Array.from(row?.children ?? [])
    expect(kids[0]).toHaveAttribute("data-testid", "lead")
    expect(kids[1]).toHaveAttribute("data-testid", "trail")
  })

  it("omits icon slots when not provided (children only)", () => {
    const { container } = render(<PressableContent>Just text</PressableContent>)
    const row = container.querySelector(".lq-pressable-content")
    expect(row?.children.length).toBe(0)
    expect(row?.textContent).toBe("Just text")
  })

  it("appends a host className with no literal 'undefined'", () => {
    const { container } = render(<PressableContent className="lq-button-content">x</PressableContent>)
    const classes = container.querySelector(".lq-pressable-content")?.getAttribute("class")?.split(/\s+/)
    expect(classes).toContain("lq-pressable-content")
    expect(classes).toContain("lq-button-content")
    expect(classes).not.toContain("undefined")
  })
})

describe("PressableSurface", () => {
  it("renders a <button> root by default and carries the base class", () => {
    const { container } = render(<PressableSurface>Go</PressableSurface>)
    const root = container.querySelector(".lq-pressable-surface")
    expect(root?.tagName).toBe("BUTTON")
    expect(root?.querySelector(".lq-pressable-content")?.textContent).toBe("Go")
  })

  it("honours the `as` prop for a non-button root", () => {
    const { container } = render(<PressableSurface as="a">Link</PressableSurface>)
    expect(container.querySelector(".lq-pressable-surface")?.tagName).toBe("A")
  })

  it("spreads arbitrary props (aria/data) onto the root", () => {
    const { container } = render(
      <PressableSurface aria-haspopup="listbox" data-variant="glass">
        x
      </PressableSurface>,
    )
    const root = container.querySelector(".lq-pressable-surface")
    expect(root).toHaveAttribute("aria-haspopup", "listbox")
    expect(root).toHaveAttribute("data-variant", "glass")
  })

  it("merges onto a single child element when asChild is set", () => {
    const { container } = render(
      <PressableSurface asChild data-variant="glass">
        <a href="/x">Anchor</a>
      </PressableSurface>,
    )
    const a = container.querySelector("a")
    expect(a).toHaveAttribute("href", "/x")
    expect(a).toHaveClass("lq-pressable-surface")
    expect(a).toHaveAttribute("data-variant", "glass")
  })

  it("renders prefix before the content row", () => {
    const { container } = render(<PressableSurface prefix={<span data-testid="pre" />}>Body</PressableSurface>)
    const root = container.querySelector(".lq-pressable-surface")
    expect(root?.children[0]).toHaveAttribute("data-testid", "pre")
    expect(root?.children[1]).toHaveClass("lq-pressable-content")
  })

  it("stamps data-icon-only when there is an icon and no label", () => {
    const { container } = render(<PressableSurface leadingIcon={<i />} />)
    expect(container.querySelector(".lq-pressable-surface")).toHaveAttribute("data-icon-only", "true")
  })

  it("does not stamp data-icon-only when a label is present", () => {
    const { container } = render(<PressableSurface leadingIcon={<i />}>Label</PressableSurface>)
    expect(container.querySelector(".lq-pressable-surface")).not.toHaveAttribute("data-icon-only")
  })

  it("forwards a ref to the rendered root", () => {
    const ref = createRef<HTMLElement>()
    render(<PressableSurface ref={ref}>x</PressableSurface>)
    expect(ref.current).toHaveClass("lq-pressable-surface")
  })
})
