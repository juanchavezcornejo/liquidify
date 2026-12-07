"use client"

import { Button, type ButtonVariant } from "@liquidify/react"
import "@liquidify/react/styles.css"

const appearances: ButtonVariant[] = [
  "automatic",
  "plain",
  "bordered",
  "borderedProminent",
  "borderless",
  "glass",
  "glassProminent",
  "translucent",
]

export default function ButtonAppearances() {
  return (
    <section
      aria-label="Button appearances"
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-12)" }}
    >
      {appearances.map((variant) => (
        <Button key={variant} variant={variant} aria-label={variant}>
          {variant}
        </Button>
      ))}
    </section>
  )
}
