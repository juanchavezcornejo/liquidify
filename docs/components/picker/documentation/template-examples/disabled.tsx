import { useId, useState } from "react"
import { Picker } from "@liquidify/react/picker"
import { Toggle } from "@liquidify/react/toggle"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const services = [
  { value: "standard", label: "Standard" },
  { value: "priority", label: "Priority (sold out)", disabled: true },
  { value: "express", label: "Express" },
]

export default function DispatchService() {
  const heading = useId()
  const [locked, setLocked] = useState(false)
  const [service, setService] = useState("standard")
  const [requests, setRequests] = useState(0)
  return (
    <div data-doc-example="picker" className="picker-demo">
      <Text as="h3" variant="title2" id={heading}>
        Dispatch service
      </Text>
      <Toggle variant="checkbox" aria-label="Lock this shipment" checked={locked} onChange={setLocked}>
        Lock this shipment
      </Toggle>
      <div className="picker-wheel">
        <Picker
          variant="wheel"
          aria-labelledby={heading}
          disabled={locked}
          items={services}
          value={service}
          onChange={(next) => {
            setService(next)
            setRequests((count) => count + 1)
          }}
        />
      </div>
      <Text as="p">
        Service: {service}. Change requests: {requests}.
      </Text>
    </div>
  )
}
