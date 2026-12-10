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
  /**
   * Places content in the left slot. A render function receives the current adaptive layout when available.
   */
  start?: LayoutSlot
  /**
   * Places content between the outer slots. A render function receives the current adaptive layout when available.
   */
  center?: LayoutSlot
  /**
   * Places content in the right slot. A render function receives the current adaptive layout when available.
   */
  end?: LayoutSlot
  /** Optional content below the bar, spanning its width. */
  sidebar?: LayoutSlot
  /**
   * Sets the spacing between slots and their controls.
   * @defaultValue "compact"
   */
  gap?: LayoutSpacing
  /**
   * Allow the middle region to contract below its intrinsic width. Defaults to true.
   * @defaultValue true
   */
  shouldShrink?: boolean
  /**
   * Fill the available space between the occupied side regions. Defaults to false.
   * @defaultValue false
   */
  shouldGrow?: boolean
}

export interface BarLayoutProps
  extends ControlProps<HTMLDivElement>,
    Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "ref">,
    BarLayoutSlots {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  ref?: Ref<HTMLDivElement>
  /**
   * Outline this element and its descendants without affecting layout.
   * @defaultValue false
   */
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
  const startRegionRef = useRef<HTMLDivElement>(null)
  const endRegionRef = useRef<HTMLDivElement>(null)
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
      const startSize = startRef.current?.getBoundingClientRect().width ?? 0
      const endSize = endRef.current?.getBoundingClientRect().width ?? 0
      for (const [property, size] of [
        ["--bar-start-size", startSize],
        ["--bar-end-size", endSize],
      ] as const) {
        const value = `${size}px`
        if (node.style.getPropertyValue(property) !== value) node.style.setProperty(property, value)
      }
      // Read allocated tracks after updating their measured minima. Keep ordinary
      // overflowing controls scrollable instead of painting over the next slot.
      for (const [region, size] of [
        [startRegionRef.current, startSize],
        [endRegionRef.current, endSize],
      ] as const) {
        if (!region) continue
        const overflow = String(size > region.getBoundingClientRect().width + 0.5)
        if (region.dataset.overflow !== overflow) region.dataset.overflow = overflow
      }
    }
    measure()
    // Updating track sizes can resize an observed ancestor. Defer observer work
    // out of its delivery cycle, while retaining the synchronous initial layout.
    let frame = 0
    const observer = new ResizeObserver(() => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    })
    observer.observe(node)
    if (hasStart && startRef.current) observer.observe(startRef.current)
    if (hasEnd && endRef.current) observer.observe(endRef.current)
    if (hasStart && startRegionRef.current) observer.observe(startRegionRef.current)
    if (hasEnd && endRegionRef.current) observer.observe(endRegionRef.current)
    return () => {
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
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
        <div ref={startRegionRef} className="lq-bar-layout-side lq-bar-layout-start">
          <div ref={startRef} className="lq-bar-layout-items">
            {startContent}
          </div>
        </div>
      )}
      {hasCenter && <div className="lq-bar-layout-center">{centerContent}</div>}
      {hasEnd && (
        <div ref={endRegionRef} className="lq-bar-layout-side lq-bar-layout-end">
          <div ref={endRef} className="lq-bar-layout-items">
            {endContent}
          </div>
        </div>
      )}
      {hasSidebar && <div className="lq-bar-layout-sidebar">{sidebarContent}</div>}
    </div>
  )
}
