import { Children, type HTMLAttributes, type ReactNode, useLayoutEffect, useRef } from "react"
import "./lq-bar-layout.css"
import "./lq-visual-debug.css"

/** Render functions run during render and may return null to leave a slot empty. */
export type LayoutSlot = ReactNode | (() => ReactNode)
export type LayoutSpacing = "compact" | "regular" | "spacious"

export function resolveLayoutSlot(slot: LayoutSlot): ReactNode {
  return typeof slot === "function" ? slot() : slot
}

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

export interface BarLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, BarLayoutSlots {
  /** Outline this element and its descendants without affecting layout. */
  visualDebug?: boolean
}

/** Physical left/center/right placement. Content retains its inherited text direction. */
export function BarLayout({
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
  const root = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const startContent = resolveLayoutSlot(start)
  const centerContent = resolveLayoutSlot(center)
  const endContent = resolveLayoutSlot(end)
  const sidebarContent = resolveLayoutSlot(sidebar)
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
    for (const side of [startRef.current, endRef.current]) if (side) observer.observe(side)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      {...props}
      ref={root}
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
