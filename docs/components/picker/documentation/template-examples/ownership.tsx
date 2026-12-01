import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { Picker } from "@liquidify/react/picker"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const windows = [
  { value: "Morning", label: "Morning" },
  { value: "Afternoon", label: "Afternoon" },
  { value: "Evening", label: "Evening" },
]
export default function DeliveryWindow() {
  const heading = useId()
  const [booked, setBooked] = useState("Afternoon")
  const [requested, setRequested] = useState<string | null>(null)
  return (
    <div data-doc-example="picker" className="picker-demo">
      <Text as="h3" id={heading} variant="title2">
        Delivery window
      </Text>
      <div className="picker-ownership">
        <div className="picker-wheel">
          <Picker variant="wheel" aria-labelledby={heading} items={windows} value={booked} onChange={setRequested} />
        </div>
        <div className="picker-cell">
          <Text as="p" variant="headline">
            Booked · {booked}
          </Text>
          <Text as="p">The center band marks the booked window.</Text>
          <Text as="p">Requested · {requested ?? "None"}</Text>
        </div>
      </div>
      <div className="picker-actions">
        <Button
          aria-label="Confirm change"
          disabled={requested === null}
          onClick={() => {
            if (requested !== null) setBooked(requested)
            setRequested(null)
          }}
        >
          Confirm change
        </Button>
        <Button aria-label="Keep booking" disabled={requested === null} onClick={() => setRequested(null)}>
          Keep booking
        </Button>
      </div>
    </div>
  )
}
