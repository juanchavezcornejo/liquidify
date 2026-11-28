import type { MouseEvent, ReactNode } from "react"

/** The role of a {@link MenuItem} — drives its label/icon colour (ADR-0019); does NOT change the ARIA role. */
export type MenuItemRole = "default" | "destructive"

/**
 * A command row in a {@link Menu}'s `items` tree.
 *
 * Discriminated from {@link MenuSection} / {@link MenuSubmenu} by `kind`.
 */
export interface MenuItem {
  readonly kind: "item"
  /** Stable, consumer-supplied identity (never an array index) — §16.6, the shared collection contract. */
  readonly id: string
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Optional leading icon slot. */
  readonly icon?: ReactNode
  /** Semantic role: `default` (plain) or `destructive` (red). Defaults to `default`. */
  readonly role?: MenuItemRole
  /** Runs once with the row click event. preventDefault() cancels automatic dismissal. */
  readonly onClick?: (event: MouseEvent<HTMLDivElement>) => void
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
}

/**
 * A group of {@link MenuNode}s in a {@link Menu}'s `items` tree — labelled
 * (`role="group"` + caption header) when `label` is present, a divider-only
 * group (leading `role="separator"`) when omitted.
 */
export interface MenuSection {
  readonly kind: "section"
  readonly id: string
  readonly label?: string
  readonly items: readonly MenuNode[]
}

/**
 * A drill-in submenu in a {@link Menu}'s `items` tree — its parent row
 * carries a trailing chevron, `aria-haspopup="menu"`, and `aria-expanded`.
 */
export interface MenuSubmenu {
  readonly kind: "submenu"
  readonly id: string
  readonly label: string
  readonly icon?: ReactNode
  readonly items: readonly MenuNode[]
}

/** One node of a {@link Menu}'s declarative `items` tree. */
export type MenuNode = MenuItem | MenuSection | MenuSubmenu

/** The flat, ordered list of focusable rows at one menu level (the roving-focus scope). */
export interface Focusable {
  readonly id: string
  readonly disabled: boolean
}

/**
 * Flatten a menu level into its ordered focusable rows: a `section` hoists its
 * items into the parent's roving order (a group is not a focus scope, APG); a
 * `submenu` contributes its parent row (never its children, which form their
 * own scope once expanded); an `item` contributes itself.
 */
export const flattenFocusable = (nodes: readonly MenuNode[]): Focusable[] => {
  const out: Focusable[] = []
  for (const node of nodes) {
    if (node.kind === "section") out.push(...flattenFocusable(node.items))
    else if (node.kind === "submenu") out.push({ id: node.id, disabled: false })
    else out.push({ id: node.id, disabled: node.disabled === true })
  }
  return out
}

/** Find a submenu in one focus scope; sections do not introduce a level. */
const findSubmenu = (nodes: readonly MenuNode[], id: string): MenuSubmenu | undefined => {
  for (const node of nodes) {
    if (node.kind === "submenu" && node.id === id) return node
    if (node.kind === "section") {
      const match = findSubmenu(node.items, id)
      if (match !== undefined) return match
    }
  }
  return undefined
}

/** Resolve the longest surviving drill-in path against the current tree. */
export const resolveSubmenuPath = (nodes: readonly MenuNode[], path: readonly string[]): MenuSubmenu[] => {
  const resolved: MenuSubmenu[] = []
  let level = nodes
  for (const id of path) {
    const submenu = findSubmenu(level, id)
    if (submenu === undefined) break
    resolved.push(submenu)
    level = submenu.items
  }
  return resolved
}

/** The id of the first enabled row, or `undefined` when the level is empty / all-disabled. */
export const firstEnabledId = (rows: readonly Focusable[]): string | undefined => rows.find((r) => !r.disabled)?.id

/** The id of the last enabled row, or `undefined` when the level is empty / all-disabled. */
export const lastEnabledId = (rows: readonly Focusable[]): string | undefined =>
  rows.filter((r) => !r.disabled).at(-1)?.id
