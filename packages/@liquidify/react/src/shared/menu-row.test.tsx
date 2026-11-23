/**
 * Unit suite for the MenuRow shared primitive (LQ-721).
 *
 * The single row every menu renders: Picker's listbox `option` (with
 * `aria-selected` + a checkmark in the reserved leading slot) and ContextMenu's
 * `menuitem` (with an optional leading icon + `destructive` colour). Covers the
 * leading slot, the ARIA role + selection, the destructive colour, disabled
 * handling, Enter/Space activation, and the roving-focus attributes a caller's
 * own keyboard model reads/drives.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the `if (disabled) return` guard in the
 * click handler — the "a disabled row does not run onClick" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MenuRow } from "./menu-row"

afterEach(() => {
  cleanup()
})

describe("MenuRow — content", () => {
  it("renders the label as its accessible name (menuitem by default)", () => {
    render(<MenuRow label="Copy" index={0} active />)
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeInTheDocument()
  })

  it("renders a leading slot with its content when given", () => {
    render(<MenuRow label="Share" leading={<svg data-testid="glyph" />} index={0} active />)
    expect(screen.getByTestId("glyph")).toBeInTheDocument()
    expect(document.querySelector(".lq-menu-row-leading")).toBeInTheDocument()
  })

  it("renders no leading slot for a menuitem when omitted", () => {
    render(<MenuRow label="Share" index={0} active />)
    expect(document.querySelector(".lq-menu-row-leading")).not.toBeInTheDocument()
  })

  it("always reserves the leading slot for an option (so labels align)", () => {
    render(<MenuRow ariaRole="option" label="Red" index={0} active />)
    expect(document.querySelector(".lq-menu-row-leading")).toBeInTheDocument()
  })
})

describe("MenuRow — role + selection", () => {
  it("renders as a listbox option with aria-selected when ariaRole='option'", () => {
    render(<MenuRow ariaRole="option" label="Green" selected index={0} active />)
    expect(screen.getByRole("option", { name: "Green" })).toHaveAttribute("aria-selected", "true")
  })

  it("an unselected option has aria-selected='false'", () => {
    render(<MenuRow ariaRole="option" label="Red" index={0} active />)
    expect(screen.getByRole("option")).toHaveAttribute("aria-selected", "false")
  })

  it("a menuitem carries no aria-selected", () => {
    render(<MenuRow label="Copy" index={0} active />)
    expect(screen.getByRole("menuitem")).not.toHaveAttribute("aria-selected")
  })

  it("stamps data-role='destructive' when destructive", () => {
    render(<MenuRow label="Delete" destructive index={0} active />)
    expect(screen.getByRole("menuitem")).toHaveAttribute("data-role", "destructive")
  })

  it("carries no data-role when not destructive", () => {
    render(<MenuRow label="Duplicate" index={0} active />)
    expect(screen.getByRole("menuitem")).not.toHaveAttribute("data-role")
  })
})

describe("MenuRow — disabled", () => {
  it("marks aria-disabled + data-disabled and guards the click", () => {
    const actionClick = vi.fn()
    render(<MenuRow label="Move" disabled index={0} active onClick={actionClick} />)
    const row = screen.getByRole("menuitem")
    expect(row).toHaveAttribute("aria-disabled", "true")
    expect(row).toHaveAttribute("data-disabled")
    expect(row).toHaveClass("lq-picker-option--disabled")
    fireEvent.click(row)
    expect(actionClick).not.toHaveBeenCalled()
  })

  it("an enabled row has no aria-disabled/data-disabled", () => {
    render(<MenuRow label="Move" index={0} active />)
    const row = screen.getByRole("menuitem")
    expect(row).not.toHaveAttribute("aria-disabled")
    expect(row).not.toHaveAttribute("data-disabled")
  })

  it("a disabled row does not activate on Enter", () => {
    const actionClick = vi.fn()
    render(<MenuRow label="Move" disabled index={0} active onClick={actionClick} />)
    fireEvent.keyDown(screen.getByRole("menuitem"), { key: "Enter" })
    expect(actionClick).not.toHaveBeenCalled()
  })
})

describe("MenuRow — activation", () => {
  it("runs onClick on click when enabled", () => {
    const actionClick = vi.fn()
    render(<MenuRow label="Copy" index={0} active onClick={actionClick} />)
    fireEvent.click(screen.getByRole("menuitem"))
    expect(actionClick).toHaveBeenCalledOnce()
  })

  it("activates on Enter and on Space (a div has no native activation)", () => {
    const actionClick = vi.fn()
    render(<MenuRow label="Copy" index={0} active onClick={actionClick} />)
    const row = screen.getByRole("menuitem")
    fireEvent.keyDown(row, { key: "Enter" })
    fireEvent.keyDown(row, { key: " " })
    expect(actionClick).toHaveBeenCalledTimes(2)
  })

  it("a row with no onClick still guards cleanly on click + Enter", () => {
    render(<MenuRow label="Copy" index={0} active />)
    const row = screen.getByRole("menuitem")
    expect(() => {
      fireEvent.click(row)
      fireEvent.keyDown(row, { key: "Enter" })
    }).not.toThrow()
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

  it("forwards non-activation keys (Arrow) to the caller, not Enter/Space", () => {
    const onKeyDown = vi.fn()
    render(<MenuRow label="Copy" index={0} active onKeyDown={onKeyDown} />)
    const row = screen.getByRole("menuitem")
    fireEvent.keyDown(row, { key: "ArrowDown" })
    fireEvent.keyDown(row, { key: "Enter" })
    // Only ArrowDown is forwarded; Enter is consumed as activation.
    expect(onKeyDown).toHaveBeenCalledTimes(1)
  })
})

describe("MenuRow — className", () => {
  it("merges an extra className onto the row", () => {
    render(<MenuRow label="Copy" index={0} active className="extra" />)
    expect(screen.getByRole("menuitem")).toHaveClass("lq-menu-row", "lq-picker-option", "extra")
  })
})
