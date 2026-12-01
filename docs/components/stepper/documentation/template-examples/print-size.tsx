import { useId, useState } from "react"
import { Stepper, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

const sizes = ["Postcard", "Small poster", "Large poster"]

export default function PrintSize() {
  const labelId = useId()
  const [index, setIndex] = useState(1)

  return (
    <div data-doc-example="print-size" className="stepper-example">
      <Text id={labelId} variant="headline">Print size</Text>
      <Stepper
        aria-labelledby={labelId}
        decrementLabel="Choose a smaller print"
        incrementLabel="Choose a larger print"
        onDecrement={index > 0 ? () => setIndex(index - 1) : undefined}
        onIncrement={index < sizes.length - 1 ? () => setIndex(index + 1) : undefined}
      >
        <Text role="status">{sizes[index]}</Text>
      </Stepper>
    </div>
  )
}
