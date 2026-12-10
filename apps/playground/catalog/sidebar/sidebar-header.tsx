"use client"

import { Sidebar, Text, TextField } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function SearchLibrary() {
  const [query, setQuery] = useState("")
  const matches = ["Atlas", "Field notes", "Travel journal"].filter((name) =>
    name.toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <Sidebar aria-label="Journals">
      <Sidebar.Header key="header">
        <TextField
          type="search"
          aria-label="Find a journal"
          placeholder="Find a journal"
          value={query}
          onChange={setQuery}
        />
      </Sidebar.Header>
      <Sidebar.Section key="journals" label="Journals">
        {matches.map((name) => (
          <Sidebar.Item key={name} value={name} aria-label={name}>
            {name}
          </Sidebar.Item>
        ))}
        {matches.length === 0 && <Text as="p">No journals match.</Text>}
      </Sidebar.Section>
    </Sidebar>
  )
}
