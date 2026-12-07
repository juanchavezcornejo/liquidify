import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { ControlGroup } from "@liquidify/react/control-group"
import { useState } from "react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

const stops = ["Station square", "Market hall", "River walk"]

export default function BrowseStops() {
  const [index, setIndex] = useState(1)
  return (
    <div className="control-example" data-doc-example>
      <ControlGroup label="Tour stops">
        <Button
          type="button"
          aria-label="Previous stop"
          disabled={index === 0}
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
        >
          Previous
        </Button>
        <Button
          type="button"
          aria-label="Next stop"
          disabled={index === stops.length - 1}
          onClick={() => setIndex((current) => Math.min(stops.length - 1, current + 1))}
        >
          Next
        </Button>
      </ControlGroup>
      <Text as="p" role="status">Stop {index + 1} of {stops.length} · {stops[index]}</Text>
    </div>
  )
}
