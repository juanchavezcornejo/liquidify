"use client"

import { useGlass } from "@liquidify/glass"
import {
  type CSSProperties,
  Fragment,
  type ReactElement,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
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
 * axis (items receive `onClick(event)` and dismiss unless default is prevented). Each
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
 *     { kind: "item", id: "copy", label: "Copy", onClick: copy },
 *     { kind: "item", id: "delete", label: "Delete", role: "destructive", onClick: remove },
 *   ]}
 * />
 * ```
 */
import { Icon } from "../../icon"
import type { SizedControlProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { stepIndex } from "../../shared/list-navigation"
import {
  firstEnabledId,
  flattenFocusable,
  lastEnabledId,
  type MenuNode,
  type MenuSubmenu,
  resolveSubmenuPath,
} from "../../shared/menu-tree"

export type { MenuItem, MenuItemRole, MenuNode, MenuSection, MenuSubmenu } from "../../shared/menu-tree"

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

  // A path of submenu identities, not a single top-level id: sections are
  // transparent to navigation and each submenu creates another focus scope.
  // Resolve against the live tree every render so a removed branch returns to
  // the nearest surviving parent instead of leaving an invisible active level.
  const [rawSubmenuPath, setRawSubmenuPath] = useState<readonly string[]>([])
  const openSubmenus = useMemo(() => resolveSubmenuPath(topNodes, rawSubmenuPath), [topNodes, rawSubmenuPath])
  const submenuPath = useMemo(() => openSubmenus.map((node) => node.id), [openSubmenus])
  const depth = openSubmenus.length
  const atTop = depth === 0
  const openSubmenuNode = openSubmenus.at(-1)
  const levelRows = useMemo(
    () => [topRows, ...openSubmenus.map((node) => flattenFocusable(node.items))],
    [topRows, openSubmenus],
  )
  const childRows = levelRows[depth] ?? []
  const childIndexById = new Map(childRows.map((r, i) => [r.id, i]))

  // Keep each ancestor's cursor on the submenu row it opened. Collapsing one
  // level then restores that immediate parent by stable identity. Reconcile all
  // levels on removal/disable/reorder using the existing top-level policy.
  const [rawActiveIds, setRawActiveIds] = useState<readonly (string | undefined)[]>([])
  const activeIds = useMemo(
    () => levelRows.map((rows, index) => resolveActiveId(rows, rawActiveIds[index]) ?? firstEnabledId(rows)),
    [levelRows, rawActiveIds],
  )
  const activeId = effectiveOpen ? activeIds[depth] : undefined
  const topActiveId = atTop ? activeId : undefined
  const subActiveId = atTop ? undefined : activeId

  useEffect(() => {
    if (!effectiveOpen) return
    // Persist reconciliation so a removed branch or row does not silently
    // become active again if the consumer later inserts the same id.
    if (rawSubmenuPath.length !== submenuPath.length) setRawSubmenuPath(submenuPath)
    if (rawActiveIds.length !== activeIds.length || rawActiveIds.some((id, index) => id !== activeIds[index])) {
      setRawActiveIds(activeIds)
    }
  }, [effectiveOpen, rawSubmenuPath, submenuPath, rawActiveIds, activeIds])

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
      setRawActiveIds([])
      setRawSubmenuPath([])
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

  // Move real DOM focus onto the current level's reconciled active row. A
  // level with no enabled rows keeps focus on the existing panel, allowing
  // ArrowLeft/Escape to work even when the prior row was removed.
  const focusSessionOpen = useRef(false)
  useEffect(() => {
    const wasOpen = focusSessionOpen.current
    focusSessionOpen.current = effectiveOpen
    if (!effectiveOpen || !mounted) return
    const active = document.activeElement
    if (wasOpen && active !== document.body && !panelRef.current?.contains(active)) return
    const rows = atTop ? topRows : childRows
    const container = atTop ? topItemsRef.current : submenuItemsRef.current
    const idx = rows.findIndex((r) => r.id === activeId)
    if (idx >= 0) container?.querySelector<HTMLElement>(`[data-menu-row-index="${idx}"]`)?.focus()
    else panelRef.current?.focus()
  }, [effectiveOpen, mounted, atTop, topRows, childRows, activeId])

  // One keyboard scope follows the currently visible drill-in level. Ordinary
  // command activation stays in MenuRow; submenu activation stays on its row.
  useEffect(() => {
    if (!effectiveOpen || !mounted) return
    const panel = panelRef.current
    if (panel === null) return
    const onKeyDown = (e: KeyboardEvent): void => {
      const rows = atTop ? topRows : childRows
      const cur = rows.findIndex((r) => r.id === activeId)
      const navItems = rows.map((r) => ({ value: r.id, disabled: r.disabled }))
      const setActive = (id: string | undefined): void => {
        setRawActiveIds((previous) => [...previous.slice(0, depth), id])
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        setActive(rows[stepIndex(navItems, cur, e.key === "ArrowDown" ? 1 : -1)]?.id)
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault()
        setActive(e.key === "Home" ? firstEnabledId(rows) : lastEnabledId(rows))
      } else if (e.key === "ArrowLeft" && !atTop) {
        e.preventDefault()
        setRawSubmenuPath(submenuPath.slice(0, -1))
        setRawActiveIds(activeIds.slice(0, depth))
      }
    }
    // Pointer/programmatic focus must reconcile the roving identity too. A
    // cancelled command can rerender its parent without moving back to row 0.
    const onFocusIn = (event: FocusEvent): void => {
      const target = event.target
      if (!(target instanceof Element)) return
      const row = target.closest<HTMLElement>("[data-menu-row-index]")
      const index = Number(row?.dataset.menuRowIndex ?? -1)
      const rows = atTop ? topRows : childRows
      const id = rows[index]?.id
      if (id !== undefined && id !== activeId) {
        setRawActiveIds((previous) => [...previous.slice(0, depth), id])
      }
    }
    panel.addEventListener("keydown", onKeyDown)
    panel.addEventListener("focusin", onFocusIn)
    return () => {
      panel.removeEventListener("keydown", onKeyDown)
      panel.removeEventListener("focusin", onFocusIn)
    }
  }, [effectiveOpen, mounted, atTop, topRows, childRows, activeId, depth, submenuPath, activeIds])

  // Open from the keyboard, seeding the cursor to the first (or, for ArrowUp,
  // last) enabled row so focus lands there once the panel mounts (§Interaction).
  const openFrom = (toLast: boolean): void => {
    setRawSubmenuPath([])
    setRawActiveIds([toLast ? lastEnabledId(topRows) : firstEnabledId(topRows)])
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

  // Drill into one level on the same panel, preserving its parent cursor.
  const openSubmenu = (node: MenuSubmenu): void => {
    if (!effectiveOpen) return
    setRawSubmenuPath([...submenuPath, node.id])
    setRawActiveIds([...activeIds.slice(0, depth), node.id, firstEnabledId(flattenFocusable(node.items))])
  }
  // Return one level and restore focus to the row that opened this submenu.
  const collapseSubmenu = (): void => {
    if (!effectiveOpen) return
    setRawSubmenuPath(submenuPath.slice(0, -1))
    setRawActiveIds(activeIds.slice(0, depth))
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
      onClick={opts.expanded ? collapseSubmenu : () => openSubmenu(node)}
      onKeyDown={(e) => {
        if (!effectiveOpen) return
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          if (opts.expanded) collapseSubmenu()
          else openSubmenu(node)
        } else if (!opts.expanded && e.key === "ArrowRight") {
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
        <Icon
          glyph={
            <path
              d={opts.expanded ? "m6 9 6 6 6-6" : "m9 6 6 6-6 6"}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          }
        />
      </span>
    </div>
  )

  /**
   * The drilled-in submenu level, rendered *in place* of the top level (the iOS
   * in-place drill-in, spec §Platforms): the collapse header, a hairline
   * separator above the children, and the children inside their own nested
   * `role="menu"` (the APG a11y contract). Every depth uses this same header /
   * separator / child-menu shape. The keyed array also preserves the existing
   * direct top-level parent's DOM node across its expand/collapse swap.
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
        onClick={(event) => {
          if (!effectiveOpen) return
          node.onClick?.(event)
          if (!event.defaultPrevented) setOpen(false)
        }}
      />
    )
  }

  // The panel's accessible name is the trigger's, overridable via `aria-label`.
  const triggerId = useId()

  return (
    <Popup open={effectiveOpen} onOpenChange={setOpen} placement={placement} hasPopup="menu">
      <Popup.Trigger asChild disabled={disabled}>
        <PressableSurface
          as="button"
          type="button"
          id={triggerId}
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
        <Popup.Content
          role="menu"
          ref={panelRef}
          material="frosted"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabel === undefined ? triggerId : undefined}
          focusOnOpen
          manageMenuFocus
          className="lq-menu-panel"
        >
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
