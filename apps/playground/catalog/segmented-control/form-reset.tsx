"use client"

import { Button, SegmentedControl, Text } from "@liquidify/react"
import { useId } from "react"
import "@liquidify/react/styles.css"

const frequencies = [
  { value: "hourly", label: "Hourly", disabled: false },
  { value: "daily", label: "Daily", disabled: true },
  { value: "weekly", label: "Weekly", disabled: false },
]

export default function DigestFrequency() {
  const label = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <form style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
        <Text as="h2" variant="headline" id={label}>
          Digest frequency
        </Text>
        <SegmentedControl labelProps={{ color: "primary" }} aria-labelledby={label} defaultValue="weekly">
          {frequencies.map((frequency) => (
            <SegmentedControl.Item key={frequency.value} value={frequency.value} disabled={frequency.disabled}>
              {frequency.label}
            </SegmentedControl.Item>
          ))}
        </SegmentedControl>
        <Text as="p">Daily delivery is paused during the schedule change.</Text>
        <div>
          <Button type="reset" aria-label="Restore weekly digest">
            Restore weekly digest
          </Button>
        </div>
      </form>
    </div>
  )
}
