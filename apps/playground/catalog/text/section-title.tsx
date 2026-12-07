"use client"

import "@liquidify/react/styles.css"
import { Text } from "@liquidify/react"
export default function ArrivalDetails() {
  return (
    <section style={{ display: "grid", gap: "var(--lq-space-8)" }}>
      <Text as="h2" variant="title2" weight="semibold">
        Arrival details
      </Text>
      <Text as="p">Use the east entrance for evening performances.</Text>
    </section>
  )
}
