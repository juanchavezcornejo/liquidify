"use client"

import { Children, type HTMLAttributes, type ReactNode, type Ref, useLayoutEffect, useRef } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { useAdaptiveLayoutContext } from "../../shared/adaptive-layout-context"
import { useForwardedRef } from "../../shared/merge-refs"
import { resolveLayoutSlot } from "../../shared/resolve-layout-slot"
import type { AdaptiveLayoutController } from "../../shared/use-navigation-split-view"

/** Render functions run during render and may return null to leave a slot empty. */
export type LayoutSlot = ReactNode | ((layout: AdaptiveLayoutController | null) => ReactNode)
export type LayoutSpacing = "compact" | "regular" | "spacious"

export interface BarLayoutSlots {
  start?: LayoutSlot
  center?: LayoutSlot
  end?: LayoutSlot
  /** Optional content below the bar, spanning its width. */
  sidebar?: LayoutSlot
  /** Space between slots and their controls. Defaults to compact (8px). */
  gap?: LayoutSpacing
  /** Allow the middle region to contract below its intrinsic width. Defaults to true. */
  shouldShrink?: boolean
  /** Fill the available space between the occupied side regions. Defaults to false. */
  shouldGrow?: boolean
}

export interface BarLayoutProps
  extends ControlProps<HTMLDivElement>,
    Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "ref">,
    BarLayoutSlots {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  ref?: Ref<HTMLDivElement>
  /** Outline this element and its descendants without affecting layout. */
  visualDebug?: boolean
}

/** Physical left/center/right placement. Content retains its inherited text direction. */
export function BarLayout({
  ref,
  start,
  center,
  end,
  sidebar,
  gap = "compact",
  shouldShrink = true,
  shouldGrow = false,
  visualDebug = false,
  className = "",
  ...props
}: BarLayoutProps) {
  const [root, rootRef] = useForwardedRef(ref)
  const layout = useAdaptiveLayoutContext()
  const startRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const startContent = resolveLayoutSlot(start, layout)
  const centerContent = resolveLayoutSlot(center, layout)
  const endContent = resolveLayoutSlot(end, layout)
  const sidebarContent = resolveLayoutSlot(sidebar, layout)
  const hasStart = Children.toArray(startContent).length > 0
  const hasCenter = Children.toArray(centerContent).length > 0
  const hasEnd = Children.toArray(endContent).length > 0
  const hasSidebar = Children.toArray(sidebarContent).length > 0

  useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    const measure = () => {
      node.style.setProperty("--bar-start-size", `${startRef.current?.getBoundingClientRect().width ?? 0}px`)
      node.style.setProperty("--bar-end-size", `${endRef.current?.getBoundingClientRect().width ?? 0}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (hasStart && startRef.current) observer.observe(startRef.current)
    if (hasEnd && endRef.current) observer.observe(endRef.current)
    return () => observer.disconnect()
  }, [root, hasStart, hasEnd])

  return (
    <div
      {...props}
      ref={rootRef}
      className={`lq-bar-layout ${className}`}
      data-center={hasCenter}
      data-gap={gap}
      data-start={hasStart}
      data-end={hasEnd}
      data-shrink={shouldShrink}
      data-grow={shouldGrow}
      data-lq-visual-debug={visualDebug || undefined}
    >
      {hasStart && (
        <div className="lq-bar-layout-side lq-bar-layout-start">
          <div ref={startRef} className="lq-bar-layout-items">
            {startContent}
          </div>
        </div>
      )}
      {hasCenter && <div className="lq-bar-layout-center">{centerContent}</div>}
      {hasEnd && (
        <div className="lq-bar-layout-side lq-bar-layout-end">
          <div ref={endRef} className="lq-bar-layout-items">
            {endContent}
          </div>
        </div>
      )}
      {hasSidebar && <div className="lq-bar-layout-sidebar">{sidebarContent}</div>}
    </div>
  )
}
