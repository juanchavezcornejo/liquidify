"use client"
import { Link, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
export default function Example({ disabled = false }: { disabled?: boolean } = {}) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Text>
        Read the{" "}
        <Link disabled={disabled} tint="indigo" href="#reading-details" aria-label="reading details">
          reading details
        </Link>{" "}
        before you continue.
      </Text>
      <Text as="p" id="reading-details" tabIndex={-1}>
        Reading details · Chapters 3 and 4, pages 18–32.
      </Text>
    </div>
  )
}
