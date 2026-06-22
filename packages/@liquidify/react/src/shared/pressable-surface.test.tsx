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

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { PressableContent } from "./pressable-surface"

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
