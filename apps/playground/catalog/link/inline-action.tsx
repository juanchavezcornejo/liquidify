"use client"
import { Link, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
export default function Example() {
  const [saved, setSaved] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <Link href="#chapter" variant="bordered" aria-label="Read chapter">
          Read chapter
        </Link>
        <Link
          variant="bordered"
          aria-label={saved ? "Saved to reading list" : "Save to reading list"}
          onClick={() => setSaved(true)}
        >
          {saved ? "Saved to reading list" : "Save to reading list"}
        </Link>
      </div>
      <Text as="p" id="chapter">
        The first control navigates. The second changes application state.
      </Text>
    </div>
  )
}
