/**
 * Failing-first unit suite for the Menu component (LQ-722).
 *
 * Tests are derived from spec.md's Anatomy / Variants / States / Interaction /
 * Accessibility / Acceptance-criteria sections. Every test is RED against the
 * scaffold stub (menu.tsx renders only a bare trigger `<button>` — no popover,
 * no rows, no sections, no submenu, no state machine); the implementation
 * phase (`/implement`) makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): make the (future) implementation commit an item
 * press without dismissing the menu (drop the trailing `setOpen(false)` after
 * `onSelect`) — "activating an item dismisses the menu" goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, within)
 *   - vitest (describe, it, expect, vi)
 *   - the shared §9 ten-case controlled/uncontrolled matrix
 *     (../../shared/use-controllable-state.matrix)
 */

/// <reference types="@testing-library/jest-dom" />
import { fireEvent, render, screen } from "@testing-library/react"
import type { ReactElement } from "react"
import { describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Menu, type MenuItem, type MenuNode, type MenuProps, type MenuSection, type MenuSubmenu } from "./menu"

const NAME = { name: "Actions" }

const BASIC_ITEMS: MenuNode[] = [
  { kind: "item", id: "copy", label: "Copy" },
  { kind: "item", id: "share", label: "Share" },
  { kind: "item", id: "delete", label: "Delete", role: "destructive" },
]

const item = (partial: Partial<MenuItem> & { readonly id: string; readonly label: string }): MenuItem => ({
  kind: "item",
  ...partial,
})

const section = (partial: Partial<MenuSection> & { readonly id: string; readonly items: MenuNode[] }): MenuSection => ({
  kind: "section",
  ...partial,
})

const submenu = (
  partial: Partial<MenuSubmenu> & { readonly id: string; readonly label: string; readonly items: MenuNode[] },
): MenuSubmenu => ({
  kind: "submenu",
  ...partial,
})

const SECTIONED_ITEMS: MenuNode[] = [
  section({
    id: "edit",
    label: "Edit",
    items: [item({ id: "copy", label: "Copy" }), item({ id: "duplicate", label: "Duplicate" })],
  }),
  section({ id: "danger", items: [item({ id: "delete", label: "Delete", role: "destructive" })] }),
]

const SUBMENU_ITEMS: MenuNode[] = [
  item({ id: "copy", label: "Copy" }),
  submenu({
    id: "open-recent",
    label: "Open Recent",
    items: [item({ id: "doc-1", label: "Document 1" }), item({ id: "doc-2", label: "Document 2" })],
  }),
]

const menu = (props: Partial<MenuProps> = {}): ReactElement => (
  <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} {...props} />
)

// ---------------------------------------------------------------------------
// 1. Anatomy (spec.md ## Anatomy, ## Acceptance 5/13/15)
// ---------------------------------------------------------------------------
describe("Menu — anatomy", () => {
  it("renders a trigger button with aria-haspopup=menu", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    expect(trigger).toHaveAttribute("aria-haspopup", "menu")
  })

  it("closed: no role=menu panel in the document", () => {
    render(menu())
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(screen.getByRole("button", NAME)).toHaveAttribute("aria-expanded", "false")
  })

  it("defaults to data-style=menu (plain accent-text, no chrome)", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    expect(trigger).toHaveAttribute("data-style", "menu")
    expect(trigger).toHaveClass("lq-pressable-surface", "lq-menu-trigger--menu")
    expect(trigger).not.toHaveClass("lq-button", "lq-glass", "lq-menu-pill")
    expect(trigger).not.toHaveAttribute("data-variant")
  })

  it("style=button renders a data-style=button, size-scaled capsule trigger", () => {
    render(menu({ style: "button" }))
    const trigger = screen.getByRole("button", NAME)
    expect(trigger).toHaveAttribute("data-style", "button")
    expect(trigger).toHaveClass(
      "lq-pressable-surface",
      "lq-button",
      "lq-menu-trigger--button",
      "lq-menu-pill",
      "lq-glass",
    )
    expect(trigger).toHaveAttribute("data-variant", "glass")
    expect(trigger).toHaveAttribute("data-glass-material", "regular")
    expect(trigger).toHaveStyle({ "--lq-glass-elevation": "var(--lq-shadow-interactive-idle)" })
    expect(trigger.querySelector(".lq-pressable-content.lq-menu-label")).toHaveTextContent("Actions")
  })

  it("renders an optional leading icon in a reserved, aria-hidden gutter", () => {
    render(menu({ icon: <span data-testid="menu-icon">*</span> }))
    const icon = screen.getByTestId("menu-icon")
    expect(icon.closest("[aria-hidden]")).not.toBeNull()
  })

  it("size defaults to regular and is narrowed to small|regular (data-size)", () => {
    render(menu())
    expect(screen.getByRole("button", NAME)).toHaveAttribute("data-size", "regular")
  })

  it("size=small stamps data-size=small", () => {
    render(menu({ size: "small" }))
    expect(screen.getByRole("button", NAME)).toHaveAttribute("data-size", "small")
  })

  it("forwards ref to the trigger <button>, a non-null HTMLButtonElement while closed", () => {
    let el: HTMLButtonElement | null = null
    render(
      <Menu
        label="Actions"
        aria-label="Actions"
        items={BASIC_ITEMS}
        ref={(node) => {
          el = node
        }}
      />,
    )
    expect(el).toBeInstanceOf(HTMLButtonElement)
  })

  it("does not export a material or perf prop (control, not presentational — acceptance 5)", () => {
    // @ts-expect-error — Menu extends SizedControlProps, not PresentationalProps; no `material` knob.
    const invalid = <Menu label="Actions" items={BASIC_ITEMS} material="regular" />
    expect(invalid).toBeDefined()
  })

  it("does not accept a tint prop (accent-only trigger — acceptance 5 / Out of scope)", () => {
    // @ts-expect-error — Menu has no `tint` axis (mirrors ContextMenu's tint-free base).
    const invalid = <Menu label="Actions" items={BASIC_ITEMS} tint="blue" />
    expect(invalid).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 2. Open / close interaction (spec.md ## States, ## Interaction, acceptance 6)
// ---------------------------------------------------------------------------
describe("Menu — open/close", () => {
  it("a plain click opens the menu: role=menu, aria-expanded=true, aria-controls linkage", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    fireEvent.click(trigger)
    const panel = screen.getByRole("menu")
    expect(panel).toBeInTheDocument()
    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id)
  })

  it("no scrim renders while open — the page stays visible", () => {
    const { container } = render(menu())
    fireEvent.click(screen.getByRole("button", NAME))
    expect(container.querySelector(".lq-menu-scrim")).not.toBeInTheDocument()
  })

  it("Enter on the trigger opens the menu and focuses the first enabled item", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: "Enter" })
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
  })

  it("Space on the trigger opens the menu and focuses the first enabled item", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: " " })
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
  })

  it("ArrowDown on the trigger opens the menu and focuses the first enabled item", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
  })

  it("ArrowUp on the trigger opens the menu and focuses the last enabled item", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: "ArrowUp" })
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus()
  })

  it("a programmatic controlled open={true} also focuses the first enabled item (acceptance 9)", () => {
    render(menu({ open: true }))
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
  })

  it("Escape closes the menu and restores focus to the trigger", () => {
    render(menu())
    const trigger = screen.getByRole("button", NAME)
    fireEvent.click(trigger)
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it("an outside pointer-down closes the menu", () => {
    render(
      <div>
        {menu()}
        <div data-testid="outside">outside</div>
      </div>,
    )
    fireEvent.click(screen.getByRole("button", NAME))
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("Tab closes the menu", () => {
    render(menu())
    fireEvent.click(screen.getByRole("button", NAME))
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" })
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("activating an item runs onSelect and dismisses the menu", () => {
    const onSelect = vi.fn()
    render(menu({ items: [item({ id: "copy", label: "Copy", onSelect })] }))
    fireEvent.click(screen.getByRole("button", NAME))
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy" }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("item-press: activating an item via Enter runs onSelect once and fires onOpenChange(false)", () => {
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    render(menu({ items: [item({ id: "copy", label: "Copy", onSelect })], onOpenChange }))
    fireEvent.click(screen.getByRole("button", NAME))
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Copy" }), { key: "Enter" })
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("dismissed: an outside pointer-down fires onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    render(
      <div>
        {menu({ onOpenChange })}
        <div data-testid="outside">outside</div>
      </div>,
    )
    const trigger = screen.getByRole("button", NAME)
    fireEvent.click(trigger)
    onOpenChange.mockClear()
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 3. Rows / roles / disabled items (spec.md ## Anatomy, ## Accessibility, acceptance 12)
// ---------------------------------------------------------------------------
describe("Menu — rows", () => {
  it("renders one role=menuitem per flat item, in order, with its label", () => {
    render(menu())
    fireEvent.click(screen.getByRole("button", NAME))
    const rows = screen.getAllByRole("menuitem")
    expect(rows.map((r) => r.textContent)).toEqual(["Copy", "Share", "Delete"])
  })

  it("a destructive item sets data-role=destructive without changing the ARIA role", () => {
    render(menu())
    fireEvent.click(screen.getByRole("button", NAME))
    const del = screen.getByRole("menuitem", { name: "Delete" })
    expect(del).toHaveAttribute("data-role", "destructive")
  })

  it("a disabled item is aria-disabled + data-disabled, kept in the tree, not activatable", () => {
    const onSelect = vi.fn()
    render(menu({ items: [item({ id: "move", label: "Move", disabled: true, onSelect })] }))
    fireEvent.click(screen.getByRole("button", NAME))
    const row = screen.getByRole("menuitem", { name: "Move" })
    expect(row).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(row)
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByRole("menu")).toBeInTheDocument()
  })

  it("item-disabled: a disabled item carries data-disabled and stays discoverable in the tree", () => {
    render(menu({ items: [item({ id: "move", label: "Move", disabled: true })] }))
    fireEvent.click(screen.getByRole("button", NAME))
    const row = screen.getByRole("menuitem", { name: "Move" })
    expect(row).toHaveAttribute("data-disabled", "true")
    expect(row).toBeVisible()
  })

  it("a disabled item is skipped by roving ArrowDown focus", () => {
    render(
      menu({
        items: [
          item({ id: "a", label: "Alpha" }),
          item({ id: "b", label: "Bravo", disabled: true }),
          item({ id: "c", label: "Charlie" }),
        ],
      }),
    )
    fireEvent.click(screen.getByRole("button", NAME))
    fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowDown" })
    expect(screen.getByRole("menuitem", { name: "Charlie" })).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 4. Sections (spec.md ## Anatomy, ## Accessibility, acceptance 11)
// ---------------------------------------------------------------------------
describe("Menu — sections", () => {
  it("a labelled section renders role=group with the caption as its aria-label", () => {
    render(menu({ items: SECTIONED_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getByRole("group", { name: "Edit" })).toBeInTheDocument()
  })

  it("an unlabelled section renders a leading role=separator instead of a group name", () => {
    render(menu({ items: SECTIONED_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getAllByRole("separator").length).toBeGreaterThan(0)
  })

  it("section items still render as role=menuitem rows", () => {
    render(menu({ items: SECTIONED_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getByRole("menuitem", { name: "Copy" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Submenus (spec.md ## Anatomy, ## Interaction, ## Accessibility, acceptance 10)
// ---------------------------------------------------------------------------
describe("Menu — submenus", () => {
  it("a submenu parent row is role=menuitem with aria-haspopup=menu and aria-expanded=false at rest", () => {
    render(menu({ items: SUBMENU_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    const parent = screen.getByRole("menuitem", { name: "Open Recent" })
    expect(parent).toHaveAttribute("aria-haspopup", "menu")
    expect(parent).toHaveAttribute("aria-expanded", "false")
  })

  it("ArrowRight on a submenu parent opens it, sets aria-expanded=true, and focuses its first child", () => {
    render(menu({ items: SUBMENU_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    const parent = screen.getByRole("menuitem", { name: "Open Recent" })
    parent.focus()
    fireEvent.keyDown(parent, { key: "ArrowRight" })
    expect(parent).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("menuitem", { name: "Document 1" })).toHaveFocus()
  })

  it("submenu-open: clicking a collapsed submenu parent row opens it and expands aria-expanded", () => {
    render(menu({ items: SUBMENU_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    const parent = screen.getByRole("menuitem", { name: "Open Recent" })
    expect(parent).toHaveAttribute("aria-expanded", "false")
    fireEvent.click(parent)
    expect(parent).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("menuitem", { name: "Document 1" })).toBeInTheDocument()
  })

  it("the submenu's children render inside a nested role=menu", () => {
    render(menu({ items: SUBMENU_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Open Recent" }), { key: "ArrowRight" })
    expect(screen.getAllByRole("menu")).toHaveLength(2)
  })

  it("ArrowLeft in an open submenu closes it and returns focus to the parent row", () => {
    render(menu({ items: SUBMENU_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    const parent = screen.getByRole("menuitem", { name: "Open Recent" })
    fireEvent.keyDown(parent, { key: "ArrowRight" })
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Document 1" }), { key: "ArrowLeft" })
    expect(parent).toHaveAttribute("aria-expanded", "false")
    expect(parent).toHaveFocus()
  })

  it("clicking an open submenu's header row collapses it back to the top level", () => {
    render(menu({ items: SUBMENU_ITEMS }))
    fireEvent.click(screen.getByRole("button", NAME))
    const parent = screen.getByRole("menuitem", { name: "Open Recent" })
    fireEvent.keyDown(parent, { key: "ArrowRight" })
    expect(screen.getByRole("menuitem", { name: "Open Recent" })).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(screen.getByRole("menuitem", { name: "Open Recent" }))
    expect(screen.getByRole("menuitem", { name: "Open Recent" })).toHaveAttribute("aria-expanded", "false")
  })

  it("renders a submenu parent's leading icon", () => {
    const items: MenuNode[] = [
      submenu({
        id: "open-recent",
        label: "Open Recent",
        icon: <svg data-testid="open-recent-icon" />,
        items: [item({ id: "doc-1", label: "Document 1" })],
      }),
    ]
    render(menu({ items }))
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getByTestId("open-recent-icon").closest(".lq-menu-row-leading")).not.toBeNull()
  })
})

// The public MenuNode union is recursive. Sections share their containing
// level's roving order; each submenu adds one drill-in level.
describe("Menu — recursive drill-in contract", () => {
  const tree = (
    leafItems: readonly MenuNode[] = [item({ id: "first", label: "First" }), item({ id: "last", label: "Last" })],
  ): readonly MenuNode[] => [
    section({
      id: "commands",
      label: "Commands",
      items: [
        submenu({
          id: "more",
          label: "More",
          items: [
            section({
              id: "nested-section",
              label: "Nested section",
              items: [
                submenu({
                  id: "deeper",
                  label: "Deeper",
                  items: [submenu({ id: "deepest", label: "Deepest", items: [...leafItems] })],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ]

  const enter = (name: string, key = "ArrowRight"): void => {
    fireEvent.keyDown(screen.getByRole("menuitem", { name }), { key })
  }

  const openDeepest = (): void => {
    enter("More")
    enter("Deeper")
    enter("Deepest")
  }

  it("opens a submenu inside a section and recursively follows three submenu levels", () => {
    render(menu({ items: tree(), defaultOpen: true }))
    enter("More")
    expect(screen.getByRole("menuitem", { name: "Deeper" })).toHaveFocus()
    enter("Deeper")
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveFocus()
    enter("Deepest")
    expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus()
    expect(screen.getAllByRole("menu")).toHaveLength(2)
    expect(screen.getByRole("menu", { name: "Deepest" })).toContainElement(
      screen.getByRole("menuitem", { name: "Last" }),
    )
  })

  it("ArrowLeft restores the immediate parent at every depth, including a parent inside a section", () => {
    render(menu({ items: tree(), defaultOpen: true }))
    openDeepest()
    enter("First", "ArrowLeft")
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveAttribute("aria-expanded", "false")
    enter("Deepest", "ArrowLeft")
    expect(screen.getByRole("menuitem", { name: "Deeper" })).toHaveFocus()
    enter("Deeper", "ArrowLeft")
    expect(screen.getByRole("menuitem", { name: "More" })).toHaveFocus()
    expect(screen.getByRole("group", { name: "Commands" })).toBeInTheDocument()
  })

  it.each(["Enter", " "])("%s opens a submenu and activates its collapse header once", (key) => {
    render(menu({ items: tree(), defaultOpen: true }))
    enter("More", key)
    expect(screen.getByRole("menuitem", { name: "Deeper" })).toHaveFocus()
    enter("Deeper", key)
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveFocus()
    enter("Deeper", key)
    expect(screen.getByRole("menuitem", { name: "Deeper" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "Deeper" })).toHaveAttribute("aria-expanded", "false")
  })

  it("clicking a nested collapse header returns one level without closing the menu", () => {
    const onOpenChange = vi.fn()
    render(menu({ items: tree(), defaultOpen: true, onOpenChange }))
    openDeepest()
    fireEvent.click(screen.getByRole("menuitem", { name: "Deepest" }))
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveAttribute("aria-expanded", "false")
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it("nested command activation preserves the trigger ref and emits one controlled close request", () => {
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    let trigger: HTMLButtonElement | null = null
    render(
      menu({
        items: tree([item({ id: "run", label: "Run", onSelect })]),
        open: true,
        onOpenChange,
        ref: (node) => {
          trigger = node
        },
      }),
    )
    const originalTrigger = screen.getByRole("button", NAME)
    openDeepest()
    enter("Run", "Enter")
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(trigger).toBe(originalTrigger)
    // A controlled owner may decline dismissal; the existing panel stays open.
    expect(screen.getByRole("menuitem", { name: "Run" })).toBeInTheDocument()
  })

  it("Home/End navigate the current level and skip disabled boundary rows", () => {
    const items = tree([
      item({ id: "disabled-first", label: "Disabled first", disabled: true }),
      item({ id: "first", label: "First" }),
      item({ id: "last", label: "Last" }),
      item({ id: "disabled-last", label: "Disabled last", disabled: true }),
    ])
    render(menu({ items, defaultOpen: true }))
    openDeepest()
    enter("First", "End")
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus()
    enter("Last", "Home")
    expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus()
  })

  it("Home/End also navigate the root section scope", () => {
    render(menu({ items: SECTIONED_ITEMS, defaultOpen: true }))
    enter("Copy", "End")
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus()
    enter("Delete", "Home")
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
  })

  it("a nested level becoming all-disabled falls back to the panel and recovers when enabled", () => {
    const { rerender } = render(menu({ items: tree(), open: true }))
    openDeepest()
    rerender(
      menu({
        items: tree([
          item({ id: "first", label: "First", disabled: true }),
          item({ id: "last", label: "Last", disabled: true }),
        ]),
        open: true,
      }),
    )
    expect(screen.getByRole("menu", { name: "Actions" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "First" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveAttribute("tabindex", "-1")
    rerender(menu({ items: tree(), open: true }))
    expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus()
  })

  it("reconciles removal, disabling, and reordering at the active nested level by stable id", () => {
    const first = item({ id: "first", label: "First" })
    const last = item({ id: "last", label: "Last" })
    const { rerender } = render(menu({ items: tree([first, last]), open: true }))
    openDeepest()
    enter("First", "ArrowDown")
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus()
    rerender(menu({ items: tree([last, first]), open: true }))
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus()
    rerender(menu({ items: tree([{ ...last, disabled: true }, first]), open: true }))
    expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus()
    rerender(menu({ items: tree([last]), open: true }))
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "Last" })).toHaveAttribute("tabindex", "0")
  })

  it("returns to the nearest surviving parent when an open submenu disappears", () => {
    const { rerender } = render(menu({ items: tree(), open: true }))
    openDeepest()
    rerender(
      menu({
        items: [
          submenu({
            id: "more",
            label: "More",
            items: [item({ id: "fallback", label: "Fallback" })],
          }),
        ],
        open: true,
      }),
    )
    expect(screen.getByRole("menuitem", { name: "Fallback" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "More" })).toHaveAttribute("aria-expanded", "true")
    rerender(menu({ items: tree(), open: true }))
    expect(screen.getByRole("menuitem", { name: "Deeper" })).toHaveFocus()
    expect(screen.queryByRole("menuitem", { name: "First" })).not.toBeInTheDocument()
  })

  it("reconciles an entirely removed path at the root and forgets it when it reappears", () => {
    const { rerender } = render(menu({ items: tree(), open: true }))
    openDeepest()
    rerender(menu({ items: BASIC_ITEMS, open: true }))
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
    rerender(menu({ items: tree(), open: true }))
    expect(screen.getByRole("menuitem", { name: "More" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "More" })).toHaveAttribute("aria-expanded", "false")
  })

  it("keeps empty nested levels keyboard reachable and ArrowLeft returns to the parent", () => {
    render(menu({ items: tree([]), defaultOpen: true }))
    openDeepest()
    const panel = screen.getByRole("menu", { name: "Actions" })
    expect(panel).toHaveFocus()
    fireEvent.keyDown(panel, { key: "ArrowLeft" })
    expect(screen.getByRole("menuitem", { name: "Deepest" })).toHaveFocus()
  })

  it("resets the nested path after closing and reopening", () => {
    render(menu({ items: tree(), defaultOpen: true }))
    openDeepest()
    enter("First", "Escape")
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getByRole("menuitem", { name: "More" })).toHaveFocus()
    expect(screen.getByRole("menuitem", { name: "More" })).toHaveAttribute("aria-expanded", "false")
  })
})

// ---------------------------------------------------------------------------
// 6. Collection identity (spec.md §16.6, acceptance 8)
// ---------------------------------------------------------------------------
describe("Menu — collection identity", () => {
  it("a duplicate id is a dev-mode error; the first occurrence wins and renders once", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      menu({
        items: [item({ id: "dup", label: "First" }), item({ id: "dup", label: "Second" })],
      }),
    )
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getAllByRole("menuitem")).toHaveLength(1)
    expect(screen.getByRole("menuitem")).toHaveTextContent("First")
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it("duplicate visible labels across distinct ids are permitted", () => {
    render(
      menu({
        items: [item({ id: "a", label: "Copy" }), item({ id: "b", label: "Copy" })],
      }),
    )
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.getAllByRole("menuitem", { name: "Copy" })).toHaveLength(2)
  })

  it("the roving cursor reconciles to a valid enabled row when the active item is removed", () => {
    const { rerender } = render(menu({ open: true }))
    fireEvent.keyDown(screen.getByRole("menu"), { key: "ArrowDown" }) // move to "Share"
    rerender(
      menu({
        open: true,
        items: [item({ id: "copy", label: "Copy" }), item({ id: "delete", label: "Delete", role: "destructive" })],
      }),
    )
    expect(screen.getByRole("menuitem", { name: "Copy" })).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 7. Whole-control disabled (spec.md ## States, acceptance 14)
// ---------------------------------------------------------------------------
describe("Menu — disabled", () => {
  it("disabled sets aria-disabled + data-disabled and removes the trigger from the tab order", () => {
    render(menu({ disabled: true }))
    const trigger = screen.getByRole("button", NAME)
    expect(trigger).toHaveAttribute("aria-disabled", "true")
    expect(trigger).toHaveAttribute("data-disabled", "true")
    expect(trigger).toHaveAttribute("tabindex", "-1")
  })

  it("a click on a disabled trigger does not open the menu", () => {
    render(menu({ disabled: true }))
    fireEvent.click(screen.getByRole("button", NAME))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
  })

  it("toggling disabled to true while open closes the menu and blurs the trigger", () => {
    const { rerender } = render(menu({ open: true }))
    const trigger = screen.getByRole("button", NAME)
    trigger.focus()
    rerender(menu({ open: true, disabled: true }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(trigger).not.toHaveFocus()
  })

  it("any-open: toggling disabled to true while a submenu is open also force-closes it, blurs the trigger, and fires onOpenChange(false)", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(menu({ items: SUBMENU_ITEMS, open: true, onOpenChange }))
    const trigger = screen.getByRole("button", NAME)
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Open Recent" }), { key: "ArrowRight" })
    expect(screen.getAllByRole("menu")).toHaveLength(2)
    trigger.focus()
    rerender(menu({ items: SUBMENU_ITEMS, open: true, disabled: true, onOpenChange }))
    expect(screen.queryByRole("menu")).not.toBeInTheDocument()
    expect(trigger).not.toHaveFocus()
    // Spec §States transition row: | any-open | `disabled` toggled `true` |
    // `closed` (blurs, `onOpenChange(false)`) |
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  // The bloom is a CSS keyframe (§12, cf. disclosure-group.test.tsx): jsdom has
  // no Web Animations API to query, so `fireEvent.animationEnd(...)` dispatches
  // the same DOM signal a completed CSS Animation fires in a real browser and
  // asserts the exit-hold contract that signal drives (Popup's WAAPI valve).
  it("close plays the bloom-out: the panel holds mounted as data-state='closed', then unmounts on animationend", () => {
    const realMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
    try {
      const { rerender } = render(menu({ open: true }))
      expect(document.body.querySelector(".lq-popup-content")).toHaveAttribute("data-state", "open")

      rerender(menu({ open: false }))
      const closing = document.body.querySelector(".lq-popup-content") as HTMLElement
      expect(closing).toBeInTheDocument()
      expect(closing).toHaveAttribute("data-state", "closed")

      fireEvent.animationEnd(closing)
      expect(document.body.querySelector(".lq-popup-content")).not.toBeInTheDocument()
    } finally {
      window.matchMedia = realMatchMedia
    }
  })
})

// ---------------------------------------------------------------------------
// 8. Accessibility (axe, HIG-warn policy)
// ---------------------------------------------------------------------------
describe("Menu — accessibility", () => {
  it("closed trigger has no blocking axe violations", async () => {
    const { container } = render(menu())
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("the open panel has no blocking axe violations", async () => {
    const { container } = render(menu({ open: true }))
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves Menu's presentation triad
// (`open` / `defaultOpen` / `onOpenChange`) is wired onto the shared machine,
// including the dev mode-switch warning naming Menu.open.
// ---------------------------------------------------------------------------
describeControlledStateContract<boolean>({
  componentName: "Menu",
  propName: "open",
  initial: false,
  other: true,
  expectedRequest: true,
  element: ({ value, defaultValue, onChange }) => (
    <Menu
      label="Actions"
      aria-label="Actions"
      items={BASIC_ITEMS}
      open={value}
      defaultOpen={defaultValue}
      onOpenChange={onChange}
    />
  ),
  readValue: () => screen.queryByRole("menu") !== null,
  requestChange: () => fireEvent.click(screen.getByRole("button", NAME)),
  ssrMarker: (open) => (open ? 'aria-expanded="true"' : 'aria-expanded="false"'),
  silentInteractions: [
    {
      name: "a disabled trigger click",
      element: (onChange) => (
        <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} disabled onOpenChange={onChange} />
      ),
      interact: () => fireEvent.click(screen.getByRole("button", NAME)),
    },
  ],
})

describe("Menu — P2 trigger-linked name", () => {
  it.each([
    "Commands",
    42,
    <span key="span">
      <span>Nested</span> Commands
    </span>,
    <span key="icon">
      <span aria-hidden="true">★</span> Commands
    </span>,
  ])("names its panel from supported ReactNode trigger labels", (label) => {
    render(<Menu label={label} items={[]} defaultOpen />)
    const button = screen.getByRole("button")
    expect(button.id).not.toBe("")
    expect(screen.getByRole("menu")).toHaveAttribute("aria-labelledby", button.id)
    expect(screen.getByRole("menu")).toHaveAccessibleName(
      button.textContent?.includes("42")
        ? "42"
        : button.textContent?.includes("Nested")
          ? "Nested Commands"
          : "Commands",
    )
  })
  it("keeps explicit label precedence without duplicate relationships", () => {
    render(<Menu label={<span>Visible commands</span>} aria-label="Application commands" items={[]} defaultOpen />)
    expect(screen.getByRole("menu")).toHaveAccessibleName("Application commands")
    expect(screen.getByRole("menu")).not.toHaveAttribute("aria-labelledby")
  })
})
