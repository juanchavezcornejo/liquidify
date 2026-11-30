"use client"

/**
 * ContextMenu — the anchored action menu of the `@liquidify/react` package
 * (LQ-721).
 *
 * The web analogue of SwiftUI `.contextMenu` / UIKit
 * `UIContextMenuInteraction`: an **invisible wrapper** around arbitrary
 * `children` (the "source"). A long-press, right-click, or keyboard press
 * (`useLongPress`, `src/shared/long-press.tsx`) lifts and slightly scales the
 * source and blooms a glass menu of role-coded action rows anchored to it —
 * composing the shared {@link Popup} primitive for the panel (portal,
 * anchoring, dismissal, ARIA) and its own source-lift + `preview` swap on top.
 * An optional `preview` render-prop swaps the lifted source with a floating
 * preview while the menu is open. Tapping an item, tapping outside, or `Escape`
 * closes the menu and returns the source to rest.
 *
 * Unlike {@link ActionSheet} — the other Popup-composing menu, opened by a
 * click — ContextMenu is opened by a hold/right-click/keyboard gesture: Popup's
 * own click-toggle trigger is deliberately disabled (the source's
 * `Popup.Trigger` wrapper uses `toggleOnClick={false}`) and the source
 * instead drives Popup's `open` state, controlled, from `useLongPress`'s
 * handlers. Neither carries a scrim — the page stays visible and dismissal is
 * an outside tap / `Escape` (Popup's machinery).
 *
 * @remarks
 * Spec: LQ-721. `ContextMenuProps extends PresentationalProps<HTMLDivElement>`
 * (ADR-0023) — ContextMenu is a presentational surface, so the consumer may
 * choose the panel's glass `material` (default `frosted`, matching
 * Alert/ActionSheet). The base is tint-free (P0.B6): items take the
 * `default`/`destructive` role palette, so there is no `tint` axis to accept —
 * `tint=` type-rejects. The forwarded `ref` targets the **source host**
 * `.lq-context-menu-source` (the invisible `<div>` wrapper), narrowed to
 * `Ref<HTMLDivElement>` (charter §4): it is the component's stable semantic root
 * and is **always attached, open or closed** — never the portalled panel that
 * is `null` while closed.
 * The panel's surface is the Liquid Glass material rendered by Popup's
 * `GlassPrimitive` (glass is obligatory, ADR-0012/D3); ContextMenu styles its
 * content only — the source lift and the item rows — never the glass layer
 * itself. The open state is a *presentation* triad
 * (`open`/`defaultOpen`/`onOpenChange`, ADR-0015), owned by the shared
 * {@link useControllableState} machine and forwarded to Popup as controlled;
 * ContextMenu carries no value-bearing axis. Each item carries a required stable
 * `id` (the shared collection contract, `src/shared/collection`, §16.6): rows
 * key on `id`, duplicate labels are permitted, a duplicate `id` is a dev error,
 * and the roving cursor reconciles by `id` on removal / disable / reorder.
 * ContextMenu and Picker's `menu` option render their rows via the shared
 * `MenuRow` primitive (`src/shared/menu-row.tsx`) so every menu in the library
 * is one surface; migrating ActionSheet's own inline rows onto it is a deferred
 * follow-up (spec.md §Out of scope). Geometry + colour resolve through
 * `var(--lq-*)` tokens via `data-*` selectors in `styles.css` (ADR-0003).
 *
 * @example
 * ```tsx
 * <ContextMenu
 *   items={[
 *     { id: "copy", label: "Copy", onClick: copy },
 *     { id: "delete", label: "Delete", role: "destructive", onClick: remove },
 *   ]}
 * >
 *   <MessageBubble />
 * </ContextMenu>
 * ```
 */
import type { GlassMaterial } from "@liquidify/glass"
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { requireAccessibleName } from "../../shared/consumer-text"
import { edgeIndex, stepIndex } from "../../shared/list-navigation"
import { useLongPress } from "../../shared/long-press"
import { MenuRow } from "../../shared/menu-row"
import { Popup, type PopupPlacement } from "../../shared/popup"
import type { LabelProps } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

export type { PresentationalProps } from "../../liquid-component-props"

/** The role of an item — drives its label/icon colour (ADR-0019). */
export type ContextMenuItemRole = "default" | "destructive"

/** Which side of the source the panel sits on — a public alias of the internal Popup placement. */
export type ContextMenuPlacement = PopupPlacement

/** One row in a {@link ContextMenu}. */
export interface ContextMenuItem {
  /**
   * Stable, consumer-supplied identity (never an array index): rows key on it,
   * so duplicate labels are permitted and the roving cursor reconciles by `id`
   * on removal / disable / reorder. A duplicate `id` is a dev-mode error
   * (§16.6, the shared collection contract).
   */
  readonly id: string
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Optional leading icon slot. */
  readonly icon?: ReactNode
  /** Semantic role: `default` (plain) or `destructive` (red). Defaults to `default`. */
  readonly role?: ContextMenuItemRole
  /** Runs once with the native click event. preventDefault() cancels automatic dismissal. */
  readonly onClick?: (event: MouseEvent<HTMLDivElement>) => void
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
}

/** Props for {@link ContextMenu}. */
interface ContextMenuBaseProps extends PresentationalProps<HTMLDivElement> {
  /** The source (`children` role: `trigger`) — wrapped invisibly, wired with the three `useLongPress` open gestures. */
  readonly children: ReactNode

  /**
   * Panel glass material. Defaults to `"frosted"`, including inside a Material
   * provider; pass a material explicitly to override this component default.
   * @defaultValue `"frosted"`
   */
  readonly material?: GlassMaterial

  /** The menu's action rows; each carries a stable `id` (§16.6). */
  readonly items: readonly ContextMenuItem[]

  /** Render-prop; when supplied, replaces the lifted source while the menu is open. */
  readonly preview?: () => ReactNode

  /** Which side of the source the panel sits on. Forwarded to Popup. Defaults to `"bottom"`. */
  readonly placement?: ContextMenuPlacement

  /** Controlled open state. Passing it switches ContextMenu to controlled mode. */
  readonly open?: boolean

  /** Uncontrolled seed for the open state (default `false`). */
  readonly defaultOpen?: boolean

  /** Fires with the next open state on every open/close path. */
  readonly onOpenChange?: (open: boolean) => void

  /** Consumer-owned source/menu name; required unless aria-labelledby is supplied. */
  readonly "aria-label"?: string
  readonly "aria-labelledby"?: string

  /** Per-instance typography override spread last into every item's label (ADR-0028), applied uniformly over all rows. */
  readonly labelProps?: LabelProps
}

interface ContextMenuLabelProps extends ContextMenuBaseProps {
  readonly "aria-label": string
}
interface ContextMenuReferenceProps extends ContextMenuBaseProps {
  readonly "aria-labelledby": string
}
export type ContextMenuProps = ContextMenuLabelProps | ContextMenuReferenceProps

/** The id of the first enabled row, or `undefined` when the list is empty / all-disabled. */
const firstEnabledId = (rows: readonly ContextMenuItem[]): string | undefined =>
  rows.find((it) => it.disabled !== true)?.id

/**
 * The anchored action menu. See {@link ContextMenuProps}.
 */
export const ContextMenu = ({
  children,
  items,
  preview,
  placement = "bottom",
  open,
  defaultOpen = false,
  onOpenChange,
  material,
  perf,
  className,
  labelProps,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ref,
}: ContextMenuProps): ReactElement => {
  // The open-state presentation triad, owned by the shared controllable-state
  // machine (§6.1): controlled via `open`, uncontrolled via `defaultOpen`,
  // notifying `onOpenChange` once per accepted change. Forwarded to Popup as
  // controlled — the component owns the state so the source lift / preview swap
  // and the roving cursor read the same resolved value Popup renders against.
  requireAccessibleName(ariaLabel, ariaLabelledby, "ContextMenu")
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "ContextMenu",
    propName: "open",
  })

  const openMenu = useCallback((): void => setOpen(true), [setOpen])
  const longPress = useLongPress(openMenu)

  // Collection identity (§16.6, the shared contract): dedupe rows by their
  // consumer `id` (first occurrence wins) and dev-error on a duplicate id. This
  // replaces the previous role+label keying — duplicate labels are now fine.
  const rows = resolveCollection(items, "ContextMenu")

  // APG menu keyboard model: roving DOM focus across the ENABLED items
  // (disabled rows are skipped, mirroring ActionSheet/Picker). The cursor is
  // tracked by row `id`, not index, so a mutation (removal / disable / reorder)
  // re-resolves it to a valid enabled row rather than pointing at a stale slot.
  // The panel is portalled, so it is queried through the items-container ref.
  const itemsRef = useRef<HTMLDivElement>(null)
  const menuOwnsFocus = useRef(true)
  const focusSessionOpen = useRef(false)
  // Lazy seed: if the menu is already open at mount (`defaultOpen` /
  // controlled `open`), the cursor starts on the first enabled row — no
  // transient frame parks it on index 0 (§7 A).
  const [rawActiveId, setRawActiveId] = useState<string | undefined>(() =>
    resolvedOpen ? firstEnabledId(rows) : undefined,
  )

  // Reconcile every render (§7 B): re-resolve the cursor id against the current
  // rows (removal → gone, disable → next enabled, reorder → same id). A cursor
  // that resolves to nothing while rows remain falls back to the first enabled
  // row, so an open menu always parks focus on a real, enabled row (or nowhere
  // when every row is disabled / the list is empty).
  const activeId = resolvedOpen ? (resolveActiveId(rows, rawActiveId) ?? firstEnabledId(rows)) : undefined
  const activeIndex = rows.findIndex((it) => it.id === activeId)

  // Reset the roving cursor on close so a reopen re-seeds to the first enabled
  // row rather than restoring the last-focused one.
  useEffect(() => {
    if (!resolvedOpen) setRawActiveId(undefined)
  }, [resolvedOpen])

  // Move real DOM focus onto the active row whenever it changes while open.
  useEffect(() => {
    const wasOpen = focusSessionOpen.current
    focusSessionOpen.current = resolvedOpen
    if (!resolvedOpen || activeId === undefined) return
    if (wasOpen && !menuOwnsFocus.current) return
    itemsRef.current?.querySelector<HTMLElement>(`[data-menu-row-index="${activeIndex}"]`)?.focus()
  }, [resolvedOpen, activeIndex, activeId])

  // Roving navigation over the id-keyed rows, delegated to the shared leaf
  // `list-navigation` helpers (skip-disabled, clamp-at-ends, -1 sentinel).
  const navItems = rows.map((it) => ({ value: it.id, disabled: it.disabled }))
  const setActiveByIndex = (index: number): void => setRawActiveId(rows[index]?.id)
  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === "Tab") menuOwnsFocus.current = false
    const cur = rows.findIndex((it) => it.id === activeId)
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveByIndex(stepIndex(navItems, cur, 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveByIndex(stepIndex(navItems, cur, -1))
    } else if (e.key === "Home") {
      e.preventDefault()
      setActiveByIndex(edgeIndex(navItems, 1))
    } else if (e.key === "End") {
      e.preventDefault()
      setActiveByIndex(edgeIndex(navItems, -1))
    }
  }

  // closed → rest (no data-state); armed → the pointer-hold/keyboard press-arm
  // scale; open → the lifted (or preview-swapped) source.
  const sourceState = resolvedOpen ? "open" : longPress.armed ? "armed" : undefined
  const sourceContent = resolvedOpen && preview !== undefined ? preview() : children

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} ariaLinkage="contextmenu">
      <Popup.Trigger asChild toggleOnClick={false}>
        {/* biome-ignore lint/a11y/useSemanticElements: preserve the invisible div source and its public HTMLDivElement ref around arbitrary native descendants. */}
        <div
          role="group"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          className="lq-context-menu-source"
          data-state={sourceState}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the named context-action group owns Enter, Space and ContextMenu keyboard gestures.
          tabIndex={0}
          ref={ref}
          {...longPress.handlers}
        >
          {sourceContent}
        </div>
      </Popup.Trigger>

      <Popup.Content
        role="menu"
        closeOnFocusOut
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-context-menu-panel", className].filter(Boolean).join(" ")}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
      >
        <div
          className="lq-context-menu-items"
          ref={itemsRef}
          onFocusCapture={() => {
            menuOwnsFocus.current = true
          }}
          onBlurCapture={(event) => {
            if (event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget))
              menuOwnsFocus.current = false
          }}
        >
          {rows.map((item, index) => (
            <MenuRow
              key={item.id}
              ariaRole="menuitem"
              label={item.label}
              leading={item.icon}
              destructive={item.role === "destructive"}
              disabled={item.disabled}
              index={index}
              active={item.id === activeId}
              labelProps={labelProps}
              onClick={(event) => {
                item.onClick?.(event)
                if (!event.defaultPrevented) setOpen(false)
              }}
              onKeyDown={onMenuKeyDown}
            />
          ))}
        </div>
      </Popup.Content>
    </Popup>
  )
}
