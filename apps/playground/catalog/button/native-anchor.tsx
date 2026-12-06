"use client"

import { Button, Heading, Text } from "@liquidify/react"
import { useId } from "react"
import "@liquidify/react/styles.css"

export default function ReadingNotes() {
  const notesId = useId()
  return (
    <section aria-label="Field journal" style={{ display: "grid", justifyItems: "start", gap: "var(--lq-space-12)" }}>
      <Button as="a" target="_self" href={`#${notesId}`} variant="bordered" aria-label="Read field notes">
        Read field notes
      </Button>
      <section
        aria-label="Field notes"
        id={notesId}
        tabIndex={-1}
        style={{ display: "grid", gap: "var(--lq-space-4)" }}
      >
        <Heading as="h2" variant="subsection">
          Field notes
        </Heading>
        <Text as="p">Two sketches follow the tide at the harbor mouth.</Text>
      </section>
    </section>
  )
}
