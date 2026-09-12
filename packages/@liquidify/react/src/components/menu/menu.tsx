"use client"

/**
 * Menu — the sectioned, nestable command menu of the `\@liquidify/react`
 * package (LQ-722).
 *
 * The web analogue of SwiftUI `Menu(_:content:)` / `Menu(content:label:)`
 * (default `.menuStyle(.automatic)` and `.menuStyle(.button)`): a **visible,
 * sizable trigger** that, on a plain click/tap (or `Enter` / `Space` /
 * `ArrowDown` / `ArrowUp` on the focused trigger), presents a Liquid Glass
 * popover of command rows — labelled and unlabeled **sections**, leading
 * icons, a **destructive** role, and **drill-in submenus**.
 *
 * Menu is the sectioned, nestable member of the Popup-composing menu family
 * (siblings {@link "../context-menu/context-menu".ContextMenu} and
 * `ActionSheet`). It never opens a bespoke portal: it composes the shared
 * {@link Popup} primitive (portal, anchoring, the open-state triad, outside-
 * click + `Escape` dismissal, focus restore, and the `aria-haspopup` /
 * `aria-expanded` / `aria-controls` linkage) and renders its command rows
 * through the shared {@link MenuRow} primitive, so every menu in the library
 * reads as one surface (spec.md §Anatomy / acceptance 7).
 *
 * @remarks
 * Spec: LQ-722. `MenuProps extends SizedControlProps<HTMLButtonElement>`
 * (ADR-0023) — Menu is an interactive, **sizable** control, so it exposes a
 * `size` axis but no `material` / `perf` / `tint` knob: the panel's `frosted`
 * glass is a fixed engine detail the component owns, and the trigger draws the
 * system accent only (the orchestrator's iOS-faithful-first resolution of
 * spec.md's open questions, 2026-07-16). The forwarded `ref` targets the
 * trigger `<button>` — the documented semantic root, always attached open or
 * closed, never the portalled panel (§16.4).
 *
 * The open state is a *presentation* triad (`open` / `defaultOpen` /
 * `onOpenChange`, ADR-0015), owned by the shared {@link useControllableState}
 * machine and forwarded to Popup as controlled; Menu carries no value-bearing
 * axis (items fire fire-and-forget `onSelect`, then the menu dismisses). Each
 * collection node carries a required stable `id` (the shared collection
 * contract, §16.6): rows key on `id`, duplicate labels are permitted, a
 * duplicate `id` is a dev-mode error (first occurrence wins), and the roving
 * cursor reconciles by `id` on removal / disable / reorder. Geometry + colour
 * resolve through `var(--lq-*)` tokens via `data-*` selectors (ADR-0003).
 *
 * The submenu is a deliberate render↔platform divergence (spec.md §Platforms):
 * v1 targets the iOS in-place drill-in visual while honouring the APG Menu
 * keyboard + `role`/`aria-*` semantics — a submenu parent is a `menuitem` with
 * `aria-haspopup="menu"` + `aria-expanded`, `ArrowRight` opens it (focus first
 * child) and `ArrowLeft` closes it (focus the parent), and its children are a
 * nested `role="menu"`.
 *
 * @example
 * ```tsx
 * <Menu
 *   label="Actions"
 *   items={[
 *     { kind: "item", id: "copy", label: "Copy", onSelect: copy },
 *     { kind: "item", id: "delete", label: "Delete", role: "destructive", onSelect: remove },
 *   ]}
 * />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import {
  type CSSProperties,
  Fragment,
  type ReactElement,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import type { SizedControlProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { stepIndex } from "../../shared/list-navigation"
import { MenuRow } from "../../shared/menu-row"
import { useMergedRefs } from "../../shared/merge-refs"
import { Popup, type PopupPlacement } from "../../shared/popup"
import { PressableSurface } from "../../shared/pressable-surface"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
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

/** The flat, ordered list of focusable rows at one menu level (the roving-focus scope). */
interface Focusable {
  readonly id: string
  readonly disabled: boolean
}

/**
 * Flatten a menu level into its ordered focusable rows: a `section` hoists its
 * items into the parent's roving order (a group is not a focus scope, APG); a
 * `submenu` contributes its parent row (never its children, which form their
 * own scope once expanded); an `item` contributes itself.
 */
const flattenFocusable = (nodes: readonly MenuNode[]): Focusable[] => {
  const out: Focusable[] = []
  for (const node of nodes) {
    if (node.kind === "section") out.push(...flattenFocusable(node.items))
    else if (node.kind === "submenu") out.push({ id: node.id, disabled: false })
    else out.push({ id: node.id, disabled: node.disabled === true })
  }
  return out
}

/** The id of the first enabled row, or `undefined` when the level is empty / all-disabled. */
const firstEnabledId = (rows: readonly Focusable[]): string | undefined => rows.find((r) => !r.disabled)?.id

/** The id of the last enabled row, or `undefined` when the level is empty / all-disabled. */
const lastEnabledId = (rows: readonly Focusable[]): string | undefined => rows.filter((r) => !r.disabled).at(-1)?.id

/**
 * Menu — the sectioned, nestable glass command menu of `\@liquidify/react`.
 *
 * @param props - See {@link MenuProps}.
 */
export const Menu = ({
  label,
  icon,
  items = [],
  className,
  ref,
  style = "menu",
  size = "regular",
  disabled = false,
  open,
  defaultOpen = false,
  onOpenChange,
  placement,
  labelProps,
  "aria-label": ariaLabel,
}: MenuProps): ReactElement => {
  const isButton = style === "button"

  // Obligatory glass engine seam (ADR-0012, D3): the `style="button"` capsule
  // draws its surface through this seam (the panel's glass is Popup-owned). The
  // plain `style="menu"` accent-text trigger takes neither the glass class nor
  // attrs — its `data-style` CSS renders bare accent text.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({
    className,
    style: { "--lq-glass-elevation": "var(--lq-shadow-interactive-idle)" } as CSSProperties,
  })

  // The open-state presentation triad (§6.1): owned here, forwarded to Popup as
  // controlled so the roving cursor and Popup render against the same value.
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Menu",
    propName: "open",
  })
  // A disabled Menu is force-closed regardless of the resolved open value, so
  // toggling `disabled` true while open dismisses the panel (spec §States).
  const effectiveOpen = resolvedOpen && !disabled

  // Collection identity (§16.6): dedupe the top level by `id` (first occurrence
  // wins) and dev-error on a duplicate id; memoised so the dev warning fires
  // once per `items` change, not once per render.
  const topNodes = useMemo(() => resolveCollection(items, "Menu"), [items])
  const topRows = useMemo(() => flattenFocusable(topNodes), [topNodes])
  const topIndexById = new Map(topRows.map((r, i) => [r.id, i]))

  // Submenu drill-in state: which submenu is expanded (`undefined` = top level).
  const [submenuId, setSubmenuId] = useState<string | undefined>(undefined)
  const atTop = submenuId === undefined
  const openSubmenuNode = useMemo(
    () =>
      submenuId === undefined
        ? undefined
        : (topNodes.find((n) => n.kind === "submenu" && n.id === submenuId) as MenuSubmenu | undefined),
    [submenuId, topNodes],
  )
  const childRows = useMemo(() => flattenFocusable(openSubmenuNode?.items ?? []), [openSubmenuNode])
  const childIndexById = new Map(childRows.map((r, i) => [r.id, i]))

  // Roving cursors, tracked by row `id` (not index) so a mutation re-resolves
  // to a valid enabled row. Lazy seed: an already-open menu parks on the first
  // enabled row with no transient index-0 frame (§7 A).
  const [rawTopActiveId, setRawTopActiveId] = useState<string | undefined>(() =>
    effectiveOpen ? firstEnabledId(topRows) : undefined,
  )
  // Reconcile every render (§7 B): removal → gone, disable → next enabled,
  // reorder → same id; a cursor that resolves to nothing falls back to the
  // first enabled row. Only meaningful while at the top level and open.
  const topActiveId =
    effectiveOpen && atTop ? (resolveActiveId(topRows, rawTopActiveId) ?? firstEnabledId(topRows)) : undefined
  const [subActiveId, setSubActiveId] = useState<string | undefined>(undefined)

  const triggerElRef = useRef<HTMLButtonElement | null>(null)
  const mergedTriggerRef = useMergedRefs(ref, triggerElRef)
  const topItemsRef = useRef<HTMLDivElement | null>(null)
  const submenuItemsRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  // The panel portals to `<body>` (Popup, via `createPortal`), which the React
  // server renderer cannot render. Gate it on a client-mount flag so SSR (and
  // the very first client render) emits only the trigger — the panel appears on
  // the client, exactly as React's portal-in-SSR guidance prescribes. The
  // trigger's `aria-expanded` still reflects the open state during SSR.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  // Reset the cursors + collapse any submenu on close so a reopen re-seeds from
  // the first enabled row rather than restoring the last-focused one.
  useEffect(() => {
    if (!effectiveOpen) {
      setRawTopActiveId(undefined)
      setSubmenuId(undefined)
      setSubActiveId(undefined)
    }
  }, [effectiveOpen])

  // Toggling `disabled` true blurs the trigger, so focus leaves the control
  // alongside its removal from the tab order (spec §Interaction).
  useEffect(() => {
    if (disabled) triggerElRef.current?.blur()
  }, [disabled])

  // Spec §States transition: | any-open | `disabled` toggled `true` | `closed`
  // (blurs, `onOpenChange(false)`) |. `effectiveOpen` already derives the
  // close; the dismissal event must still fire.
  useEffect(() => {
    if (disabled && resolvedOpen) setOpen(false)
  }, [disabled, resolvedOpen, setOpen])

  // Move real DOM focus onto the active row (in whichever level owns focus)
  // whenever it changes while open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: topRows/childRows/refs are derived; the primitive cursor + level deps below capture every focus-moving change.
  useEffect(() => {
    if (!effectiveOpen) return
    const rows = atTop ? topRows : childRows
    const container = atTop ? topItemsRef.current : submenuItemsRef.current
    const focusId = atTop ? topActiveId : subActiveId
    const idx = rows.findIndex((r) => r.id === focusId)
    if (idx >= 0) {
      container?.querySelector<HTMLElement>(`[data-menu-row-index="${idx}"]`)?.focus()
    }
  }, [effectiveOpen, mounted, submenuId, topActiveId, subActiveId])

  // The menu-level keyboard model (APG Menu), attached to the portalled panel
  // element so keys dispatched on the panel itself (not just a row) are caught,
  // and so a submenu child's key bubbles up to this single handler. Enter/Space
  // activation lives on MenuRow; ArrowRight (open submenu) on the parent row.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the setter identities are stable; the state deps listed drive every re-attachment the handler needs.
  useEffect(() => {
    if (!effectiveOpen) return
    const panel = panelRef.current
    if (panel === null) return
    const onKeyDown = (e: KeyboardEvent): void => {
      const rows = atTop ? topRows : childRows
      const activeNow = atTop ? topActiveId : subActiveId
      const cur = rows.findIndex((r) => r.id === activeNow)
      const navItems = rows.map((r) => ({ value: r.id, disabled: r.disabled }))
      const setActive = atTop ? setRawTopActiveId : setSubActiveId
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        setActive(rows[stepIndex(navItems, cur, e.key === "ArrowDown" ? 1 : -1)]?.id)
      } else if (e.key === "Tab") {
        setOpen(false)
      } else if (e.key === "ArrowLeft" && !atTop) {
        e.preventDefault()
        setSubmenuId(undefined)
        setRawTopActiveId(submenuId)
      }
    }
    panel.addEventListener("keydown", onKeyDown)
    return () => panel.removeEventListener("keydown", onKeyDown)
  }, [effectiveOpen, mounted, atTop, topRows, childRows, topActiveId, subActiveId, submenuId, setOpen])

  // Open from the keyboard, seeding the cursor to the first (or, for ArrowUp,
  // last) enabled row so focus lands there once the panel mounts (§Interaction).
  const openFrom = (toLast: boolean): void => {
    setRawTopActiveId(toLast ? lastEnabledId(topRows) : firstEnabledId(topRows))
    setOpen(true)
  }
  const onTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (disabled) return
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      e.preventDefault()
      openFrom(false)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      openFrom(true)
    }
  }

  // Drill into a submenu: swap the panel to that submenu's level and park the
  // child cursor on its first enabled row (§Interaction, submenu-open).
  const openSubmenu = (node: MenuSubmenu): void => {
    setSubmenuId(node.id)
    setSubActiveId(firstEnabledId(flattenFocusable(node.items)))
  }
  // Collapse the drilled-in submenu back to the top level, restoring the top
  // cursor to the parent row (mirrors the ArrowLeft key path).
  const collapseSubmenu = (parentId: string): void => {
    setSubmenuId(undefined)
    setRawTopActiveId(parentId)
  }

  /**
   * The submenu parent row — the same `menuitem` surface in two states: a
   * collapsed row in the top level (trailing `›`, `aria-expanded=false`,
   * activate → drill in) and the drill-in header of the expanded submenu
   * (trailing `⌄`, `aria-expanded=true`, activate → collapse). Its ARIA
   * `aria-haspopup="menu"` + `aria-expanded` honour the APG Menu contract in
   * both states (spec §Platforms).
   */
  const renderSubmenuParent = (
    node: MenuSubmenu,
    opts: { key?: string; expanded: boolean; index: number; tabIndex: number },
  ): ReactElement => (
    <div
      key={opts.key}
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={opts.expanded}
      data-menu-row-index={opts.index}
      tabIndex={opts.tabIndex}
      className={`lq-picker-option lq-menu-row lq-menu-submenu-parent${opts.expanded ? " lq-menu-submenu-header" : ""}`}
      onClick={opts.expanded ? () => collapseSubmenu(node.id) : () => openSubmenu(node)}
      onKeyDown={(e) => {
        if (!opts.expanded && e.key === "ArrowRight") {
          e.preventDefault()
          openSubmenu(node)
        }
      }}
    >
      {node.icon !== undefined ? (
        <span className="lq-menu-row-leading" aria-hidden="true">
          {node.icon}
        </span>
      ) : null}
      <TextLabel variant="body" color="inherit" {...labelProps}>
        {node.label}
      </TextLabel>
      <span className="lq-menu-chevron" aria-hidden="true">
        {opts.expanded ? "⌄" : "›"}
      </span>
    </div>
  )

  /**
   * The drilled-in submenu level, rendered *in place* of the top level (the iOS
   * in-place drill-in, spec §Platforms): the collapse header, a hairline
   * separator above the children, and the children inside their own nested
   * `role="menu"` (the APG a11y contract). Returned as a keyed array (not a
   * Fragment) sharing the collapsed level's parent-row `key`, so React reuses
   * the parent's DOM node across the expand/collapse swap — the row simply flips
   * `aria-expanded` + its chevron rather than remounting (§Platforms, §States).
   */
  const renderSubmenuLevel = (node: MenuSubmenu): readonly ReactElement[] => [
    renderSubmenuParent(node, { key: node.id, expanded: true, index: -1, tabIndex: -1 }),
    <hr key={`${node.id}--sep`} className="lq-menu-separator" />,
    <div
      key={`${node.id}--items`}
      role="menu"
      aria-label={node.label}
      className="lq-menu-items lq-menu-submenu-items"
      ref={submenuItemsRef}
    >
      {node.items.map((child) => renderNode(child, childIndexById, subActiveId))}
    </div>,
  ]

  /**
   * Render one node at a given menu level. `indexById` maps the level's row ids
   * to their flat roving index; `activeId` is that level's cursor.
   */
  const renderNode = (node: MenuNode, indexById: Map<string, number>, activeId: string | undefined): ReactElement => {
    if (node.kind === "section") {
      if (node.label !== undefined) {
        return (
          // biome-ignore lint/a11y/useSemanticElements: `role="group"` is the APG menu-group semantic; no single HTML element carries it (a <fieldset> is form-only).
          <div key={node.id} role="group" aria-label={node.label} className="lq-menu-section">
            <div className="lq-menu-section-label" aria-hidden="true">
              {node.label}
            </div>
            {node.items.map((child) => renderNode(child, indexById, activeId))}
          </div>
        )
      }
      return (
        <Fragment key={node.id}>
          {/* <hr> carries an implicit role="separator" — the group boundary for a divider-only section. */}
          <hr className="lq-menu-separator" />
          {node.items.map((child) => renderNode(child, indexById, activeId))}
        </Fragment>
      )
    }

    if (node.kind === "submenu") {
      // Collapsed parent row only. When this submenu is the expanded one the top
      // level is not rendered at all — the drill-in header + children replace it
      // (renderSubmenuLevel), so a submenu node here is always at-rest (chevron
      // `›`, aria-expanded=false).
      return renderSubmenuParent(node, {
        key: node.id,
        expanded: false,
        index: indexById.get(node.id) ?? -1,
        tabIndex: activeId === node.id ? 0 : -1,
      })
    }

    return (
      <MenuRow
        key={node.id}
        ariaRole="menuitem"
        label={node.label}
        leading={node.icon}
        destructive={node.role === "destructive"}
        disabled={node.disabled}
        index={indexById.get(node.id) ?? -1}
        active={activeId === node.id}
        labelProps={labelProps}
        onPress={() => {
          node.onSelect?.()
          setOpen(false)
        }}
      />
    )
  }

  // The panel's accessible name is the trigger's, overridable via `aria-label`.
  const panelLabel = ariaLabel ?? (typeof label === "string" ? label : undefined)

  return (
    <Popup open={effectiveOpen} onOpenChange={setOpen} placement={placement} hasPopup="menu">
      <Popup.Trigger asChild disabled={disabled}>
        <PressableSurface
          as="button"
          type="button"
          ref={mergedTriggerRef}
          {...(isButton ? glassAttrs : {})}
          aria-label={ariaLabel}
          aria-disabled={disabled || undefined}
          data-style={style}
          data-variant={isButton ? "glass" : undefined}
          data-size={size}
          data-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          onKeyDown={onTriggerKeyDown}
          className={[
            "lq-menu-trigger",
            isButton ? "lq-button lq-menu-trigger--button lq-menu-pill" : "lq-menu-trigger--menu",
            isButton ? glassClassName : className,
          ]
            .filter(Boolean)
            .join(" ")}
          contentClassName="lq-menu-label"
          leadingIcon={
            icon !== undefined ? (
              <span className="lq-menu-trigger-icon" aria-hidden="true">
                {icon}
              </span>
            ) : undefined
          }
        >
          {label}
        </PressableSurface>
      </Popup.Trigger>

      {mounted ? (
        <Popup.Content role="menu" ref={panelRef} material="frosted" aria-label={panelLabel} className="lq-menu-panel">
          <div className="lq-menu-items" ref={topItemsRef}>
            {openSubmenuNode !== undefined
              ? renderSubmenuLevel(openSubmenuNode)
              : topNodes.map((node) => renderNode(node, topIndexById, topActiveId))}
          </div>
        </Popup.Content>
      ) : null}
    </Popup>
  )
}
