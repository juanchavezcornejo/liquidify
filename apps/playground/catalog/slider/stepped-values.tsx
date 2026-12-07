"use client"

import { Slider, Text } from "@liquidify/react"
import { type CSSProperties, useId, useState } from "react"
import "@liquidify/react/styles.css"

export default function TextScale() {
  const labelId = useId()
  const [percent, setPercent] = useState(100)
  return (
    <section aria-labelledby={labelId} style={{ display: "grid", gap: "var(--lq-space-12)" }}>
      <Text as="p" id={labelId} variant="headline">
        Text scale
      </Text>
      <Slider
        aria-labelledby={labelId}
        aria-valuetext={`${percent} percent`}
        variant="stepped"
        min={75}
        max={150}
        step={25}
        value={percent}
        onChange={setPercent}
      />
      <Text as="p">{percent}%</Text>
      <div style={{ "--lq-font-size-body": `${percent}%` } as CSSProperties}>
        <Text as="p">The trail follows the shoreline.</Text>
      </div>
    </section>
  )
}
