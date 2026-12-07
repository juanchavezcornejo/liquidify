"use client"
import { Stepper, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export default function PrintQuantity({ disabled = false }: { disabled?: boolean } = {}) {
  const [quantity, setQuantity] = useState(2)
  const copies = quantity === 1 ? "1 print" : `${quantity} prints`

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Text variant="headline">Photo prints</Text>
      <Stepper
        disabled={disabled}
        aria-label="Quantity"
        aria-valuetext={copies}
        decrementLabel="Remove one print"
        incrementLabel="Add one print"
        value={quantity}
        onChange={setQuantity}
        min={1}
        max={10}
      >
        {`Quantity: ${quantity}`}
      </Stepper>
      <Text>{`${currency.format(3)} per print · ${currency.format(quantity * 3)} total`}</Text>
    </div>
  )
}
