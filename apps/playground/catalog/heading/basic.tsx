"use client"

import "@liquidify/react/styles.css"
import { Heading, Text } from "@liquidify/react"

export default function App({ title = "Meeting point" }: { title?: string }) {
  return (
    <section style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }} aria-labelledby="meeting-point">
      <Heading as="h2" variant="section" id="meeting-point">
        {title}
      </Heading>
      <Text as="p" variant="body" color="inherit">
        Meet at the west gate at 8 a.m.
      </Text>
    </section>
  )
}
