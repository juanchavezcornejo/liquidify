"use client"

import { GlassPrimitive, useMaterialContext } from "@liquidify/glass"
import { GlassEffectContainer } from "@liquidify/motion/react"
import { type ReactNode, type Ref, useContext, useId, useLayoutEffect, useRef, useState } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { AdaptiveBarContext, useAdaptiveLayoutContext } from "../../shared/adaptive-layout-context"
import type { AdaptiveRegionTriggerProps } from "../../shared/adaptive-region-trigger"
import { useForwardedRef } from "../../shared/merge-refs"
import { useControllableState } from "../../shared/use-controllable-state"
import type { AdaptiveBarPlacement } from "../../shared/use-navigation-split-view"
import { Button } from "../button/button"

export interface AppBarMinimizableRegionProps extends ControlProps<HTMLDivElement> {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  ref?: Ref<HTMLDivElement>
  /**
   * Follows the containing bar or manages minimization independently.
   * @defaultValue "layout"
   */
  mode?: "layout" | "independent"
  /** Overrides AppBar context when composing a custom headless header or footer. */
  placement?: AdaptiveBarPlacement
  /**
   * Controls whether the region is minimized. Omit it to follow the containing bar or use the region’s local state.
   */
  minimized?: boolean
  /**
   * Seeds local minimization. Supplying a seed opts out of following the bar.
   * @defaultValue - Layout-managed → follows the containing bar
   * - Independent → false
   */
  defaultMinimized?: boolean
  onMinimizedChange?: (minimized: boolean) => void
  /**
   * Animates transitions between expanded and minimized presentations.
   * @defaultValue true
   */
  animated?: boolean
  trigger?: (props: AdaptiveRegionTriggerProps) => ReactNode
  onExpandAutoFocus?: (event: Event) => void
  /** One registered surface per item: Button, TextField, ControlGroup, Panel or GlassPrimitive. */
  items: readonly { id: string; content: ReactNode }[]
  /** Accessible action, for example "Expand navigation". */
  expandLabel: string
  /** Omit when the icon alone is enough; expandLabel always supplies the accessible name. */
  compactLabel?: string
  /**
   * Provides the icon for the compact expansion trigger.
   */
  compactIcon?: ReactNode
  className?: string
  /**
   * Full-width fields and navigation shells may fill their bar region.
   * @defaultValue false
   */
  grow?: boolean
}

/** Focus candidates for a committed expansion, including programmatic focus targets. */
function expansionCandidates(root: HTMLElement): HTMLElement[] {
  const candidates = [
    ...root.querySelectorAll<HTMLElement>(
      'button, input:not([type="hidden"]), select, textarea, a[href], summary, [tabindex], [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]',
    ),
  ].filter((node) => {
    if (node.matches(':disabled, [aria-disabled="true"]') || node.closest('[inert], [hidden], [aria-hidden="true"]'))
      return false
    for (let ancestor: HTMLElement | null = node; ancestor; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor)
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
      if (ancestor.tagName === "DETAILS" && !ancestor.hasAttribute("open")) {
        const summary = ancestor.querySelector(":scope > summary")
        if (!summary?.contains(node)) return false
      }
    }
    return true
  })
  // Keep an explicitly interactive summary label's existing control handoff;
  // the native summary itself remains a fallback when a descendant cannot focus.
  return candidates.sort((first, second) => {
    if (first.tagName === "SUMMARY" && first.contains(second)) return 1
    if (second.tagName === "SUMMARY" && second.contains(first)) return -1
    return 0
  })
}

/** Explicit surface composition; never inspects or clones caller-owned React content. */
export function MinimizableBarRegion({
  ref,
  mode = "layout",
  placement: placementProp,
  /**
   * Controls whether the region is minimized. Omit it to follow the containing bar or use the region’s local state.
   */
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
}: AppBarMinimizableRegionProps) {
  const material = useMaterialContext()?.defaultMaterial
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
  const expansionOrigin = useRef<HTMLButtonElement | null>(null)
  const previousMinimized = useRef(minimized)
  const [spacing, setSpacing] = useState(0)
  const hasItems = items.length > 0
  useLayoutEffect(
    () => () => {
      expansionOrigin.current = null
    },
    [],
  )
  useLayoutEffect(() => {
    if (hasItems && root.current) return register?.(placement, root.current)
  }, [register, hasItems, placement, root])
  useLayoutEffect(() => {
    const group = root.current
    const expanded = group?.querySelector<HTMLElement>("[data-bar-expanded]")
    if (group && grow) group.style.removeProperty("min-width")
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
    const wasMinimized = previousMinimized.current
    previousMinimized.current = minimized
    const expanded = root.current?.querySelector<HTMLElement>("[data-bar-expanded]")
    if (minimized) {
      if (expansionOrigin.current !== trigger.current) expansionOrigin.current = null
      if (!wasMinimized && expanded?.contains(document.activeElement)) {
        trigger.current?.focus({ preventScroll: true })
      }
      return
    }
    const origin = expansionOrigin.current
    expansionOrigin.current = null
    if (!origin || origin !== trigger.current || !origin.isConnected) return
    const owner = origin.ownerDocument
    const before = owner.activeElement
    // Concealing the compact item can blur its button before this effect runs.
    // A connected outside focus target remains authoritative.
    if (before !== origin && before !== owner.body && before !== null) return
    const event = new Event("expandAutoFocus", { cancelable: true })
    onExpandAutoFocus?.(event)
    if (event.defaultPrevented || owner.activeElement !== before || !expanded) return
    const candidates = expansionCandidates(expanded)
    const preferred = candidates.filter((node) => node.matches('[aria-current="page"], [aria-selected="true"]'))
    for (const candidate of new Set([...preferred, ...candidates])) {
      candidate.focus({ preventScroll: true })
      if (owner.activeElement === candidate) break
    }
  }, [minimized, onExpandAutoFocus, root])

  const triggerProps: AdaptiveRegionTriggerProps = {
    ref: trigger,
    variant: "glass",
    leadingIcon: compactIcon,
    "aria-label": expandLabel,
    "aria-expanded": false,
    "aria-controls": id,
    onClick: () => {
      const button = trigger.current
      expansionOrigin.current = button?.ownerDocument.activeElement === button ? button : null
      expand()
    },
    children: compactLabel ?? (compactIcon ? undefined : expandLabel),
  }
  return (
    <GlassEffectContainer
      ref={rootRef}
      materialComponent={GlassPrimitive}
      material={material}
      animated={animated}
      transitionKey={minimized}
      spacing={spacing}
      className={`lq-adaptive-morph ${className}`}
      data-minimized={minimized}
      data-grow={grow}
      data-bar-minimizable={hasItems || undefined}
      onBlurCapture={(event) => {
        // Ignore blur caused by this commit making the compact item inert.
        // Leaving a still-visible trigger cancels that request's focus intent,
        // even if the user later returns to the same button.
        if (event.nativeEvent.target === expansionOrigin.current && root.current?.dataset.minimized === "true") {
          expansionOrigin.current = null
        }
      }}
    >
      <div id={id} data-bar-expanded className="lq-adaptive-morph-expanded">
        {items.map((item) => (
          <GlassEffectContainer.Item
            key={item.id}
            morphId={`item:${item.id}`}
            sourceId="compact"
            present={!minimized}
            keepMounted
          >
            {item.content}
          </GlassEffectContainer.Item>
        ))}
      </div>
      <GlassEffectContainer.Item
        morphId="compact"
        sourceId={items[0] ? `item:${items[0].id}` : undefined}
        present={minimized}
        keepMounted
        restoreFocus={false}
      >
        <div data-bar-expand>{renderTrigger ? renderTrigger(triggerProps) : <Button {...triggerProps} />}</div>
      </GlassEffectContainer.Item>
    </GlassEffectContainer>
  )
}
