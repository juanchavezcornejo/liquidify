"use client"

import { Slider, type SliderProps, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

type VolumeProps = Pick<SliderProps, "disabled" | "tint">

export default function Volume({ disabled = false, tint = "blue" }: VolumeProps) {
  const labelId = useId()
  const [volume, setVolume] = useState(50)

  return (
    <section aria-labelledby={labelId} style={{ display: "grid", gap: "var(--lq-space-12)" }}>
      <Text as="p" id={labelId} variant="headline">
        Playback volume
      </Text>
      <Slider
        aria-labelledby={labelId}
        aria-valuetext={`${volume} percent`}
        min={0}
        max={100}
        step={5}
        value={volume}
        onChange={setVolume}
        tint={tint}
        disabled={disabled}
      />
      <Text as="p">{volume}%</Text>
    </section>
  )
}
