"use client"

/**
 * Menu — the sectioned, nestable command menu of the `\@liquidify/react`
 * package (LQ-722).
 *
 * SKELETON — TDD red phase. This file exists only to give `menu.test.tsx` /
 * `menu.e2e.spec.ts` a real module to import against; it intentionally
 * renders only the bare trigger `<button>` with none of the popover, rows,
 * sections, submenu, or state machine described in `spec.md`. The failing
 * spec suite drives the real implementation in the next phase (`/implement`).
 *
 * The web analogue of SwiftUI `Menu(_:content:)` / `Menu(content:label:)`
 * (default `.menuStyle(.automatic)` and `.menuStyle(.button)`) — see
 * `spec.md` `## Anatomy` / `## Variants` for the full shape: a visible,
 * sizable trigger that on click presents a Liquid Glass popover of labelled/
 * unlabelled sections, leading icons, a destructive role, and drill-in
 * submenus, composing the shared `Popup` + `MenuRow` primitives (never a
 * bespoke portal).
 *
 * @remarks
 * Spec: LQ-722. `MenuProps extends SizedControlProps<HTMLButtonElement>`
 * (ADR-0023) — no `material` / `perf` / `tint` (the panel's `frosted` glass
 * is a fixed engine detail; the trigger draws the system accent only, per
 * the orchestrator's iOS-faithful-first resolution of spec.md's open
 * questions, 2026-07-16).
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement, ReactNode } from "react"
import type { SizedControlProps } from "../../liquid-component-props"
import type { PopupPlacement } from "../../shared/popup"
import type { LabelProps } from "../../shared/text-label"
import type { Size } from "../../sizing"

export type { LiquidColor, LiquidTintValue, SizedControlProps } from "../../liquid-component-props"

/** The subset of the canonical size scale Menu implements (v1 — no authentic reference frame beyond these two, spec `## Sizes`). */
export type MenuSize = Extract<Size, "small" | "regular">

/** Which side of the trigger the panel sits on — a public alias of the internal Popup placement. */
export type MenuPlacement = PopupPlacement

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
  /** Run when the row is activated; the menu then dismisses. */
  readonly onSelect?: () => void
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

/**
 * Props for the {@link Menu} component.
 *
 * Extends {@link SizedControlProps} narrowed to `HTMLButtonElement` (the
 * trigger `<button>`, charter §4 — the documented semantic root, always
 * attached open or closed, never the portalled panel). Menu is sizable
 * (`size` narrowed to {@link MenuSize}) but NOT tintable — the trigger draws
 * the system accent only (spec `## Out of scope`).
 */
export interface MenuProps extends SizedControlProps<HTMLButtonElement> {
  /** Fixed trigger text/content (the SwiftUI `Menu(_ title:, content:)` analogue) — NOT a current-value display. */
  readonly label: ReactNode

  /** Optional leading icon in the trigger's reserved gutter, `aria-hidden`. */
  readonly icon?: ReactNode

  /** The declarative command tree; each node carries a required stable `id` (§16.6). */
  readonly items?: readonly MenuNode[]

  /**
   * Visual style of the trigger. `"menu"` (default) is a plain accent-text
   * trigger with no chrome at rest (`.menuStyle(.automatic)` analogue);
   * `"button"` is a `size`-scaled glass-capsule trigger (`.menuStyle(.button)`
   * analogue).
   *
   * @defaultValue `"menu"`
   */
  readonly style?: "menu" | "button"

  /**
   * Size of the `style="button"` trigger capsule (the SwiftUI
   * `.controlSize(_:)` analogue). `mini` / `large` / `xlarge` are deferred —
   * no authentic reference frame (spec `## Out of scope`).
   *
   * @defaultValue `"regular"`
   */
  readonly size?: MenuSize

  /** Whole-control disable: desaturates the trigger, `aria-disabled` + `data-disabled`, removed from tab order, cannot open. */
  readonly disabled?: boolean

  /** Controlled open state. Passing it switches Menu to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state. @defaultValue `false` */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every open/close path. */
  readonly onOpenChange?: (open: boolean) => void

  /** Which side of the trigger the panel sits on. Forwarded to Popup. */
  readonly placement?: MenuPlacement

  /** Accessible name of the panel (`role="menu"`). Defaults to the trigger's accessible name. */
  readonly "aria-label"?: string

  /** Per-instance typography override spread last into every row's label (ADR-0028). */
  readonly labelProps?: LabelProps
}

/**
 * Menu — the glass command menu of `\@liquidify/react`.
 *
 * SKELETON (LQ-722 TDD red phase): renders only the bare trigger `<button>`
 * with none of the popover / rows / sections / submenu anatomy yet. See the
 * file banner remark.
 *
 * @param props - See {@link MenuProps}.
 */
export const Menu = ({
  label,
  className,
  ref,
  style = "menu",
  size = "regular",
  disabled = false,
  "aria-label": ariaLabel,
}: MenuProps): ReactElement => {
  // Obligatory glass engine seam (ADR-0012, D3) — the real implementation
  // renders the `style="button"` capsule's glass surface (and the panel's,
  // via Popup) through this seam; the skeleton merely proves the component
  // participates in the engine lifecycle. `style="menu"`'s plain accent-text
  // trigger neutralises the surface visually via `data-style` CSS, not here.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "regular", perf: "high" })

  return (
    <button
      {...glassAttrs}
      type="button"
      ref={ref}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-haspopup="menu"
      aria-expanded={false}
      data-style={style}
      data-size={size}
      data-disabled={disabled || undefined}
      className={["lq-menu-trigger", glassClassName].filter(Boolean).join(" ")}
    >
      {label}
    </button>
  )
}
