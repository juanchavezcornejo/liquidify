"use client"
import { Picker, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const desks = [
  { value: "print", label: "Print room", hours: "Open until 6 pm" },
  { value: "bindery", label: "Bindery", hours: "Open until 4 pm" },
  { value: "dispatch", label: "Dispatch desk", hours: "Open until 8 pm" },
] as const

export default function PickupDesk({ disabled = false }: { disabled?: boolean } = {}) {
  const heading = useId()
  const currentLabel = useId()
  const [desk, setDesk] = useState("print")
  const current = desks.find((item) => item.value === desk) ?? desks[0]
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Text as="h2" variant="title2" id={heading}>
        Pickup desk
      </Text>
      <Picker
        disabled={disabled}
        aria-labelledby={`${heading} ${currentLabel}`}
        items={desks}
        value={desk}
        onChange={setDesk}
      />
      <Text as="p">
        <Text id={currentLabel}>{current.label}</Text> · {current.hours}
      </Text>
    </div>
  )
}
