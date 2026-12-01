import { GlassPrimitive } from "@liquidify/glass"
import { GlassEffectContainer } from "@liquidify/motion/react"
import "@liquidify/motion/morph.css"
import { Button, Icon } from "@liquidify/react"
import { useId, useRef, useState } from "react"
import "./glass-morph-demo.css"

export interface ExpandableActionsOptions {
  side: "top" | "bottom"
  arrangement: "stack" | "row"
  actionCount: 2 | 3
}

const demoActions = [
  { id: "save", label: "Save", icon: "bookmark" },
  { id: "search", label: "Search", icon: "search" },
  { id: "confirm", label: "Confirm", icon: "checkmark" },
] as const

export function ExpandableActionsComposition({ side, arrangement, actionCount }: ExpandableActionsOptions) {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState({ label: "", count: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const contentId = useId()
  const actions = (
    <div id={contentId} className="lq-expandable-actions-content">
      {demoActions.slice(0, actionCount).map((action) => (
        <GlassEffectContainer.Item
          key={action.id}
          morphId={action.id}
          sourceId="trigger"
          returnFocusRef={triggerRef}
          present={open}
          keepMounted
        >
          <Button
            variant="glass"
            size="large"
            aria-label={action.label}
            onClick={() => {
              setSelection((previous) => ({ label: action.label, count: previous.count + 1 }))
              setOpen(false)
              triggerRef.current?.focus({ preventScroll: true })
            }}
          >
            <Icon name={action.icon} />
          </Button>
        </GlassEffectContainer.Item>
      ))}
    </div>
  )
  return (
    <div className="lq-expandable-actions-example">
      <GlassEffectContainer
        materialComponent={GlassPrimitive}
        spacing={16}
        transitionKey={`${side}-${arrangement}-${actionCount}`}
        className="lq-expandable-actions"
        data-side={side}
        data-arrangement={arrangement}
        data-count={actionCount}
        role="group"
        aria-label={`${side} ${arrangement} actions`}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing && open) {
            event.preventDefault()
            setOpen(false)
            triggerRef.current?.focus({ preventScroll: true })
          }
        }}
      >
        {side === "top" && actions}
        <GlassEffectContainer.Item morphId="trigger" className="lq-expandable-actions-trigger">
          <Button
            ref={triggerRef}
            variant="glass"
            size="large"
            aria-label={open ? "Close actions" : "Expand actions"}
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon
              name={open ? "xmark" : "plus"}
              glyph={
                <path
                  d={open ? "M6 6l12 12M18 6 6 18" : "M12 5v14M5 12h14"}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              }
            />
          </Button>
        </GlassEffectContainer.Item>
        {side === "bottom" && actions}
      </GlassEffectContainer>
      <p role="status" aria-live="polite" aria-atomic="true" className="lq-expandable-actions-status">
        {selection.count
          ? `${selection.label} selected · ${selection.count} ${selection.count === 1 ? "action" : "actions"}`
          : "Choose an action."}
      </p>
    </div>
  )
}
