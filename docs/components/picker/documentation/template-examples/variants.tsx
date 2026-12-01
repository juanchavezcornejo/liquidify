import { useId, useState } from "react"
import { Picker, type PickerVariant } from "@liquidify/react/picker"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const intervals = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]
const views: readonly PickerVariant[] = ["menu", "wheel", "segmented", "radioGroup"]

export default function CalendarIntervals() {
  const prefix = useId()
  const [menuValue, setMenuValue] = useState("week")
  const menuLabel = intervals.find((item) => item.value === menuValue)!.label
  return (
    <div data-doc-example="picker" data-preview="overlay" className="picker-comparison">
      {views.map((variant) => (
        <section key={variant} className="picker-cell">
          <Text as="h3" variant="headline" id={`${prefix}-${variant}`}>
            Calendar interval · {variant}
          </Text>
          {variant === "menu" ? (
            <Picker
              aria-label={`Calendar interval · menu, ${menuLabel}`}
              items={intervals}
              value={menuValue}
              onChange={setMenuValue}
            />
          ) : (
            <Picker variant={variant} aria-labelledby={`${prefix}-${variant}`} items={intervals} defaultValue="week" />
          )}
        </section>
      ))}
    </div>
  )
}
