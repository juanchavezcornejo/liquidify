import { useId, useState } from "react"
import { Picker } from "@liquidify/react/picker"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const desks = [
  { value: "print", label: "Print room", hours: "Open until 6 pm" },
  { value: "bindery", label: "Bindery", hours: "Open until 4 pm" },
  { value: "dispatch", label: "Dispatch desk", hours: "Open until 8 pm" },
]

export default function PickupDesk() {
  const heading = useId()
  const currentLabel = useId()
  const [desk, setDesk] = useState("print")
  const current = desks.find((item) => item.value === desk)!
  return (
    <div data-doc-example="picker" data-preview="overlay" className="picker-demo">
      <Text as="h3" variant="title2" id={heading}>
        Pickup desk
      </Text>
      <Picker aria-labelledby={`${heading} ${currentLabel}`} items={desks} value={desk} onChange={setDesk} />
      <Text as="p">
        <Text variant="inherit" color="inherit" id={currentLabel}>{current.label}</Text> · {current.hours}
      </Text>
    </div>
  )
}
