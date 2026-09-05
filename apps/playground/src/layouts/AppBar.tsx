import type { HTMLAttributes, Ref } from "react"
import { BarLayout, type BarLayoutSlots, type LayoutSpacing } from "./BarLayout"

interface AppBarProps extends HTMLAttributes<HTMLElement> {
  placement: "top" | "bottom"
  slots: BarLayoutSlots
  gap: LayoutSpacing
  ref?: Ref<HTMLElement>
}

/** Both application bars share one slot structure and their native landmark. */
export function AppBar({ placement, slots, gap, ref, className = "", ...props }: AppBarProps) {
  const Element = placement === "top" ? "header" : "footer"
  return (
    <Element {...props} ref={ref} className={`lq-adaptive-bar ${className}`}>
      <BarLayout
        gap={gap}
        shouldGrow
        {...slots}
        className={placement === "bottom" ? "lq-adaptive-bottom-bar" : undefined}
      />
    </Element>
  )
}
