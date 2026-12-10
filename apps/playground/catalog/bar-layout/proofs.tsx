"use client"

import "@liquidify/react/styles.css"
import { BarLayout } from "@liquidify/react/bar-layout"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import { useState } from "react"

const proofs = ["Harbor", "Breakwater", "Lighthouse", "Headland"]

export default function ReviewProofs({ gap = "compact" }: { gap?: "compact" | "regular" | "spacious" }) {
  const [index, setIndex] = useState(0)

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <BarLayout
        gap={gap}
        role="group"
        aria-label="Review proofs"
        start={
          <Button aria-label="Previous proof" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            Previous
          </Button>
        }
        center={
          <Text as="strong">
            {index + 1} of {proofs.length}
          </Text>
        }
        end={
          <Button aria-label="Next proof" disabled={index === proofs.length - 1} onClick={() => setIndex(index + 1)}>
            Next
          </Button>
        }
      />
      <Text as="p" role="status">
        Proof {index + 1} · {proofs[index]}
      </Text>
    </div>
  )
}
