"use client"

import { Button, type ButtonSize } from "@liquidify/react"
import "@liquidify/react/styles.css"

const sizes: ButtonSize[] = ["small", "regular", "large"]

export default function ButtonSizes() {
  return (
    <section
      aria-label="Button sizes"
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-12)" }}
    >
      {sizes.map((size) => (
        <Button key={size} size={size} variant="bordered" aria-label={size}>
          {size}
        </Button>
      ))}
    </section>
  )
}
