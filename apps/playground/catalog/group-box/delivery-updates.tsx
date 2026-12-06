"use client"

import "@liquidify/react/styles.css"
import { GroupBox, Heading, Toggle } from "@liquidify/react"

export default function App() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <GroupBox
        label={
          <Heading as="h2" variant="subsection">
            Delivery updates
          </Heading>
        }
      >
        <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Toggle variant="checkbox" aria-label="By email" defaultChecked>
            By email
          </Toggle>
          <Toggle variant="checkbox" aria-label="By text message">
            By text message
          </Toggle>
        </div>
      </GroupBox>
    </div>
  )
}
