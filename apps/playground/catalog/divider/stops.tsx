"use client"

import "@liquidify/react/styles.css"
import { Divider, LabeledContent } from "@liquidify/react"
export default function FerryStops({ orientation = "horizontal" }: { orientation?: "horizontal" | "vertical" }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: orientation === "horizontal" ? "column" : "row",
        alignItems: "stretch",
        gap: "var(--lq-space-12)",
      }}
    >
      <LabeledContent label="Departure" value="North Pier" />
      <Divider orientation={orientation} />
      <LabeledContent label="Arrival" value="East Bay" />
    </div>
  )
}
