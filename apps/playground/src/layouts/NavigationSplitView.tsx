import {
  type AdaptiveBarState,
  type AdaptiveStateChange,
  NavigationSplitView as Layout,
  type NavigationSplitViewProps as LayoutProps,
} from "@liquidify/react"
import type { ReactNode } from "react"

export interface BarMinimizeOptions {
  navigation?: { label: string; expandLabel?: string; icon?: ReactNode }
  disabled?: boolean
  wide?: boolean
  resetKey?: string | number
}
export type NavigationSplitViewProps = LayoutProps & {
  minimize?: BarMinimizeOptions
  onScrollHide?: () => void
  onScrollShow?: () => void
  onScrollStateChange?: (change: AdaptiveStateChange<AdaptiveBarState>) => void
}

/** Compatibility recipe: existing stories explicitly retain their shared scroll policy. */
export function NavigationSplitView({
  minimize,
  onScrollHide,
  onScrollShow,
  onScrollStateChange,
  onPresentationChange,
  topBar,
  bottomBar,
  scrollBehavior = "minimize",
  showSidebar = true,
  ...props
}: NavigationSplitViewProps) {
  const defaults = { suspended: minimize?.disabled, wide: minimize?.wide, resetKey: minimize?.resetKey }
  return (
    <Layout
      {...props}
      compactPresentation="modal"
      showSidebar={showSidebar}
      sidebarToggleLabels={props.sidebarToggleLabels ?? { show: "Show sidebar", hide: "Hide sidebar" }}
      scrollBehavior={scrollBehavior}
      compactNavigation={
        minimize?.navigation
          ? {
              ...minimize.navigation,
              expandLabel:
                minimize.navigation.expandLabel ?? props.compactNavigation?.expandLabel ?? "Expand navigation",
            }
          : (props.compactNavigation ?? { label: "Navigation", expandLabel: "Expand navigation" })
      }
      topBar={topBar === null ? null : { ...defaults, ...topBar }}
      bottomBar={bottomBar === null ? null : { ...defaults, ...bottomBar }}
      onPresentationChange={(change) => {
        onPresentationChange?.(change)
        if (change.target !== "bottom") return
        if (change.current === "hidden") onScrollHide?.()
        if (change.previous === "hidden") onScrollShow?.()
        onScrollStateChange?.({ previous: change.previous, current: change.current, reason: change.reason })
      }}
    />
  )
}
