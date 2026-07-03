"use client"

/**
 * ContextMenu — the anchored, scrim-backed action menu of the
 * `@liquidify/react` package (LQ-721).
 *
 * The web analogue of SwiftUI `.contextMenu` / UIKit
 * `UIContextMenuInteraction`: an **invisible wrapper** around arbitrary
 * `children` (the "source"). A long-press, right-click, or keyboard press
 * (`useLongPress`, `src/shared/long-press.tsx`) lifts and slightly scales the
 * source, dims the rest of the page behind a full-screen scrim, and blooms a
 * glass menu of role-coded action rows anchored to the source — composing the
 * shared {@link Popup} primitive for the panel (portal, anchoring, dismissal,
 * ARIA) and its own scrim + source-lift + `preview` swap on top. An optional
 * `preview` render-prop swaps the lifted source with a floating preview while
 * the menu is open. Tapping an item, the scrim, or `Escape` closes the menu
 * and returns the source to rest.
 *
 * Unlike {@link ActionSheet} — the other Popup-composing menu, opened by a
 * click and carrying no scrim — ContextMenu is always scrim-backed and opened
 * by a hold/right-click/keyboard gesture rather than a click: Popup's own
 * click-toggle trigger is deliberately disabled (the source's `Popup.Trigger`
 * wrapper opts out via its `disabled` prop) and the source instead drives
 * Popup's `open` state, controlled, from `useLongPress`'s handlers.
 *
 * @remarks
 * Spec: LQ-721. `ContextMenuProps extends PresentationalProps` (ADR-0023) —
 * ContextMenu is a presentational surface, so the consumer may choose the
 * panel's glass `material` (default `frosted`, matching Alert/ActionSheet).
 * The panel's surface is the Liquid Glass material rendered by Popup's
 * `GlassPrimitive` (glass is obligatory, ADR-0012/D3); ContextMenu styles its
 * content only — the scrim, the source lift, and the item rows — never the
 * glass layer itself. The open state is a *presentation* triad
 * (`open`/`defaultOpen`/`onOpenChange`, ADR-0015), forwarded to Popup as
 * controlled; ContextMenu carries no value-bearing axis. Both
 * {@link ContextMenu} and {@link ActionSheet} render their rows via the
 * shared `MenuRow` primitive (`src/shared/menu-row.tsx`) so the two menus
 * read as one family; migrating ActionSheet's own inline rows onto it is a
 * deferred follow-up (spec.md §Out of scope). Geometry + colour resolve
 * through `var(--lq-*)` tokens via `data-*` selectors in `styles.css`
 * (ADR-0003).
 *
 * @example
 * ```tsx
 * <ContextMenu
 *   items={[
 *     { label: "Copy", onPress: copy },
 *     { label: "Delete", role: "destructive", onPress: remove },
 *   ]}
 * >
 *   <MessageBubble />
 * </ContextMenu>
 * ```
 */
import { useThemeContext } from "@liquidify/glass"
import {
  type AnimationEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import type { PresentationalProps } from "../../liquid-component-props"
import { useLongPress } from "../../shared/long-press"
import { MenuRow, type MenuRowRole } from "../../shared/menu-row"
import { Popup, type PopupPlacement } from "../../shared/popup"
import "../../styles.css"

export type { PresentationalProps } from "../../liquid-component-props"

/** The role of an item — drives its label/icon colour (ADR-0019). Alias of {@link MenuRowRole}. */
export type ContextMenuItemRole = MenuRowRole

/** Which side of the source the panel sits on — a public alias of the internal Popup placement. */
export type ContextMenuPlacement = PopupPlacement

/** One row in a {@link ContextMenu}. */
export interface ContextMenuItem {
  /** The visible row label (also its accessible name). */
  readonly label: string
  /** Optional leading icon slot. */
  readonly icon?: ReactNode
  /** Semantic role: `default` (plain) or `destructive` (red). Defaults to `default`. */
  readonly role?: ContextMenuItemRole
  /** Run when the row is activated; the menu then closes. */
  readonly onPress?: () => void
  /** Disable the row — dimmed, `aria-disabled`, skipped by roving focus, not activatable. */
  readonly disabled?: boolean
}

/** Props for {@link ContextMenu}. */
export interface ContextMenuProps extends PresentationalProps {
  /** The source — wrapped invisibly, wired with the three `useLongPress` open gestures. */
  readonly children: ReactNode

  /** The menu's action rows. */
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
}

/**
 * The anchored, scrim-backed action menu. See {@link ContextMenuProps}.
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
}: ContextMenuProps): ReactElement => {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const resolvedOpen = isControlled ? open : internalOpen

  const setOpen = useCallback(
    (next: boolean): void => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  const openMenu = useCallback((): void => setOpen(true), [setOpen])
  const longPress = useLongPress(openMenu)

  // APG menu keyboard model: roving DOM focus across the ENABLED items
  // (disabled rows are skipped, mirroring ActionSheet/Picker). The panel is
  // portalled, so it is queried through the items-container ref rather than
  // threading a panel ref out of Popup.
  const itemsRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const openedEdge = useRef(false)

  const enabled = items.flatMap((it, i) => (it.disabled === true ? [] : [i]))
  const moveActive = (cur: number, dir: 1 | -1): number => {
    const next = enabled.indexOf(cur) + dir
    return next < 0 || next >= enabled.length ? cur : (enabled[next] as number)
  }

  // Opening seeds the cursor to the first ENABLED item (APG: open + focus
  // first). Guarded to the open EDGE so a parent re-render (new `items`
  // identity) does not reset the cursor mid-navigation.
  useEffect(() => {
    if (!resolvedOpen) {
      openedEdge.current = false
      return
    }
    if (openedEdge.current) return
    openedEdge.current = true
    setActiveIndex(items.findIndex((it) => it.disabled !== true))
  }, [resolvedOpen, items])

  // Move real DOM focus onto the active row whenever it changes while open.
  useEffect(() => {
    if (!resolvedOpen) return
    itemsRef.current?.querySelector<HTMLElement>(`[data-menu-row-index="${activeIndex}"]`)?.focus()
  }, [resolvedOpen, activeIndex])

  const onMenuKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((i) => moveActive(i, 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((i) => moveActive(i, -1))
    } else if (e.key === "Home") {
      e.preventDefault()
      setActiveIndex(enabled[0] ?? -1)
    } else if (e.key === "End") {
      e.preventDefault()
      setActiveIndex(enabled.at(-1) ?? -1)
    }
  }

  // Keep the scrim mounted through its own exit animation (mirrors Overlay's
  // `exiting` pattern): on open→closed we flag `exiting` (unless reduced
  // motion / no matchMedia, where there is nothing to await) and unmount on
  // the scrim's own animationend instead of synchronously.
  const [scrimExiting, setScrimExiting] = useState(false)
  const wasOpen = useRef(resolvedOpen)
  useEffect(() => {
    const canAnimate =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (wasOpen.current && !resolvedOpen && canAnimate) setScrimExiting(true)
    if (resolvedOpen) setScrimExiting(false)
    wasOpen.current = resolvedOpen
  }, [resolvedOpen])

  // The scrim is a SEPARATE portal from Popup's own (internal) one, so it
  // needs its own color-scheme re-stamp for `light-dark()` to resolve outside
  // the <Theme> DOM subtree — mirrors Overlay's callback-ref stamp.
  const scrimRef = useRef<HTMLDivElement>(null)
  const theme = useThemeContext()
  const themeScheme = theme === null ? undefined : theme.type === "system" ? "light dark" : theme.type
  const setScrimRoot = useCallback(
    (el: HTMLDivElement | null): void => {
      scrimRef.current = el
      if (el === null) return
      if (themeScheme !== undefined) el.style.setProperty("color-scheme", themeScheme)
      else el.style.removeProperty("color-scheme")
    },
    [themeScheme],
  )

  const onScrimAnimationEnd = (e: AnimationEvent<HTMLDivElement>): void => {
    if (e.target === scrimRef.current && !resolvedOpen) setScrimExiting(false)
  }

  // closed → rest (no data-state); armed → the pointer-hold/keyboard press-arm
  // scale; open → the lifted (or preview-swapped) source above the scrim.
  const sourceState = resolvedOpen ? "open" : longPress.armed ? "armed" : undefined
  const sourceContent = resolvedOpen && preview !== undefined ? preview() : children

  return (
    <Popup open={resolvedOpen} onOpenChange={setOpen} placement={placement} hasPopup="menu">
      <Popup.Trigger asChild disabled>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a focusable gesture host, not a semantic button — a native <button> can't host arbitrary nested interactive `children`, and role="button" would double up with a `children` that is itself a button/link; the keyboard-openable affordance is aria-haspopup/aria-expanded (from Popup.Trigger's merge) */}
        <div className="lq-context-menu-source" data-state={sourceState} tabIndex={0} {...longPress.handlers}>
          {sourceContent}
        </div>
      </Popup.Trigger>

      {resolvedOpen || scrimExiting
        ? createPortal(
            <div
              ref={setScrimRoot}
              className="lq-context-menu-scrim"
              data-state={resolvedOpen ? "open" : "closed"}
              aria-hidden="true"
              onPointerDown={() => setOpen(false)}
              onAnimationEnd={onScrimAnimationEnd}
            />,
            document.body,
          )
        : null}

      <Popup.Content
        role="menu"
        material={material ?? "frosted"}
        perf={perf}
        className={["lq-context-menu-panel", className].filter(Boolean).join(" ")}
        aria-label="Context menu"
      >
        <div className="lq-context-menu-items" ref={itemsRef}>
          {items.map((item, index) => (
            <MenuRow
              key={`${item.role ?? "default"}:${item.label}`}
              label={item.label}
              icon={item.icon}
              role={item.role}
              disabled={item.disabled}
              index={index}
              active={index === activeIndex}
              onPress={() => {
                item.onPress?.()
                setOpen(false)
              }}
              onKeyDown={onMenuKeyDown}
            />
          ))}
        </div>
      </Popup.Content>
    </Popup>
  )
}
