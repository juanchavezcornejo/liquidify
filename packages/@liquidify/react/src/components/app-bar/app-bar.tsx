"use client"

import type { HTMLAttributes, Ref } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { AdaptiveBarContext } from "../../shared/adaptive-layout-context"
import { BarLayout, type BarLayoutSlots, type LayoutSpacing } from "../bar-layout/bar-layout"

export interface AppBarProps
  extends ControlProps<HTMLElement>,
    Omit<HTMLAttributes<HTMLElement>, "className" | "children" | "dangerouslySetInnerHTML"> {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  /** Compose bar content with named slots. Ordinary children are not rendered. */
  children?: never
  /** Raw HTML cannot replace the owned slot tree. */
  dangerouslySetInnerHTML?: never
  /**
   * Selects the top header or bottom footer and supplies that placement to nested bar regions.
   */
  placement: "top" | "bottom"
  /**
   * Provides start, center and end content plus optional content below the bar.
   */
  slots: BarLayoutSlots
  /**
   * Sets spacing between bar slots unless slots.gap overrides it.
   * @defaultValue "compact"
   */
  gap?: LayoutSpacing
  ref?: Ref<HTMLElement>
}

/** Both application bars share one slot structure and their native landmark. */
export function AppBarRoot({ placement, slots, gap = "compact", ref, className = "", ...props }: AppBarProps) {
  const Element = placement === "top" ? "header" : "footer"
  // Preserve native attributes while protecting the owned slot tree for untyped callers.
  const attributes = { ...props }
  Reflect.deleteProperty(attributes, "dangerouslySetInnerHTML")
  return (
    <AdaptiveBarContext.Provider value={placement}>
      <Element {...attributes} ref={ref} className={`lq-adaptive-bar ${className}`}>
        <BarLayout
          gap={slots.gap ?? gap}
          start={slots.start}
          center={slots.center}
          end={slots.end}
          sidebar={slots.sidebar}
          shouldShrink={slots.shouldShrink}
          shouldGrow={slots.shouldGrow ?? true}
          className={placement === "bottom" ? "lq-adaptive-bottom-bar" : undefined}
        />
      </Element>
    </AdaptiveBarContext.Provider>
  )
}

/** Internal client entry; public consumers use the server-safe family facade. */
export { AppBarRoot as AppBar }
