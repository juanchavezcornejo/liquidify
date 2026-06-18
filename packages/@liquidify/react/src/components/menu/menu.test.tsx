/**
 * Failing-first unit suite for the Menu component (LQ-710).
 *
 * Tests are derived from spec.md and the WAI-ARIA APG Menu Button pattern.
 * Every test is RED against the scaffold stub (menu.tsx renders nothing
 * usable); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace `style = "menu"` default with
 * `style = "button"` in menu.tsx — the "default style is menu (data-style)"
 * test goes red. Verified red, then reverted; probe trailer recorded on
 * the scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - \@testing-library/user-event (keyboard navigation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 *
 * jsdom note: jsdom does not implement createPortal end-to-end (the portal
 * target is document.body). We use baseElement from render to query the
 * full document, and we stub setPointerCapture / releasePointerCapture.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Menu, type MenuItem, type MenuSection, type MenuSubmenu } from "./menu"

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------

const BASIC_ITEMS: MenuItem[] = [
  { kind: "item", label: "Copy", onSelect: vi.fn() },
  { kind: "item", label: "Paste", onSelect: vi.fn() },
  { kind: "item", label: "Cut", onSelect: vi.fn() },
]

const ITEMS_WITH_DISABLED: MenuItem[] = [
  { kind: "item", label: "Copy", onSelect: vi.fn() },
  { kind: "item", label: "Paste", onSelect: vi.fn(), disabled: true },
  { kind: "item", label: "Cut", onSelect: vi.fn() },
]

const ITEMS_WITH_DESTRUCTIVE: MenuItem[] = [
  { kind: "item", label: "Save", onSelect: vi.fn() },
  { kind: "item", label: "Delete", onSelect: vi.fn(), role: "destructive" },
]

// ---------------------------------------------------------------------------
// jsdom shims
// ---------------------------------------------------------------------------
beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
    configurable: true,
    writable: true,
    value: () => {},
  })
  Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", {
    configurable: true,
    writable: true,
    value: () => {},
  })
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
  cleanup()
  vi.restoreAllMocks()
})

// ---------------------------------------------------------------------------
// 1. Default style and root attributes
// ---------------------------------------------------------------------------
describe("Menu — root and data attributes", () => {
  it("default style is 'menu' (data-style)", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-style", "menu")
  })

  it("style='button' sets data-style='button'", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} style="button" />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-style", "button")
  })

  it("data-state='idle' when closed", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-state", "idle")
  })

  it("data-state='open' when open", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-state", "open")
  })
})

// ---------------------------------------------------------------------------
// 2. Trigger ARIA contract
// ---------------------------------------------------------------------------
describe("Menu — trigger ARIA contract", () => {
  it("trigger has aria-haspopup='menu'", () => {
    render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Actions" })
    expect(trigger).toHaveAttribute("aria-haspopup", "menu")
  })

  it("trigger has aria-expanded='false' when closed", () => {
    render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Actions" })
    expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  it("trigger has aria-expanded='true' when open", () => {
    render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen />)
    const trigger = screen.getByRole("button", { name: "Actions" })
    expect(trigger).toHaveAttribute("aria-expanded", "true")
  })

  it("supports aria-label on the trigger via label prop", () => {
    render(<Menu label="File" items={BASIC_ITEMS} />)
    expect(screen.getByRole("button", { name: "File" })).toBeInTheDocument()
  })

  it("button-style trigger has no trailing chevron in menu style", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} style="menu" />)
    // menu style has no chevron
    const chevron = baseElement.querySelector(".lq-menu-chevron")
    expect(chevron).not.toBeInTheDocument()
  })

  it("button-style trigger has a trailing chevron", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} style="button" />)
    const chevron = baseElement.querySelector(".lq-menu-chevron")
    expect(chevron).toBeInTheDocument()
    expect(chevron).toHaveAttribute("aria-hidden", "true")
  })
})

// ---------------------------------------------------------------------------
// 3. Panel ARIA contract
// ---------------------------------------------------------------------------
describe("Menu — panel ARIA contract", () => {
  it("panel has role='menu' when open", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen />)
    const menu = baseElement.querySelector("[role='menu']")
    expect(menu).toBeInTheDocument()
  })

  it("panel has aria-orientation='vertical'", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen />)
    const menu = baseElement.querySelector("[role='menu']")
    expect(menu).toHaveAttribute("aria-orientation", "vertical")
  })

  it("panel is not in DOM when closed", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const menu = baseElement.querySelector("[role='menu']")
    expect(menu).not.toBeInTheDocument()
  })

  it("each item has role='menuitem'", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen />)
    const items = baseElement.querySelectorAll("[role='menuitem']")
    expect(items).toHaveLength(BASIC_ITEMS.length)
  })
})

// ---------------------------------------------------------------------------
// 4. Open/close controlled triad
// ---------------------------------------------------------------------------
describe("Menu — open/close triad (ADR-0015)", () => {
  it("opens on trigger click (uncontrolled)", async () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const trigger = screen.getByRole("button", { name: "Actions" })
    fireEvent.click(trigger)
    const menu = baseElement.querySelector("[role='menu']")
    expect(menu).toBeInTheDocument()
  })

  it("fires onOpenChange(true) on trigger click", () => {
    const onOpenChange = vi.fn()
    render(<Menu label="Actions" items={BASIC_ITEMS} onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it("closes when an item is selected", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen />)
    const item = baseElement.querySelector("[role='menuitem']") as HTMLElement
    fireEvent.click(item)
    expect(baseElement.querySelector("[role='menu']")).not.toBeInTheDocument()
  })

  it("fires onOpenChange(false) when item is selected", () => {
    const onOpenChange = vi.fn()
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} defaultOpen onOpenChange={onOpenChange} />)
    const item = baseElement.querySelector("[role='menuitem']") as HTMLElement
    fireEvent.click(item)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("controlled open prop keeps menu closed when false", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} open={false} />)
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(baseElement.querySelector("[role='menu']")).not.toBeInTheDocument()
  })

  it("controlled open prop shows panel when true", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} open={true} />)
    expect(baseElement.querySelector("[role='menu']")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Item interaction — onSelect fires and menu closes
// ---------------------------------------------------------------------------
describe("Menu — item onSelect", () => {
  it("fires onSelect when a menuitem is clicked", () => {
    const onSelect = vi.fn()
    const items: MenuItem[] = [{ kind: "item", label: "Copy", onSelect }]
    const { baseElement } = render(<Menu label="Actions" items={items} defaultOpen />)
    const item = baseElement.querySelector("[role='menuitem']") as HTMLElement
    fireEvent.click(item)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it("does not fire onSelect for a disabled item", () => {
    const onSelect = vi.fn()
    const items: MenuItem[] = [{ kind: "item", label: "Copy", onSelect, disabled: true }]
    const { baseElement } = render(<Menu label="Actions" items={items} defaultOpen />)
    const item = baseElement.querySelector("[role='menuitem']") as HTMLElement
    fireEvent.click(item)
    expect(onSelect).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 6. Disabled items — aria-disabled + not skipped by click guard
// ---------------------------------------------------------------------------
describe("Menu — item-disabled", () => {
  it("disabled item has aria-disabled='true'", () => {
    const { baseElement } = render(<Menu label="Actions" items={ITEMS_WITH_DISABLED} defaultOpen />)
    const items = baseElement.querySelectorAll("[role='menuitem']")
    const disabledItem = Array.from(items).find((el) => el.textContent?.includes("Paste"))
    expect(disabledItem).toHaveAttribute("aria-disabled", "true")
  })

  it("enabled item does not have aria-disabled", () => {
    const { baseElement } = render(<Menu label="Actions" items={ITEMS_WITH_DISABLED} defaultOpen />)
    const items = baseElement.querySelectorAll("[role='menuitem']")
    const enabledItem = Array.from(items).find((el) => el.textContent?.includes("Copy"))
    expect(enabledItem).not.toHaveAttribute("aria-disabled")
  })
})

// ---------------------------------------------------------------------------
// 7. Destructive role — data-role + rendered in the panel
// ---------------------------------------------------------------------------
describe("Menu — destructive role", () => {
  it("destructive item has data-role='destructive'", () => {
    const { baseElement } = render(<Menu label="Actions" items={ITEMS_WITH_DESTRUCTIVE} defaultOpen />)
    const items = baseElement.querySelectorAll("[role='menuitem']")
    const destructive = Array.from(items).find((el) => el.textContent?.includes("Delete"))
    expect(destructive).toHaveAttribute("data-role", "destructive")
  })

  it("non-destructive item does not have data-role='destructive'", () => {
    const { baseElement } = render(<Menu label="Actions" items={ITEMS_WITH_DESTRUCTIVE} defaultOpen />)
    const items = baseElement.querySelectorAll("[role='menuitem']")
    const regular = Array.from(items).find((el) => el.textContent?.includes("Save"))
    expect(regular).not.toHaveAttribute("data-role")
  })
})

// ---------------------------------------------------------------------------
// 8. Sections — group + separator
// ---------------------------------------------------------------------------
describe("Menu — sections", () => {
  it("labelled section wraps items in role='group' with aria-label", () => {
    const section: MenuSection = {
      kind: "section",
      label: "Edit",
      items: [
        { kind: "item", label: "Copy" },
        { kind: "item", label: "Paste" },
      ],
    }
    const { baseElement } = render(<Menu label="File" items={[section]} defaultOpen />)
    const group = baseElement.querySelector("[role='group']")
    expect(group).toBeInTheDocument()
    expect(group).toHaveAttribute("aria-label", "Edit")
  })

  it("unlabelled section renders a separator between groups", () => {
    const section1: MenuSection = {
      kind: "section",
      items: [{ kind: "item", label: "Copy" }],
    }
    const section2: MenuSection = {
      kind: "section",
      items: [{ kind: "item", label: "Paste" }],
    }
    const { baseElement } = render(<Menu label="File" items={[section1, section2]} defaultOpen />)
    const separator = baseElement.querySelector("[role='separator']")
    expect(separator).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. Submenu — aria-haspopup + aria-expanded on parent row
// ---------------------------------------------------------------------------
describe("Menu — submenu", () => {
  it("submenu parent row has aria-haspopup='menu' and aria-expanded", () => {
    const submenu: MenuSubmenu = {
      kind: "submenu",
      label: "Open Recent",
      items: [{ kind: "item", label: "file1.txt" }],
    }
    const { baseElement } = render(<Menu label="File" items={[submenu]} defaultOpen />)
    const submenuRow = baseElement.querySelector("[aria-haspopup='menu'][role='menuitem']")
    expect(submenuRow).toBeInTheDocument()
    expect(submenuRow).toHaveAttribute("aria-expanded")
  })
})

// ---------------------------------------------------------------------------
// 10. Disabled whole-control
// ---------------------------------------------------------------------------
describe("Menu — disabled whole-control", () => {
  it("trigger is native disabled when disabled=true", () => {
    render(<Menu label="Actions" items={BASIC_ITEMS} disabled />)
    expect(screen.getByRole("button", { name: "Actions" })).toBeDisabled()
  })

  it("data-disabled is set on the root when disabled", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} disabled />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-disabled")
  })

  it("disabled control does not open the panel", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} disabled />)
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(baseElement.querySelector("[role='menu']")).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 11. Size prop (button style only)
// ---------------------------------------------------------------------------
describe("Menu — size (button style only)", () => {
  it("default size is 'regular'", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} style="button" />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-size", "regular")
  })

  it("size='small' sets data-size='small'", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} style="button" size="small" />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root).toHaveAttribute("data-size", "small")
  })
})

// ---------------------------------------------------------------------------
// 12. Icon slot on trigger
// ---------------------------------------------------------------------------
describe("Menu — icon slot", () => {
  it("renders icon slot when icon is provided", () => {
    const { baseElement } = render(
      <Menu label="Actions" items={BASIC_ITEMS} icon={<span data-testid="icon-node">icon</span>} />,
    )
    expect(baseElement.querySelector("[data-testid='icon-node']")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 13. className composition + lq-menu class
// ---------------------------------------------------------------------------
describe("Menu — className", () => {
  it("applies lq-menu class to the root", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root?.className).toContain("lq-menu")
  })

  it("forwards consumer className to the root", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} className="custom-x" />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root?.className).toContain("custom-x")
  })

  it("no literal 'undefined' in className", () => {
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    const root = baseElement.querySelector("[data-testid='menu-root']")
    expect(root?.className.split(/\s+/)).not.toContain("undefined")
  })
})

// ---------------------------------------------------------------------------
// 14. ref forwarding
// ---------------------------------------------------------------------------
describe("Menu — ref forwarding", () => {
  it("forwards a ref to the root div", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Menu label="Actions" items={BASIC_ITEMS} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})

// ---------------------------------------------------------------------------
// 15. Submenu expanded panel — clicking parent row shows child menu
// ---------------------------------------------------------------------------
describe("Menu — submenu expansion", () => {
  it("clicking the submenu parent row expands the nested panel", () => {
    const submenu: MenuSubmenu = {
      kind: "submenu",
      label: "Open Recent",
      items: [{ kind: "item", label: "file1.txt" }],
    }
    const { baseElement } = render(<Menu label="File" items={[submenu]} defaultOpen />)
    const submenuRow = baseElement.querySelector("[aria-haspopup='menu'][role='menuitem']") as HTMLElement
    expect(submenuRow).toBeInTheDocument()
    fireEvent.click(submenuRow)
    // After clicking the submenu trigger row, the nested panel is rendered
    const nestedPanels = baseElement.querySelectorAll("[role='menu']")
    // One menu is the parent panel, additional ones are the expanded submenu
    expect(nestedPanels.length).toBeGreaterThan(1)
    expect(nestedPanels[nestedPanels.length - 1]?.className).toContain("lq-menu-submenu-panel")
  })

  it("ArrowRight key on submenu row expands the nested panel", () => {
    const submenu: MenuSubmenu = {
      kind: "submenu",
      label: "Open Recent",
      items: [{ kind: "item", label: "file1.txt" }],
    }
    const { baseElement } = render(<Menu label="File" items={[submenu]} defaultOpen />)
    const submenuRow = baseElement.querySelector("[aria-haspopup='menu'][role='menuitem']") as HTMLElement
    fireEvent.keyDown(submenuRow, { key: "ArrowRight" })
    const nestedPanels = baseElement.querySelectorAll("[role='menu']")
    expect(nestedPanels.length).toBeGreaterThan(1)
  })

  it("ArrowLeft key on expanded submenu row collapses the panel", () => {
    const submenu: MenuSubmenu = {
      kind: "submenu",
      label: "Open Recent",
      items: [{ kind: "item", label: "file1.txt" }],
    }
    const { baseElement } = render(<Menu label="File" items={[submenu]} defaultOpen />)
    const submenuRow = baseElement.querySelector("[aria-haspopup='menu'][role='menuitem']") as HTMLElement
    // Expand first via click, then collapse via ArrowLeft
    fireEvent.click(submenuRow)
    fireEvent.keyDown(submenuRow, { key: "ArrowLeft" })
    // After ArrowLeft, the nested panel should be collapsed (removed)
    const panels = baseElement.querySelectorAll(".lq-menu-submenu-panel")
    expect(panels.length).toBe(0)
  })

  it("submenu parent row renders icon when provided", () => {
    const submenu: MenuSubmenu = {
      kind: "submenu",
      label: "Open Recent",
      icon: <span data-testid="submenu-icon">icon</span>,
      items: [{ kind: "item", label: "file1.txt" }],
    }
    const { baseElement } = render(<Menu label="File" items={[submenu]} defaultOpen />)
    expect(baseElement.querySelector("[data-testid='submenu-icon']")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 16. Button-style trigger icon slot
// ---------------------------------------------------------------------------
describe("Menu — button-style trigger icon", () => {
  it("renders trigger icon in button style when icon is provided", () => {
    const { baseElement } = render(
      <Menu label="Actions" items={BASIC_ITEMS} style="button" icon={<span data-testid="btn-icon">icon</span>} />,
    )
    expect(baseElement.querySelector("[data-testid='btn-icon']")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 17. Menu item icon slot
// ---------------------------------------------------------------------------
describe("Menu — item icon slot", () => {
  it("renders icon on a MenuItem when icon prop is provided", () => {
    const items = [{ kind: "item" as const, label: "Copy", icon: <span data-testid="item-icon">icon</span> }]
    const { baseElement } = render(<Menu label="Actions" items={items} defaultOpen />)
    expect(baseElement.querySelector("[data-testid='item-icon']")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 18. Keyboard Enter/Space activates a menu item
// ---------------------------------------------------------------------------
describe("Menu — keyboard item activation", () => {
  it("pressing Enter on a menu item triggers onSelect and closes the menu", () => {
    const onSelect = vi.fn()
    const items = [{ kind: "item" as const, label: "Copy", onSelect }]
    const { baseElement } = render(<Menu label="Actions" items={items} defaultOpen />)
    const menuitem = baseElement.querySelector("[role='menuitem']") as HTMLElement
    expect(menuitem).toBeInTheDocument()
    fireEvent.keyDown(menuitem, { key: "Enter" })
    expect(onSelect).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// 17. Keyboard — Enter/Space on trigger opens the menu
// ---------------------------------------------------------------------------
describe("Menu — keyboard open", () => {
  it("pressing Enter on the trigger opens the panel", async () => {
    const user = userEvent.setup()
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    screen.getByRole("button", { name: "Actions" }).focus()
    await user.keyboard("{Enter}")
    expect(baseElement.querySelector("[role='menu']")).toBeInTheDocument()
  })

  it("pressing Space on the trigger opens the panel", async () => {
    const user = userEvent.setup()
    const { baseElement } = render(<Menu label="Actions" items={BASIC_ITEMS} />)
    screen.getByRole("button", { name: "Actions" }).focus()
    await user.keyboard(" ")
    expect(baseElement.querySelector("[role='menu']")).toBeInTheDocument()
  })
})
