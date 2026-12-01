import { useId } from "react"
import { IncreaseContrast } from "@liquidify/glass"
import { Button } from "@liquidify/react/button"
import { SegmentedControl } from "@liquidify/react/segmented-control"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./examples.css"

const frequencies = [
  { value: "hourly", label: "Hourly", disabled: false },
  { value: "daily", label: "Daily", disabled: true },
  { value: "weekly", label: "Weekly", disabled: false },
]

export default function DigestFrequency() {
  const label = useId()
  return (
    <div data-doc-example="digest-frequency" className="segment-demo">
      <IncreaseContrast level="on">
        <form className="segment-stack">
          <Text as="h3" variant="headline" id={label}>
            Digest frequency
          </Text>
          <SegmentedControl
            labelProps={{ color: "primary" }}
            aria-labelledby={label}
            defaultValue="weekly"
          >
            {frequencies.map((frequency) => (
              <SegmentedControl.Item
                key={frequency.value}
                value={frequency.value}
                disabled={frequency.disabled}
              >
                {frequency.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl>
          <Text as="p">Daily delivery is paused during the schedule change.</Text>
          <div>
            <Button type="reset" aria-label="Restore weekly digest">
              Restore weekly digest
            </Button>
          </div>
        </form>
      </IncreaseContrast>
    </div>
  )
}
