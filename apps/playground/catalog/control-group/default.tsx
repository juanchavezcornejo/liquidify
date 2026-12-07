"use client"
import { Button, ControlGroup, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

const stops = ["Station square", "Market hall", "River walk"]

export default function BrowseStops({ prominent = false }: { prominent?: boolean } = {}) {
  const [index, setIndex] = useState(1)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <ControlGroup prominent={prominent} label="Tour stops">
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
      <Text as="p" role="status">
        Stop {index + 1} of {stops.length} · {stops[index]}
      </Text>
    </div>
  )
}
