"use client"

import { Button } from "@liquidify/react/button"
import { EmptyState } from "@liquidify/react/empty-state"
import { Text } from "@liquidify/react/text"
import { TextField } from "@liquidify/react/text-field"
import { useRef, useState } from "react"

import "@liquidify/react/styles.css"

const bookmarks = ["A guide to accessible interfaces", "Reading with a screen reader"]
const initialQuery = "https://example.com/library/accessible-navigation-patterns-for-reading-lists"

export default function App() {
  const [query, setQuery] = useState(initialQuery)
  const field = useRef<HTMLInputElement>(null)
  const term = query.trim().toLowerCase()
  const matches = bookmarks.filter((title) => title.toLowerCase().includes(term))

  function changeSearch(nextQuery: string) {
    setQuery(nextQuery)
    field.current?.focus()
  }

  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <Text as="h2" variant="title2">
        Search bookmarks
      </Text>
      <label htmlFor="bookmark-query">
        <Text>Search by title</Text>
      </label>
      <TextField id="bookmark-query" type="search" ref={field} value={query} onChange={setQuery} />
      {matches.length === 0 ? (
        <EmptyState
          title={`No results for “${query}”`}
          headingAs="h3"
          description="Try a shorter title, or clear the search to see both bookmarks."
        >
          <Button aria-label="Clear search" variant="borderedProminent" onClick={() => changeSearch("")}>
            Clear search
          </Button>
        </EmptyState>
      ) : (
        <section
          style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}
          aria-label={term ? "Matching bookmarks" : "All bookmarks"}
        >
          <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
            {matches.map((title) => (
              <Text as="p" key={title}>
                {title}
              </Text>
            ))}
          </div>
          <Button aria-label="Reset search example" variant="plain" onClick={() => changeSearch(initialQuery)}>
            Reset search example
          </Button>
        </section>
      )}
    </div>
  )
}
