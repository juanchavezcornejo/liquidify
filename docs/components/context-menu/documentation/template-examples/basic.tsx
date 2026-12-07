import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { useId, useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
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
    <div className="context-example" data-doc-example data-preview="overlay">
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
        <article className="context-card">
          <Heading as="h3" id={titleId}>Weekend itinerary</Heading>
          <Text as="p">Coastal walk · Saturday morning</Text>
          {showDetails && <Text as="p">Meet at the north trail entrance at 9:00.</Text>}
        </article>
      </ContextMenu>
      <div className="context-actions">
        <Button variant="plain" type="button" aria-label={pinLabel} onClick={togglePin}>
          {pinLabel}
        </Button>
        <Button variant="plain" type="button" aria-label={detailsLabel} onClick={toggleDetails}>
          {detailsLabel}
        </Button>
      </div>
      <Text as="p" role="status">{message}</Text>
    </div>
  )
}
