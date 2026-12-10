"use client"

import { PageControl } from "@liquidify/react/page-control"
import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const stops = [
  { title: "River landing", note: "Meet the ferry at the foot of Mill Street." },
  { title: "Market square", note: "Follow the cobblestones to the covered market." },
  { title: "Signal tower", note: "Climb the steps for a view of the harbor." },
] as const

export default function WalkingTour({ size = "regular" }: { size?: "regular" | "large" } = {}) {
  const [index, setIndex] = useState(0)
  const base = useId()
  const stop = stops[index] ?? stops[0]

  return (
    <div style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: "var(--lq-space-12)" }}>
      <Text as="div" role="tabpanel" aria-labelledby={`${base}-tab-${index}`} tabIndex={0}>
        <div style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: "var(--lq-space-12)" }}>
          <Text as="p" variant="caption">
            Stop {index + 1} of {stops.length}
          </Text>
          <Text as="h3" variant="title2">
            {stop.title}
          </Text>
          <Text as="p">{stop.note}</Text>
        </div>
      </Text>
      <PageControl
        size={size}
        id={base}
        aria-label="Harbor walk stops"
        count={stops.length}
        value={index}
        onChange={setIndex}
        getPageLabel={(i, count) => `${(stops[i] ?? stops[0]).title}, stop ${i + 1} of ${count}`}
      />
    </div>
  )
}
