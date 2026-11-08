"use client"

import { GlassPrimitive } from "@liquidify/glass"
import { GlassMorphGroup, GlassMorphItem } from "@liquidify/motion/react"
import type { ControlProps } from "../../liquid-component-props"
import type { AdaptiveRegionTriggerProps } from "../../shared/adaptive-region-trigger"
import type { AdaptiveBarPlacement } from "../../shared/use-navigation-split-view"
import "@liquidify/motion/morph.css"
import { type ReactNode, type Ref, useContext, useId, useLayoutEffect, useRef, useState } from "react"
import { AdaptiveBarContext, useAdaptiveLayoutContext } from "../../shared/adaptive-layout-context"
import { useForwardedRef } from "../../shared/merge-refs"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export interface MinimizableBarRegionProps extends ControlProps<HTMLDivElement> {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  ref?: Ref<HTMLDivElement>
  /** Layout mode follows the containing bar. Independent mode owns a presentation triad. */
  mode?: "layout" | "independent"
  /** Overrides AppBar context when composing a custom headless header or footer. */
  placement?: AdaptiveBarPlacement
  minimized?: boolean
  defaultMinimized?: boolean
  onMinimizedChange?: (minimized: boolean) => void
  animated?: boolean
  trigger?: (props: AdaptiveRegionTriggerProps) => ReactNode
  onExpandAutoFocus?: (event: Event) => void
  /** One registered surface per item: Button, TextField, ControlGroup, Panel or GlassPrimitive. */
  items: readonly { id: string; content: ReactNode }[]
  /** Accessible action, for example "Expand navigation". */
  expandLabel: string
  /** Omit when the icon alone is enough; expandLabel always supplies the accessible name. */
  compactLabel?: string
  compactIcon?: ReactNode
  className?: string
  /** Full-width fields and navigation shells may fill their bar region. */
  grow?: boolean
}

/** Explicit surface composition; never inspects or clones caller-owned React content. */
export function MinimizableBarRegion({
  ref,
  mode = "layout",
  placement: placementProp,
  minimized: minimizedProp,
  defaultMinimized,
  onMinimizedChange,
  animated = true,
  trigger: renderTrigger,
  onExpandAutoFocus,
  items,
  expandLabel,
  compactLabel,
  compactIcon,
  className = "",
  grow = false,
}: MinimizableBarRegionProps) {
  const layout = useAdaptiveLayoutContext()
  const contextPlacement = useContext(AdaptiveBarContext)
  const placement = placementProp ?? contextPlacement ?? "bottom"
  const followsLayout =
    mode === "layout" && layout !== null && minimizedProp === undefined && defaultMinimized === undefined
  const [localMinimized, setMinimized] = useControllableState({
    value: minimizedProp,
    defaultValue: defaultMinimized ?? false,
    onChange: onMinimizedChange,
    componentName: "MinimizableBarRegion",
    propName: "minimized",
  })
  const minimized =
    (followsLayout ? layout[placement === "top" ? "topBarState" : "bottomBarState"] === "minimized" : localMinimized) &&
    items.length > 0
  const expand = () => {
    if (followsLayout) {
      layout.expand(placement)
    } else setMinimized(false)
  }
  const register = followsLayout ? layout.registerRegion : undefined
  const id = useId()
  const [root, rootRef] = useForwardedRef(ref)
  const trigger = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const [spacing, setSpacing] = useState(0)
  const hasItems = items.length > 0
  useLayoutEffect(() => {
    if (hasItems && root.current) return register?.(placement, root.current)
  }, [register, hasItems, placement, root])
  useLayoutEffect(() => {
    const group = root.current
    const expanded = group?.querySelector<HTMLElement>("[data-bar-expanded]")
    if (!group || !expanded || minimized) return
    const reserve = () => {
      const bounds = expanded.getBoundingClientRect()
      if (!bounds.height || !bounds.width) return
      // Meet at the layout gap, so independent buttons don't bridge at rest.
      setSpacing(Number.parseFloat(getComputedStyle(expanded).columnGap) || 0)
      group.style.minHeight = `${bounds.height}px`
      if (!grow) group.style.minWidth = `${bounds.width}px`
    }
    reserve()
    const observer = new ResizeObserver(reserve)
    observer.observe(expanded)
    return () => observer.disconnect()
  }, [grow, minimized, root])
  useLayoutEffect(() => {
    if (minimized || !restoreFocus.current) return
    restoreFocus.current = false
    const event = new Event("expandAutoFocus", { cancelable: true })
    onExpandAutoFocus?.(event)
    if (event.defaultPrevented) return
    const expanded = root.current?.querySelector<HTMLElement>("[data-bar-expanded]")
    const candidates = expanded?.querySelectorAll<HTMLElement>(
      '[aria-current="page"], [aria-selected="true"], input:not(:disabled), button:not(:disabled), a[href], [tabindex="0"]',
    )
    const visible = [...(candidates ?? [])].filter((node) => !node.closest("[inert], [hidden], [aria-hidden='true']"))
    const selected = visible.find((node) => node.matches('[aria-current="page"], [aria-selected="true"]'))
    ;(selected ?? visible[0])?.focus({ preventScroll: true })
  }, [minimized, onExpandAutoFocus, root])

  const triggerProps: AdaptiveRegionTriggerProps = {
    ref: trigger,
    variant: "glass",
    leadingIcon: compactIcon,
    "aria-label": expandLabel,
    "aria-expanded": false,
    "aria-controls": id,
    onPress: () => {
      restoreFocus.current = document.activeElement === trigger.current
      expand()
    },
    children: compactLabel ?? (compactIcon ? undefined : expandLabel),
  }
  return (
    <GlassMorphGroup
      ref={rootRef}
      materialComponent={GlassPrimitive}
      animated={animated}
      transitionKey={minimized}
      spacing={spacing}
      className={`lq-adaptive-morph ${className}`}
      data-minimized={minimized}
      data-grow={grow}
      data-bar-minimizable={hasItems || undefined}
    >
      <div id={id} data-bar-expanded className="lq-adaptive-morph-expanded">
        {items.map((item) => (
          <GlassMorphItem key={item.id} morphId={`item:${item.id}`} sourceId="compact" present={!minimized} keepMounted>
            {item.content}
          </GlassMorphItem>
        ))}
      </div>
      <GlassMorphItem
        morphId="compact"
        sourceId={items[0] ? `item:${items[0].id}` : undefined}
        present={minimized}
        keepMounted
      >
        <div data-bar-expand>{renderTrigger ? renderTrigger(triggerProps) : <Button {...triggerProps} />}</div>
      </GlassMorphItem>
    </GlassMorphGroup>
  )
}
