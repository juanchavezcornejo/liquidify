"use client"

import "@liquidify/react/styles.css"
import { Heading, Text } from "@liquidify/react"
export default function HeadingStyles() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)" }}>
      {(["title", "section", "subsection", "hero", "display"] as const).map((variant) => (
        <div key={variant} style={{ display: "grid", gap: "var(--lq-space-4)" }}>
          <Text variant="footnote">{variant}</Text>
          <Heading as="h2" variant={variant}>
            Field notes
          </Heading>
        </div>
      ))}
    </div>
  )
}
