import { useId } from "react"
import { Picker, type PickerVariant } from "@liquidify/react/picker"
import "./layout.css"
const items = [{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]
const variants: readonly PickerVariant[] = ["menu", "wheel", "segmented", "radioGroup"]
export default function PickerVariants() {
  const prefix = useId()
  return <div data-doc-example="picker" data-preview="overlay" className="picker-example-variants">
    {variants.map(variant => <section key={variant} className="picker-example-section">
      <h3 id={`${prefix}-${variant}`}>{variant}</h3>
      <Picker variant={variant} aria-labelledby={`${prefix}-${variant}`} items={items} defaultValue="week" />
    </section>)}
  </div>
}
