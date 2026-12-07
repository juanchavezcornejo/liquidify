"use client"

import "@liquidify/react/styles.css"
import { Text } from "@liquidify/react/text"

export default function App() {
  const title = "An evening of paper and ink"
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,14rem),1fr))",
        gap: "var(--lq-space-16)",
      }}
    >
      <div style={{ display: "grid", gap: "var(--lq-space-8)", inlineSize: "min(100%, 14rem)" }}>
        <Text as="p" variant="footnote" weight="semibold">
          Normal wrapping
        </Text>
        <Text as="p" variant="title2">
          {title}
        </Text>
      </div>
      <div style={{ display: "grid", gap: "var(--lq-space-8)", inlineSize: "min(100%, 14rem)" }}>
        <Text as="p" variant="footnote" weight="semibold">
          Balanced wrapping
        </Text>
        <Text as="p" variant="title2" wrap="balance">
          {title}
        </Text>
      </div>
    </div>
  )
}
