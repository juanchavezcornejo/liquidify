import { GlassPrimitive } from "@liquidify/glass"
import { Button, Icon, Text } from "@liquidify/react"
import { type ReactNode, useId, useRef, useState } from "react"
import "./lq-adaptive-app-layout.css"
import "./lq-visual-debug.css"
import { AppBar } from "./AppBar"
import { type BarLayoutSlots, type LayoutSlot, type LayoutSpacing, resolveLayoutSlot } from "./BarLayout"

export interface AdaptiveAppLayoutProps {
  appName: string
  title: string
  /** Caller-owned mobile and fallback navigation content; may be any React content. */
  navigation: ReactNode
  /** Desktop navigation surface (for example Sidebar); mobile retains navigation buttons. */
  sidebar?: LayoutSlot
  /** Include desktop sidebar navigation and its toggle. Defaults to true. */
  showSidebar?: boolean
  /** Optional text beside the desktop sidebar toggle, rendered only while open. */
  sidebarTitle?: string
  /** Shared outer spacing for navigation and toolbar. Defaults to regular (16px). */
  separation?: LayoutSpacing
  /** Shared space between bar controls and the sidebar toggle. Defaults to compact (8px). */
  gap?: LayoutSpacing
  /** Show a compact restore button when mobile navigation minimizes. */
  showCompactNavigation?: boolean
  children: ReactNode
  leading?: ReactNode
  actions?: ReactNode
  /** Omitted slots retain the default toolbar content; null explicitly clears a slot. */
  topBar?: BarLayoutSlots
  /** Optional bottom controls. Navigation remains the default middle slot on mobile. */
  bottomBar?: BarLayoutSlots
  sidebarFooter?: ReactNode
  /** Outline the entire layout and its descendants without affecting layout. */
  visualDebug?: boolean
  /** Web equivalents of compact tab minimization, immersive hiding, or pinned controls. */
  scrollBehavior?: "minimize" | "hide" | "pinned"
}

/** Copyable application template. Owns one scroll surface; navigation and content stay mounted across sizes. */
export function AdaptiveAppLayout({
  appName,
  title,
  navigation,
  sidebar,
  showSidebar = true,
  sidebarTitle,
  separation = "regular",
  gap = "compact",
  showCompactNavigation = true,
  children,
  leading,
  actions,
  topBar,
  bottomBar,
  sidebarFooter,
  visualDebug = false,
  scrollBehavior = "minimize",
}: AdaptiveAppLayoutProps) {
  const id = useId()
  const [collapsed, setCollapsed] = useState(false)
  const [sidebarHidden, setSidebarHidden] = useState(false)
  const last = useRef(0)
  const travel = useRef(0)
  const header = useRef<HTMLElement>(null)
  const navigationRef = useRef<HTMLElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const sidebarToggle = useRef<HTMLButtonElement>(null)
  const sidebarContent = resolveLayoutSlot(sidebar)

  return (
    <div
      className="lq-adaptive-app"
      data-separation={separation}
      data-gap={gap}
      data-top-gap={topBar?.gap ?? gap}
      data-lq-visual-debug={visualDebug || undefined}
      data-scroll-behavior={scrollBehavior}
      data-collapsed={collapsed}
      data-sidebar-hidden={sidebarHidden}
      data-sidebar-enabled={showSidebar}
      data-sidebar-title={(!sidebarHidden && !!sidebarTitle) || undefined}
      data-compact-navigation={showCompactNavigation}
    >
      <a className="lq-adaptive-skip" href={`#${id}-content`}>
        Skip to content
      </a>
      <main
        id={`${id}-content`}
        className="lq-adaptive-content"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: The scroll surface and skip-link target must be keyboard accessible.
        tabIndex={0}
        aria-label={title}
        onScroll={(event) => {
          const node = event.currentTarget
          // Clamp rubber-band overscroll, and accumulate small deltas without reacting to jitter.
          const y = Math.max(0, Math.min(node.scrollTop, node.scrollHeight - node.clientHeight))
          const delta = y - last.current
          last.current = y
          // Sidebar visibility belongs to its toggle, independently of mobile chrome.
          travel.current = Math.sign(delta) === Math.sign(travel.current) ? travel.current + delta : delta
          if (y < 32 || node.scrollHeight - node.clientHeight - y <= 1) {
            setCollapsed(false)
            travel.current = 0
            return
          }
          if (scrollBehavior === "pinned") return
          if (
            header.current?.contains(document.activeElement) ||
            navigationRef.current?.contains(document.activeElement) ||
            sidebarRef.current?.contains(document.activeElement)
          )
            return
          if (travel.current > 48) {
            setCollapsed(true)
            travel.current = 0
          }
          if (travel.current < -16) {
            setCollapsed(false)
            travel.current = 0
          }
        }}
      >
        {children}
      </main>

      <AppBar
        placement="top"
        ref={header}
        className="lq-adaptive-toolbar"
        aria-label="Top bar"
        onFocusCapture={() => setCollapsed(false)}
        gap={gap}
        slots={{
          ...topBar,
          start:
            topBar?.start !== undefined ? (
              topBar.start
            ) : (
              <div className="lq-adaptive-toolbar-leading">
                {leading}
                <span className="lq-adaptive-toolbar-title">{title}</span>
              </div>
            ),
          end: topBar?.end !== undefined ? topBar.end : <div className="lq-adaptive-actions">{actions}</div>,
        }}
      />

      <AppBar
        placement="bottom"
        ref={navigationRef}
        id={`${id}-navigation`}
        className="lq-adaptive-navigation"
        aria-label="Bottom bar"
        data-navigation-only={
          (bottomBar?.center === undefined && !bottomBar?.start && !bottomBar?.end && !bottomBar?.sidebar) || undefined
        }
        onFocusCapture={() => setCollapsed(false)}
        gap={gap}
        slots={{
          ...bottomBar,
          center:
            bottomBar?.center !== undefined ? (
              bottomBar.center
            ) : (
              <GlassPrimitive className="lq-adaptive-mobile-surface">
                <div className="lq-adaptive-mobile-navigation">
                  {navigation}
                  {showCompactNavigation && (
                    <Button
                      className="lq-adaptive-restore"
                      variant="glass"
                      aria-label="Expand navigation"
                      onPress={() => setCollapsed(false)}
                    >
                      {title}
                    </Button>
                  )}
                </div>
              </GlassPrimitive>
            ),
        }}
      />
      {showSidebar && (
        <aside
          ref={sidebarRef}
          className="lq-adaptive-navigation-stack"
          aria-label="App sidebar"
          onFocusCapture={() => setCollapsed(false)}
        >
          <div className="lq-adaptive-sidebar-controls">
            <Button
              ref={sidebarToggle}
              className="lq-adaptive-sidebar-toggle"
              variant="glass"
              leadingIcon={<Icon name="rectangle.split.2x1" />}
              aria-label={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
              aria-expanded={!sidebarHidden}
              aria-controls={`${id}-primary`}
              onPress={() => setSidebarHidden((hidden) => !hidden)}
            />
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
            <div id={`${id}-primary`} className="lq-adaptive-primary">
              {sidebarContent != null && typeof sidebarContent !== "boolean" && (
                <div className="lq-adaptive-desktop-sidebar" inert={sidebarHidden}>
                  {sidebarContent}
                </div>
              )}
              <div className="lq-adaptive-default-navigation">
                <div className="lq-adaptive-sidebar-heading">{appName}</div>
                {navigation}
                {sidebarFooter && <div className="lq-adaptive-sidebar-footer">{sidebarFooter}</div>}
              </div>
            </div>
          </GlassPrimitive>
        </aside>
      )}
    </div>
  )
}
