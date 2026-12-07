"use client"

import "@liquidify/react/styles.css"
import { Text } from "@liquidify/react"
export default function OfflineGuide() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-8)" }}>
      <Text as="h2" variant="headline" responsiveStyle="title" weight="semibold">
        Read the guide offline
      </Text>
      <Text as="p">
        Run{" "}
        <Text as="code" variant="inherit" color="inherit" fontDesign="monospaced">
          pnpm docs:build
        </Text>{" "}
        to save a local edition.
      </Text>
    </div>
  )
}
