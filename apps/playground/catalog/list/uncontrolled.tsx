"use client"

import "@liquidify/react/styles.css"
import { List } from "@liquidify/react/list"
import { Text } from "@liquidify/react/text"
import { useState } from "react"

export default function App({ header = "Email summaries" }: { header?: string }) {
  const [lastRequest, setLastRequest] = useState("No change requested")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <List selectionMode="single" defaultValue="weekly" onChange={setLastRequest} aria-label="Summary frequency">
        <List.Section
          header={header}
          footer="Choose how often to receive a summary."
          labelProps={{ color: "primary" }}
          footerProps={{ color: "primary" }}
        >
          <List.Item key="daily" label="Daily" value="daily" />
          <List.Item key="weekly" label="Weekly" value="weekly" />
          <List.Item key="never" label="Never" value="never" />
        </List.Section>
      </List>
      <Text as="p" role="status">
        Last change: {lastRequest}
      </Text>
    </div>
  )
}
