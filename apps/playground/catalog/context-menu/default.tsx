"use client"
import { Button, ContextMenu, Heading, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"
export default function Example({ title = "Weekend itinerary" }: { title?: string } = {}) {
  const titleId = useId()
  const [message, setMessage] = useState("No action selected.")
  const [pinned, setPinned] = useState(false)
  const togglePin = () => {
    setPinned((value) => !value)
    setMessage(pinned ? "Itinerary unpinned." : "Itinerary pinned.")
  }
  const [showDetails, setShowDetails] = useState(false)
  const toggleDetails = () => {
    setShowDetails((value) => !value)
    setMessage(showDetails ? "Details hidden." : "Details shown.")
  }
  const pinLabel = pinned ? "Unpin itinerary" : "Pin itinerary"
  const detailsLabel = showDetails ? "Hide details" : "Show details"
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <ContextMenu
        aria-labelledby={titleId}
        items={[
          { id: "pin", label: pinLabel, onClick: togglePin },
          {
            id: "details",
            label: detailsLabel,
            onClick: toggleDetails,
          },
        ]}
      >
        <article style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
          <Heading as="h2" id={titleId}>
            {title}
          </Heading>
          <Text as="p">Coastal walk · Saturday morning</Text>
          {showDetails && <Text as="p">Meet at the north trail entrance at 9:00.</Text>}
        </article>
      </ContextMenu>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <Button variant="plain" type="button" aria-label={pinLabel} onClick={togglePin}>
          {pinLabel}
        </Button>
        <Button variant="plain" type="button" aria-label={detailsLabel} onClick={toggleDetails}>
          {detailsLabel}
        </Button>
      </div>
      <Text as="p" role="status">
        {message}
      </Text>
    </div>
  )
}
