import { Picker, type ThemeScheme } from "@liquidify/react"
import { useId } from "react"

const choices = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const

export function AppearancePicker({
  value,
  onChange,
}: {
  value: ThemeScheme
  onChange: (scheme: ThemeScheme) => void
}) {
  const id = useId()
  return (
    <div className="theme-label-group">
      <strong id={id}>Preview appearance</strong>
      <Picker variant="radioGroup" aria-labelledby={id} items={choices} value={value}
        onChange={next => {
          const choice = choices.find(item => item.value === next)
          if (choice) onChange(choice.value)
        }}
      />
    </div>
  )
}
