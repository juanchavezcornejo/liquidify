"use client"

import { Heading, LabeledContent, Text, Theme, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/tokens/variables.css"
import "@liquidify/react/styles.css"

export default function Colors() {
  const [dark, setDark] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)" }}>
      <LabeledContent label="Dark proof">
        <Toggle aria-label="Dark proof" checked={dark} onChange={setDark} />
      </LabeledContent>
      <Theme type={dark ? "dark" : "light"}>
        <section
          style={{
            padding: "var(--lq-space-24)",
            borderRadius: "var(--lq-radius-12)",
            background: "light-dark(var(--lq-color-bg-secondary), var(--lq-color-glass-tint-dark))",
            color: "light-dark(var(--lq-color-label-primary-light),var(--lq-color-label-primary-dark))",
          }}
        >
          <Heading as="h2">Field notes</Heading>
          <Text>Morning edition · Coastal walks</Text>
        </section>
      </Theme>
    </div>
  )
}
