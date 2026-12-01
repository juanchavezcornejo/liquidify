"use client"

import { GlassPrimitive } from "@liquidify/glass"
import { GlassEffectContainer } from "@liquidify/motion/react"
import { type HTMLAttributes, type ReactNode, type Ref, useId, useLayoutEffect, useRef } from "react"
import type { ControlProps } from "../../liquid-component-props"
import type { AdaptiveRegionTriggerProps } from "../../shared/adaptive-region-trigger"
import { requireText } from "../../shared/consumer-text"
import { useForwardedRef } from "../../shared/merge-refs"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export interface AppBarExpandableRegionActions {
  open: boolean
  close: () => void
  toggle: () => void
}

export interface AppBarExpandableRegionProps
  extends ControlProps<HTMLDivElement>,
    Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "ref" | "style"> {
  /** Multiple owned elements cannot be merged onto one child. */
  asChild?: never
  /** Customize through className and tokens rather than raw inline styles. */
  style?: never
  ref?: Ref<HTMLDivElement>
  label: string
  /** Complete accessible action names, used verbatim and independently of the visible label. */
  actionLabels: { readonly expand: string; readonly close: string }
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  side?: "top" | "bottom"
  arrangement?: "stack" | "row"
  /** One registered glass surface per item. Child actions never implicitly close the region. */
  items: readonly { id: string; content: ReactNode | ((actions: AppBarExpandableRegionActions) => ReactNode) }[]
  trigger?: (props: AdaptiveRegionTriggerProps, actions: AppBarExpandableRegionActions) => ReactNode
  closeOnEscape?: boolean
  /** Prevent the default to choose your own focus destination after closing. */
  onCloseAutoFocus?: (event: Event) => void
  animated?: boolean
}

/** Optional disclosure for arbitrary bar controls. Application handlers own action semantics. */
export function ExpandableBarRegion({
  label,
  actionLabels,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "bottom",
  arrangement = "stack",
  items,
  trigger: renderTrigger,
  closeOnEscape = true,
  onCloseAutoFocus,
  animated = true,
  ref,
  className = "",
  onKeyDown,
  style: _style,
  ...props
}: AppBarExpandableRegionProps) {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "ExpandableBarRegion",
    propName: "open",
  })
  const [root, rootRef] = useForwardedRef(ref)
  const trigger = useRef<HTMLButtonElement>(null)
  const contentId = useId()
  const previous = useRef(open)
  const focusWasInside = useRef(false)
  useLayoutEffect(() => {
    if (previous.current && !open && focusWasInside.current) {
      const event = new Event("closeAutoFocus", { cancelable: true })
      const document = root.current?.ownerDocument
      const active = document?.activeElement
      onCloseAutoFocus?.(event)
      const focusMoved = document?.activeElement !== active && document?.activeElement !== document?.body
      if (!event.defaultPrevented && !focusMoved) trigger.current?.focus({ preventScroll: true })
    }
    previous.current = open
  }, [open, onCloseAutoFocus, root])
  const actions: AppBarExpandableRegionActions = {
    open,
    close: () => setOpen(false),
    toggle: () => setOpen((value) => !value),
  }
  requireText(actionLabels?.expand, "ExpandableBarRegion.actionLabels.expand")
  requireText(actionLabels?.close, "ExpandableBarRegion.actionLabels.close")
  const triggerProps: AdaptiveRegionTriggerProps = {
    ref: trigger,
    variant: "glass",
    "aria-label": actionLabels[open ? "close" : "expand"],
    "aria-expanded": open,
    "aria-controls": contentId,
    onClick: actions.toggle,
    children: label,
  }
  const content = (
    <div key="content" id={contentId} className="lq-expandable-bar-content" inert={!open}>
      {items.map((item) => (
        <GlassEffectContainer.Item
          key={item.id}
          morphId={`item:${item.id}`}
          sourceId="trigger"
          present={open}
          keepMounted
          restoreFocus={open}
        >
          {typeof item.content === "function" ? item.content(actions) : item.content}
        </GlassEffectContainer.Item>
      ))}
    </div>
  )
  const triggerContent = (
    <GlassEffectContainer.Item key="trigger" morphId="trigger">
      {renderTrigger ? renderTrigger(triggerProps, actions) : <Button {...triggerProps} />}
    </GlassEffectContainer.Item>
  )
  return (
    <GlassEffectContainer
      {...props}
      ref={rootRef}
      materialComponent={GlassPrimitive}
      animated={animated}
      className={`lq-expandable-bar-region ${className}`}
      data-side={side}
      data-arrangement={arrangement}
      data-open={open}
      spacing={16}
      role={props.role ?? "group"}
      aria-label={props["aria-label"] ?? label}
      onFocusCapture={(event) => {
        focusWasInside.current = true
        props.onFocusCapture?.(event)
      }}
      onBlurCapture={(event) => {
        // Retain the handoff when a focused descendant is becoming inert.
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget as Node)) focusWasInside.current = false
        props.onBlurCapture?.(event)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          open &&
          closeOnEscape &&
          event.key === "Escape" &&
          !event.defaultPrevented &&
          !event.nativeEvent.isComposing
        ) {
          event.preventDefault()
          actions.close()
        }
      }}
    >
      {side === "top" ? [content, triggerContent] : [triggerContent, content]}
    </GlassEffectContainer>
  )
}
