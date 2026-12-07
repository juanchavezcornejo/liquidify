"use client"
import { Stepper, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const sizes = ["Postcard", "Small poster", "Large poster"]

export default function PrintSize() {
  const labelId = useId()
  const [index, setIndex] = useState(1)

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Text id={labelId} variant="headline">
        Print size
      </Text>
      <Stepper
        aria-labelledby={labelId}
        decrementLabel="Choose a smaller print"
        incrementLabel="Choose a larger print"
        onDecrement={index > 0 ? () => setIndex(index - 1) : undefined}
        onIncrement={index < sizes.length - 1 ? () => setIndex(index + 1) : undefined}
      >
        <Text role="status">{sizes[index]}</Text>
      </Stepper>
    </div>
  )
}
