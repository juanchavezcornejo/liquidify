"use client"

import { GlassPrimitive } from "@liquidify/glass"
import { type ComponentPropsWithRef, type ReactNode, useId, useRef } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { AdaptiveLayoutProvider } from "../../shared/adaptive-layout-context"
import { useForwardedRef } from "../../shared/merge-refs"
import { resolveLayoutSlot } from "../../shared/resolve-layout-slot"
import {
  type AdaptiveBarOptions,
  type UseAdaptiveAppLayoutOptions,
  useAdaptiveAppLayout,
} from "../../shared/use-adaptive-app-layout"
import { AppBar } from "../app-bar/app-bar"
import type { BarLayoutSlots, LayoutSlot, LayoutSpacing } from "../bar-layout/bar-layout"
import { Button } from "../button/button"
import { MinimizableBarRegion } from "../minimizable-bar-region/minimizable-bar-region"
import { Text } from "../text/text"

export interface AdaptiveAppBarOptions extends BarLayoutSlots, AdaptiveBarOptions {
  props?: ComponentPropsWithRef<"header">
}

export interface AdaptiveAppLayoutProps
  extends ControlProps<HTMLDivElement>,
    Omit<ComponentPropsWithRef<"div">, "children" | "className" | "ref">,
    Pick<
      UseAdaptiveAppLayoutOptions,
      "scrollBehavior" | "sidebarOpen" | "defaultSidebarOpen" | "onSidebarOpenChange" | "onPresentationChange"
    > {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  appName?: string
  title?: string
  navigation?: LayoutSlot
  sidebar?: LayoutSlot
  /** Defaults to whether navigation or sidebar content was supplied. */
  showSidebar?: boolean
  sidebarTitle?: string
  /** Undefined supplies the standard toggle; null omits it. */
  sidebarToggle?: LayoutSlot
  sidebarProps?: ComponentPropsWithRef<"aside">
  sidebarContentProps?: ComponentPropsWithRef<"div">
  contentProps?: ComponentPropsWithRef<"main">
  separation?: LayoutSpacing
  gap?: LayoutSpacing
  showCompactNavigation?: boolean
  compactNavigation?: { label: string; icon?: ReactNode }
  children: ReactNode
  leading?: LayoutSlot
  actions?: LayoutSlot
  /** Null omits the entire bar. Undefined uses default content. */
  topBar?: AdaptiveAppBarOptions | null
  bottomBar?: AdaptiveAppBarOptions | null
  sidebarFooter?: LayoutSlot
  visualDebug?: boolean
  skipLinkLabel?: string
}

/** Adaptive placement with caller-owned content, independent bars, and optional scroll policies. */
export function AdaptiveAppLayout({
  appName,
  title,
  navigation,
  sidebar,
  showSidebar = sidebar != null || navigation != null,
  sidebarTitle,
  sidebarToggle,
  sidebarProps,
  sidebarContentProps,
  contentProps,
  separation = "regular",
  gap = "compact",
  showCompactNavigation = true,
  compactNavigation,
  children,
  leading,
  actions,
  topBar,
  bottomBar,
  sidebarFooter,
  visualDebug = false,
  scrollBehavior = "pinned",
  sidebarOpen,
  defaultSidebarOpen,
  onSidebarOpenChange,
  onPresentationChange,
  skipLinkLabel = "Skip to content",
  ref,
  className = "",
  ...rootProps
}: AdaptiveAppLayoutProps) {
  const id = useId()
  const [root, rootRef] = useForwardedRef(ref)
  const scrollRef = useRef<HTMLElement>(null)
  const layout = useAdaptiveAppLayout({
    rootRef: root,
    scrollRef,
    scrollBehavior,
    topBar: topBar ?? undefined,
    bottomBar: bottomBar ?? undefined,
    sidebarOpen,
    defaultSidebarOpen,
    onSidebarOpenChange,
    onPresentationChange,
  })
  const resolve = (slot: LayoutSlot) => resolveLayoutSlot(slot, layout)
  const sidebarContent = resolve(sidebar)
  const nav = resolve(navigation)
  const sidebarHidden = !layout.sidebarOpen
  const mobileNavigation =
    nav == null ? null : (
      <GlassPrimitive className="lq-adaptive-mobile-surface">
        <div className="lq-adaptive-mobile-navigation">{nav}</div>
      </GlassPrimitive>
    )
  const defaultToggle = (
    <Button
      className="lq-adaptive-sidebar-toggle"
      variant="glass"
      leadingIcon={<Icon name="rectangle.split.2x1" />}
      aria-label={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
      aria-expanded={!sidebarHidden}
      aria-controls={`${id}-primary`}
      onPress={() => layout.setSidebarOpen(sidebarHidden, "toggle")}
    />
  )
  const contentId = contentProps?.id ?? `${id}-content`
  return (
    <AdaptiveLayoutProvider controller={layout}>
      <div
        {...layout.getRootProps(rootProps)}
        ref={rootRef}
        className={`lq-adaptive-app ${className}`}
        data-separation={separation}
        data-gap={gap}
        data-top-gap={topBar?.gap ?? gap}
        data-lq-visual-debug={visualDebug || undefined}
        data-scroll-behavior={scrollBehavior}
        data-top-state={layout.topBarState}
        data-bottom-state={layout.bottomBarState}
        data-collapsed={layout.topBarState === "hidden" && layout.bottomBarState === "hidden"}
        data-scroll-state={layout.bottomBarState}
        data-scroll-layout={layout.compactLayout ? "compact" : "wide"}
        data-sidebar-hidden={sidebarHidden}
        data-sidebar-enabled={showSidebar}
        data-sidebar-title={(!sidebarHidden && !!sidebarTitle) || undefined}
        data-compact-navigation={showCompactNavigation}
        data-top-bar={topBar !== null}
        data-bottom-bar={bottomBar !== null}
      >
        <a className="lq-adaptive-skip" href={`#${contentId}`}>
          {skipLinkLabel}
        </a>
        <main
          {...layout.getScrollProps(contentProps)}
          id={contentId}
          className={`lq-adaptive-content ${contentProps?.className ?? ""}`}
          aria-label={contentProps?.["aria-label"] ?? title}
        >
          {children}
        </main>
        {topBar !== null && (
          <AppBar
            {...layout.getBarProps("top", { "aria-label": "Top bar", ...topBar?.props })}
            placement="top"
            className={`lq-adaptive-toolbar ${topBar?.props?.className ?? ""}`}
            gap={gap}
            slots={{
              ...topBar,
              start:
                topBar?.start !== undefined ? (
                  topBar.start
                ) : (
                  <div className="lq-adaptive-toolbar-leading">
                    {resolve(leading)}
                    <span className="lq-adaptive-toolbar-title">{title}</span>
                  </div>
                ),
              end:
                topBar?.end !== undefined ? topBar.end : <div className="lq-adaptive-actions">{resolve(actions)}</div>,
            }}
          />
        )}
        {bottomBar !== null && (
          <AppBar
            {...layout.getBarProps("bottom", { "aria-label": "Bottom bar", ...bottomBar?.props })}
            placement="bottom"
            id={bottomBar?.props?.id ?? `${id}-navigation`}
            className={`lq-adaptive-navigation ${bottomBar?.props?.className ?? ""}`}
            gap={gap}
            data-navigation-only={
              (bottomBar?.center === undefined && !bottomBar?.start && !bottomBar?.end && !bottomBar?.sidebar) ||
              undefined
            }
            slots={{
              ...bottomBar,
              center:
                bottomBar?.center !== undefined ? (
                  bottomBar.center
                ) : showCompactNavigation && mobileNavigation ? (
                  <MinimizableBarRegion
                    className="lq-adaptive-mobile-region"
                    grow
                    expandLabel="Expand navigation"
                    compactLabel={compactNavigation?.label ?? "Navigation"}
                    compactIcon={compactNavigation?.icon}
                    items={[{ id: "navigation", content: mobileNavigation }]}
                  />
                ) : (
                  mobileNavigation
                ),
            }}
          />
        )}
        {showSidebar && (
          <aside
            {...sidebarProps}
            className={`lq-adaptive-navigation-stack ${sidebarProps?.className ?? ""}`}
            aria-label={sidebarProps?.["aria-label"] ?? "App sidebar"}
          >
            {/* biome-ignore lint/a11y/noStaticElementInteractions: Descendant focus restores the hidden toggle row, without adding an interactive wrapper. */}
            <div
              className="lq-adaptive-sidebar-controls"
              onFocus={() => layout.requestBarState("top", "expanded", "focus")}
            >
              {sidebarToggle === undefined ? defaultToggle : resolve(sidebarToggle)}
              {!sidebarHidden && sidebarTitle && (
                <Text className="lq-adaptive-sidebar-title" variant="headline" wrap="nowrap">
                  {sidebarTitle}
                </Text>
              )}
            </div>
            <GlassPrimitive
              className="lq-adaptive-navigation-surface"
              data-custom-sidebar={(sidebarContent != null && typeof sidebarContent !== "boolean") || undefined}
            >
              <div
                {...layout.getSidebarProps(sidebarContentProps)}
                id={`${id}-primary`}
                className={`lq-adaptive-primary ${sidebarContentProps?.className ?? ""}`}
                inert={sidebarHidden}
              >
                {sidebarContent != null && typeof sidebarContent !== "boolean" && (
                  <div className="lq-adaptive-desktop-sidebar" inert={sidebarHidden}>
                    {sidebarContent}
                  </div>
                )}
                <div className="lq-adaptive-default-navigation">
                  <div className="lq-adaptive-sidebar-heading">{appName}</div>
                  {nav}
                  {sidebarFooter && <div className="lq-adaptive-sidebar-footer">{resolve(sidebarFooter)}</div>}
                </div>
              </div>
            </GlassPrimitive>
          </aside>
        )}
      </div>
    </AdaptiveLayoutProvider>
  )
}

export {
  AdaptiveLayoutProvider,
  useAdaptiveLayoutContext,
  useAdaptiveLayoutInteraction,
} from "../../shared/adaptive-layout-context"
export { useAdaptiveAppLayout } from "../../shared/use-adaptive-app-layout"
