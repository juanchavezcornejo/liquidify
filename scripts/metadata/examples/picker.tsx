import { Picker } from "@liquidify/react/picker"
import "@liquidify/react/styles.css"
export function DeliveryPicker() {
  return (
    <Picker
      aria-label="Delivery"
      variant="radioGroup"
      defaultValue="standard"
      items={[
        { value: "standard", label: "Standard" },
        { value: "express", label: "Express" },
      ]}
    />
  )
}
