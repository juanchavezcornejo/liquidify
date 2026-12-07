"use client"

import "@liquidify/react/styles.css"
import { Heading, Text } from "@liquidify/react"

export default function App() {
  return (
    <article style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Heading as="h2" variant="title">
        Field guide
      </Heading>
      <section style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
        <Heading as="h3" variant="section">
          Wetlands
        </Heading>
        <Text as="p" variant="body" color="inherit">
          Look for birds where fresh water meets dense cover.
        </Text>
        <section style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Heading as="h4" variant="subsection">
            Reed beds
          </Heading>
          <Text as="p" variant="body" color="inherit">
            Listen for reed warblers in the early morning.
          </Text>
        </section>
      </section>
      <section style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
        <Heading as="h3" variant="section">
          Coast
        </Heading>
        <Text as="p" variant="body" color="inherit">
          Watch the tide pools as the water recedes.
        </Text>
      </section>
    </article>
  )
}
