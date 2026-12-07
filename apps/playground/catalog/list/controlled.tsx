"use client"

import "@liquidify/react/styles.css"
import { Button } from "@liquidify/react/button"
import { List } from "@liquidify/react/list"
import { Text } from "@liquidify/react/text"
import { useState } from "react"

export default function App() {
  const [appearance, setAppearance] = useState<string | null>("system")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <List selectionMode="single" value={appearance} onChange={setAppearance} aria-label="Appearance">
        <List.Section key="automatic" header="Automatic" labelProps={{ color: "primary" }}>
          <List.Item key="system" label="Use system appearance" value="system" />
        </List.Section>
        <List.Section
          key="manual"
          header="Choose an appearance"
          footer="Managed appearance is set by your organization."
          labelProps={{ color: "primary" }}
          footerProps={{ color: "primary" }}
        >
          <List.Item key="light" label="Light" value="light" />
          <List.Item key="dark" label="Dark" value="dark" />
          <List.Item key="managed" label="Managed appearance" value="managed" disabled />
        </List.Section>
      </List>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
        <Button variant="bordered" tint="indigo" aria-label="Clear selection" onClick={() => setAppearance(null)}>
          Clear selection
        </Button>
      </div>
      <Text as="p" role="status">
        Selected: {appearance ?? "none"}
      </Text>
    </div>
  )
}
