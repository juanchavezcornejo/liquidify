"use client"

import { Children, type ReactElement, type ReactNode, useLayoutEffect, useRef, useState } from "react"
import { resolveCollection } from "./collection/collection"
import { readItemChildren } from "./collection/item-children"
import { type LabelProps, TextLabel } from "./text-label"

/**
 * Props shared by both arms of {@link TabsItemProps} — the cell's visible
 * anatomy, independent of whether the cell is a tab button or a nav anchor.
 */
interface TabsItemCommonProps {
  /** Visible tab label, routed through `Text` (`variant="caption"`). */
  readonly label: ReactNode

  /**
   * Displays the required decorative icon above the label. The label supplies the accessible name.
   */
  readonly icon: ReactNode

  /**
   * Optional badge value — a red notification capsule pinned to the icon's
   * top-right corner (`.badge(_:)` analogue). Accepts a number (`8`) or a
   * string (`"!"`), mirroring SwiftUI's two `.badge` overloads.
   */
  readonly badge?: number | string

  /**
   * When `true`, this tab is greyed, ignores taps, and is keyboard-skipped.
   * @defaultValue false
   */
  readonly disabled?: boolean
}

/**
 * Tab arm of {@link TabsItemProps} — the classic switcher cell. `value` is the
 * stable controlled key AND the collection identity (§16.6); `children` is the
 * panel content Tabs mounts while this tab is selected. `href` is excluded (not
 * merely unused) so the two arms discriminate cleanly, exactly as Link's
 * navigation/action union.
 */
export interface TabsItemTabProps extends TabsItemCommonProps {
  /**
   * Stable, **unique** key — the collection identity (§16.6) AND the controlled
   * value committed when this tab is selected. Resolved through the shared
   * `shared/collection` contract; duplicate `value`s across `.Item`s are a
   * dev-mode `console.error` (first wins, later duplicates are dropped).
   * Identity is `value`, never the label, so two tabs may share a visible label.
   */
  readonly value: string

  /** Excluded on the tab arm — an `href` makes the item a navigation link. */
  readonly href?: undefined

  /** The panel content Tabs mounts when this tab is selected. */
  readonly children?: ReactNode
}

/**
 * Navigation arm of {@link TabsItemProps} — a real destination. The cell
 * renders as an `<a href>` inside a `<nav>` landmark: SEO-crawlable,
 * middle-click / ⌘-click / copy-link all native. The selected link is marked
 * `aria-current="page"`, never `aria-selected`.
 */
export interface TabsItemNavProps extends TabsItemCommonProps {
  /** Makes the item a navigation link to this destination. */
  readonly href: string

  /**
   * Optional identity override — the collection id and the value committed on
   * activation. Defaults to {@link TabsItemNavProps.href}, which is already the
   * natural stable key of a navigation item.
   */
  readonly value?: string

  /**
   * Excluded — a navigation item has no panel; the destination page IS the
   * content. Passing children anyway is a dev-mode `console.error` and the
   * content is dropped.
   */
  readonly children?: undefined
}

/**
 * Props for {@link Tabs.Item} — one cell of a {@link Tabs}, supplied as a
 * child. A discriminated union on `href` (the Link precedent): without it the
 * item is a tab (button + panel); with it the item is a navigation link.
 */
export type TabsItemProps = TabsItemTabProps | TabsItemNavProps

/**
 * One tab of a {@link Tabs}, passed as a child via the compound accessor
 * `Tabs.Item`.
 *
 * A typed marker — it renders **nothing** on its own. The parent {@link Tabs}
 * reads each child's {@link TabsItemProps} (via `Children.toArray`, filtering to
 * `type === Tabs.Item`) to build the tab buttons, drive the lens, and mount the
 * active panel. This is the only way to describe tabs; there is no `items`
 * data-array prop.
 *
 * @example
 * ```tsx
 * <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
 *   <HomePanel />
 * </Tabs.Item>
 * ```
 */
export const TabsItem = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const TabsItem = (_props: TabsItemProps): null => null
  TabsItem.displayName = "Tabs.Item"
  return TabsItem
})()

/**
 * Internal resolved tab model — one tab read off a {@link Tabs.Item} child (its
 * `content` is the child's `children`). Not part of the public surface.
 *
 * Carries `id` (mirroring `value`) so the model is both a `NavItem`
 * (`shared/list-navigation`) and a `CollectionItem` (`shared/collection`): the
 * `value` IS the collection identity (§16.6), so no separate `id` prop is added
 * to the public surface — the two fields are the same string.
 */
export interface Tab {
  readonly id: string
  readonly value: string
  readonly label: ReactNode
  readonly icon: ReactNode
  readonly badge?: number | string
  /**
   * @defaultValue false
   */
  readonly disabled?: boolean
  readonly content: ReactNode
  /** Present on every item in navigation mode; absent in tab mode. */
  readonly href?: string
}

/**
 * The identity of one `Tabs.Item` — its `value`, else (navigation arm) its
 * `href`. Narrows on the `href` discriminant so the tab arm's required `value`
 * types straight through.
 */
const identityOf = (item: TabsItemProps): string => (item.href === undefined ? item.value : (item.value ?? item.href))

/** Resolve one consistent navigation or tab collection with stable identities. */
export const resolveTabItems = (
  children: ReactNode,
  defaultValue: string | undefined,
  contentPlacementProp: "top" | "bottom" | undefined,
): { readonly navMode: boolean; readonly items: readonly Tab[] } => {
  // Read the tabs off the Tabs.Item children (each marker's props ARE its tab,
  // and its `children` ARE that tab's panel). Only `.Item` children count; any
  // other node is a dev-mode error (charter §8 `items` role) and is filtered.
  //
  // `value` IS the collection identity (§16.6): map it to `id` at this call site
  // (no separate `id` prop) and run `resolveCollection` — dev-validated
  // duplicate-`value` rejection, first-wins in every environment.
  const rawItems = readItemChildren<TabsItemProps>(children, TabsItem, "Tabs")

  // The bar's mode follows its FIRST item (the collection first-wins
  // philosophy): every item carrying `href` is a navigation bar, none is a tab
  // switcher, and a mixed list is a dev-mode error with the minority arm
  // dropped — a bar that is half links, half tabs has no coherent ARIA story.
  const navMode = rawItems[0]?.href !== undefined
  const conforming = rawItems.filter((item) => (item.href !== undefined) === navMode)
  if (process.env.NODE_ENV !== "production" && conforming.length !== rawItems.length) {
    const { error: reportMixedItems } = console
    reportMixedItems(
      "[Tabs] `Tabs.Item` children must be all-tab or all-link — mixing `href` and non-`href` items has no coherent ARIA. The bar follows its first item's mode; mismatched items are dropped.",
    )
  }
  if (process.env.NODE_ENV !== "production" && navMode) {
    const { error: reportNavMisuse } = console
    if (conforming.some((item) => item.children != null)) {
      reportNavMisuse(
        "[Tabs] a `Tabs.Item` with `href` renders no panel — the destination page IS the content. Its `children` are ignored.",
      )
    }
    if (defaultValue !== undefined) {
      reportNavMisuse(
        "[Tabs] `defaultValue` is invalid in navigation mode — selection is route-derived; pass the current route as `value`. The prop is ignored.",
      )
    }
    if (contentPlacementProp !== undefined) {
      reportNavMisuse("[Tabs] `contentPlacement` is invalid in navigation mode — no panel exists. The prop is ignored.")
    }
  }

  const items: readonly Tab[] = resolveCollection(
    conforming.map((item) => ({
      id: identityOf(item),
      value: identityOf(item),
      label: item.label,
      icon: item.icon,
      badge: item.badge,
      disabled: item.disabled,
      content: navMode ? undefined : item.children,
      href: item.href,
    })),
    "Tabs",
  )

  return { navMode, items }
}

/** Shared label, icon, and badge anatomy for tab buttons and navigation links. */
export const TabsCellContent = ({
  item,
  labelProps,
}: {
  readonly item: Tab
  readonly labelProps?: LabelProps
}): ReactElement => (
  <>
    <TextLabel variant="caption" color="inherit" className="lq-tabs-label" {...labelProps}>
      {item.label}
    </TextLabel>
    <span className="lq-tabs-icon-slot">
      <span aria-hidden="true" className="lq-tabs-icon">
        {item.icon}
      </span>
      {item.badge != null && <span className="lq-tabs-badge">{item.badge}</span>}
    </span>
  </>
)

export function TabsPanel({
  id,
  labelledBy,
  children,
}: {
  id: string
  labelledBy: string
  children: ReactNode
}): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const [hasContent, setHasContent] = useState(() =>
    Children.toArray(children).some((child) => typeof child !== "string" || child.trim() !== ""),
  )

  useLayoutEffect(() => {
    const panel = ref.current
    if (panel === null) return
    // React children can render nothing or add content after the panel mounts.
    const sync = () => setHasContent(panel.childElementCount > 0 || Boolean(panel.textContent?.trim()))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(panel, { childList: true, characterData: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      tabIndex={hasContent ? 0 : undefined}
      className="lq-tabs-panel"
    >
      {children}
    </div>
  )
}
