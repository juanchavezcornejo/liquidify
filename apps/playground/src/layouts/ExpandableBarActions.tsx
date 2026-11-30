import { Button, ExpandableBarRegion, Icon, type IconName, useAdaptiveLayoutInteraction } from "@liquidify/react"
import { useRef } from "react"
import "./expandable-bar-actions.css"

interface BarAction {
  id: string
  label: string
  icon: IconName
  pressed?: boolean
  onClick: () => void
}

/** ReadingLibrary chooses dismissal and focus before invoking its application action. */
export function ExpandableBarActions({
  label,
  side,
  open,
  onOpenChange,
  items,
}: {
  label: string
  side: "top" | "bottom"
  open: boolean
  onOpenChange: (open: boolean) => void
  items: readonly BarAction[]
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  useAdaptiveLayoutInteraction({ active: open, target: "both" })
  return (
    <ExpandableBarRegion
      actionLabels={{ expand: "Expand actions", close: "Close actions" }}
      label={label}
      side={side}
      open={open}
      onOpenChange={onOpenChange}
      className="lq-expandable-bar-actions"
      trigger={(props) => (
        <Button
          loadingLabel="Loading"
          {...props}
          ref={(node) => {
            trigger.current = node
            if (typeof props.ref === "function") props.ref(node)
            else if (props.ref) props.ref.current = node
          }}
          size="large"
          leadingIcon={<Icon name="square-grid-2x2" />}
        >
          {null}
        </Button>
      )}
      items={items.map((item) => ({
        id: item.id,
        content: ({ close }) => (
          <Button
            variant="glass"
            size="large"
            aria-label={item.label}
            aria-pressed={item.pressed}
            leadingIcon={<Icon name={item.icon} />}
            onClick={() => {
              close()
              trigger.current?.focus({ preventScroll: true })
              item.onClick()
            }}
          />
        ),
      }))}
    />
  )
}
