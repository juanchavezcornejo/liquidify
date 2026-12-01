import { useState } from "react"
import { Stepper, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export default function PrintQuantity() {
  const [quantity, setQuantity] = useState(2)
  const copies = quantity === 1 ? "1 print" : `${quantity} prints`

  return (
    <div data-doc-example="print-quantity" className="stepper-example">
      <Text variant="headline">Photo prints</Text>
      <Stepper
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
