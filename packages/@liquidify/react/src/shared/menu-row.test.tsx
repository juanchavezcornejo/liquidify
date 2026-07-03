/**
 * Unit suite for the MenuRow shared primitive (LQ-721).
 *
 * One `role="menuitem"` row consumed by ContextMenu (and, later, ActionSheet
 * once it migrates — deferred). Covers the icon slot, the `default` /
 * `destructive` role colour, disabled handling, and the roving-focus
 * attributes a caller's own keyboard model reads/drives.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `if (disabled) return` guard in the
 * click handler — the "a disabled row does not run onPress" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MenuRow } from "./menu-row"

afterEach(() => {
  cleanup()
})

describe("MenuRow — content", () => {
  it("renders the label as its accessible name", () => {
    render(<MenuRow label="Copy" index={0} active />)
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeInTheDocument()
  })

  it("renders a leading icon when given", () => {
    render(<MenuRow label="Share" icon={<svg data-testid="glyph" />} index={0} active />)
    expect(screen.getByTestId("glyph")).toBeInTheDocument()
  })

  it("renders no icon slot when omitted", () => {
    render(<MenuRow label="Share" index={0} active />)
    expect(document.querySelector(".lq-menu-row-icon")).not.toBeInTheDocument()
  })
})

describe("MenuRow — role", () => {
  it("defaults data-role to 'default'", () => {
    render(<MenuRow label="Duplicate" index={0} active />)
    expect(screen.getByRole("menuitem")).toHaveAttribute("data-role", "default")
  })

  it("stamps data-role='destructive'", () => {
    // `role` here is MenuRow's own semantic-colour prop (rendered as
    // data-role), NOT the DOM ARIA role — biome cannot tell the two apart.
    // biome-ignore lint/a11y/useValidAriaRole: custom-component prop, not an ARIA role
    render(<MenuRow label="Delete" role="destructive" index={0} active />)
    expect(screen.getByRole("menuitem")).toHaveAttribute("data-role", "destructive")
  })
})

describe("MenuRow — disabled", () => {
  it("marks aria-disabled + data-disabled and guards the click", () => {
    const onPress = vi.fn()
    render(<MenuRow label="Move" disabled index={0} active onPress={onPress} />)
    const row = screen.getByRole("menuitem")
    expect(row).toHaveAttribute("aria-disabled", "true")
    expect(row).toHaveAttribute("data-disabled")
    fireEvent.click(row)
    expect(onPress).not.toHaveBeenCalled()
  })

  it("an enabled row has no aria-disabled/data-disabled", () => {
    render(<MenuRow label="Move" index={0} active />)
    const row = screen.getByRole("menuitem")
    expect(row).not.toHaveAttribute("aria-disabled")
    expect(row).not.toHaveAttribute("data-disabled")
  })
})

describe("MenuRow — activation", () => {
  it("runs onPress on click when enabled", () => {
    const onPress = vi.fn()
    render(<MenuRow label="Copy" index={0} active onPress={onPress} />)
    fireEvent.click(screen.getByRole("menuitem"))
    expect(onPress).toHaveBeenCalledOnce()
  })

  it("a row with no onPress still guards cleanly on click", () => {
    render(<MenuRow label="Copy" index={0} active />)
    expect(() => fireEvent.click(screen.getByRole("menuitem"))).not.toThrow()
  })
})

describe("MenuRow — roving focus", () => {
  it("stamps data-menu-row-index and gives the active row tabindex 0", () => {
    render(<MenuRow label="Copy" index={2} active />)
    const row = screen.getByRole("menuitem")
    expect(row).toHaveAttribute("data-menu-row-index", "2")
    expect(row).toHaveAttribute("tabindex", "0")
  })

  it("gives an inactive row tabindex -1", () => {
    render(<MenuRow label="Copy" index={1} active={false} />)
    expect(screen.getByRole("menuitem")).toHaveAttribute("tabindex", "-1")
  })

  it("forwards onKeyDown to the row", () => {
    const onKeyDown = vi.fn()
    render(<MenuRow label="Copy" index={0} active onKeyDown={onKeyDown} />)
    fireEvent.keyDown(screen.getByRole("menuitem"), { key: "ArrowDown" })
    expect(onKeyDown).toHaveBeenCalledOnce()
  })
})

describe("MenuRow — className", () => {
  it("merges an extra className onto the row", () => {
    render(<MenuRow label="Copy" index={0} active className="extra" />)
    expect(screen.getByRole("menuitem")).toHaveClass("lq-menu-row", "extra")
  })
})
