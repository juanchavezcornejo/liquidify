"use client"

import { Button, Sidebar, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function DocumentCollections() {
  const [selection, setSelection] = useState<string | null>("All documents")
  const [expanded, setExpanded] = useState(true)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <Sidebar aria-label="Document library" value={selection} onChange={setSelection}>
        <Sidebar.Item key="all" value="All documents" aria-label="All documents">
          All documents
        </Sidebar.Item>
        <Sidebar.Group
          key="collections"
          label="Collections"
          aria-label="Collections"
          expanded={expanded}
          onExpandedChange={setExpanded}
        >
          <Sidebar.Item key="Saved documents" value="Saved documents" aria-label="Saved documents">
            Saved documents
          </Sidebar.Item>
          <Sidebar.Item key="Shared documents" value="Shared documents" aria-label="Shared documents">
            Shared documents
          </Sidebar.Item>
        </Sidebar.Group>
      </Sidebar>
      <Text as="p">Selection: {selection ?? "None"}</Text>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
        <Button aria-label="Clear selection" onClick={() => setSelection(null)}>
          Clear selection
        </Button>
        <Button aria-label="Toggle collections" onClick={() => setExpanded(!expanded)}>
          Toggle collections
        </Button>
      </div>
    </div>
  )
}
