"use client"

import { Button, type ButtonProps, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

type ReadingListProps = Pick<ButtonProps, "variant" | "size" | "disabled">

export default function ReadingList({
  variant = "borderedProminent",
  size = "regular",
  disabled = false,
}: ReadingListProps) {
  const [saved, setSaved] = useState(false)
  const label = saved ? "Remove from reading list" : "Save to reading list"

  return (
    <section aria-label="Reading list" style={{ display: "grid", justifyItems: "start", gap: "var(--lq-space-12)" }}>
      <Button aria-label={label} variant={variant} size={size} disabled={disabled} onClick={() => setSaved(!saved)}>
        {label}
      </Button>
      <Text as="p" role="status">
        {saved ? "Article saved." : "Article is outside your reading list."}
      </Text>
    </section>
  )
}
