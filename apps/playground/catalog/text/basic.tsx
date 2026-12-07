"use client"

import "@liquidify/react/styles.css"
import { Text } from "@liquidify/react/text"

export default function App({ variant = "body" }: { variant?: "body" | "callout" | "headline" }) {
  return (
    <section style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }} aria-labelledby="print-room">
      <Text as="h2" id="print-room" variant="title2" weight="semibold">
        Print room
      </Text>
      <Text as="p" variant={variant}>
        Collect your proofs at the <Text as="strong">east counter</Text> before closing.
      </Text>
      <Text as="p" variant="footnote">
        Open Tuesday through Saturday
      </Text>
    </section>
  )
}
