import {
  type AdaptiveBarState,
  type AdaptiveStateChange,
  AdaptiveAppLayout as Layout,
  type AdaptiveAppLayoutProps as LayoutProps,
} from "@liquidify/react"
import type { ReactNode } from "react"

export interface BarMinimizeOptions {
  navigation?: { label: string; icon?: ReactNode }
  disabled?: boolean
  wide?: boolean
  resetKey?: string | number
}
export interface AdaptiveAppLayoutProps extends LayoutProps {
  minimize?: BarMinimizeOptions
  onScrollHide?: () => void
  onScrollShow?: () => void
  onScrollStateChange?: (change: AdaptiveStateChange<AdaptiveBarState>) => void
}

/** Compatibility recipe: existing stories explicitly retain their shared scroll policy. */
export function AdaptiveAppLayout({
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
}: AdaptiveAppLayoutProps) {
  const defaults = { suspended: minimize?.disabled, wide: minimize?.wide, resetKey: minimize?.resetKey }
  return (
    <Layout
      {...props}
      showSidebar={showSidebar}
      scrollBehavior={scrollBehavior}
      compactNavigation={minimize?.navigation}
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
