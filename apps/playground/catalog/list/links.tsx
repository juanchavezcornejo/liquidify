"use client"

import "@liquidify/react/styles.css"
import { List, Text } from "@liquidify/react"
import { useId } from "react"
export default function ReleaseLinks() {
  const releaseId = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <List aria-label="Project resources">
        <List.Section header="Project resources">
          <List.Item href={`#${releaseId}`} label="Release notes" />
        </List.Section>
      </List>
      <Text as="p" id={releaseId} tabIndex={-1}>
        Release notes: offline reading is available for saved articles.
      </Text>
    </div>
  )
}
