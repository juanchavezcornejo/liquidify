"use client"

import { Text, Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function ProofCard({ type = "system" }: { type?: "system" | "light" | "dark" } = {}) {
  return (
    <Theme type={type}>
      <section
        aria-label="Proof card"
        style={{
          display: "grid",
          justifyItems: "start",
          alignContent: "start",
          gap: "var(--lq-space-12)",
          padding: "var(--lq-space-16)",
          borderRadius: "var(--lq-radius-14)",
          background: "Canvas",
          color: "CanvasText",
          border: "1px solid currentColor",
        }}
      >
        <Text as="h2" variant="title2">
          Station guide
        </Text>
        <Text as="p">First edition · {type} appearance</Text>
      </section>
    </Theme>
  )
}
