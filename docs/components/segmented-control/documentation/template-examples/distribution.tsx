import { useId, useState } from "react"
import { IncreaseContrast } from "@liquidify/glass"
import { SegmentedControl } from "@liquidify/react/segmented-control"
import { Toggle } from "@liquidify/react/toggle"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./examples.css"
import "./distribution.css"

const layouts = [
  { label: "Full row", distribution: "fill" },
  { label: "Compact row", distribution: "fit" },
] as const

export default function CompareDistribution() {
  const base = useId()
  const [narrow, setNarrow] = useState(false)
  return (
    <div data-doc-example="compare-distribution" className="segment-demo">
      <IncreaseContrast level="on">
        <Toggle variant="checkbox" checked={narrow} onChange={setNarrow}>Use a narrow row</Toggle>
        <div className="segment-layouts" data-narrow={narrow || undefined}>
          {layouts.map(({ label, distribution }) => (
            <div className="segment-stack" key={distribution}>
              <Text as="h3" variant="headline" id={base + distribution}>
                {label} · {distribution}
              </Text>
              <div>
                <SegmentedControl
                  labelProps={{ color: "primary" }}
                  aria-labelledby={base + distribution}
                  distribution={distribution}
                  defaultValue="week"
                >
                  {["Day", "Week", "Month"].map((period) => (
                    <SegmentedControl.Item key={period} value={period.toLowerCase()}>
                      {period}
                    </SegmentedControl.Item>
                  ))}
                </SegmentedControl>
              </div>
            </div>
          ))}
        </div>
      </IncreaseContrast>
    </div>
  )
}
