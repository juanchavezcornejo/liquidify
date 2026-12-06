"use client"

import "@liquidify/react/styles.css"
import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import { Text } from "@liquidify/react/text"

export default function CollectionDetails({ label = "Pickup instructions" }: { label?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Text as="p">Your print is ready for collection.</Text>
      <DisclosureGroup label={label}>
        <Text as="p">Bring your order number to the print counter on the ground floor.</Text>
      </DisclosureGroup>
    </div>
  )
}
