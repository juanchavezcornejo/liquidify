"use client"

import { Slider, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

export default function MapDetail() {
  const labelId = useId()
  const [detail, setDetail] = useState(3)
  return (
    <section aria-labelledby={labelId} style={{ display: "grid", gap: "var(--lq-space-12)" }}>
      <Text as="p" id={labelId} variant="headline">
        Map detail
      </Text>
      <Slider
        aria-labelledby={labelId}
        aria-valuetext={`Level ${detail} of 5`}
        variant="bounds"
        min={1}
        max={5}
        step={1}
        minLabel="Low"
        maxLabel="High"
        value={detail}
        onChange={setDetail}
      />
      <Text as="p">Level {detail} of 5</Text>
    </section>
  )
}
