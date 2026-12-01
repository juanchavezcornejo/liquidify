import { useId, useState } from "react"
import { IncreaseContrast } from "@liquidify/glass"
import { SegmentedControl } from "@liquidify/react/segmented-control"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./examples.css"

export default function ReviewQueue() {
  const label = useId()
  const [queue, setQueue] = useState("open")
  return (
    <div data-doc-example="review-queue" className="segment-demo">
      <IncreaseContrast level="on">
        <div className="segment-stack">
          <Text as="h3" variant="headline" id={label}>
            Review queue
          </Text>
          <SegmentedControl
            labelProps={{ color: "primary" }}
            aria-labelledby={label}
            value={queue}
            onChange={setQueue}
          >
            <SegmentedControl.Item key="open" value="open">
              Open
            </SegmentedControl.Item>
            <SegmentedControl.Item key="resolved" value="resolved">
              Resolved
            </SegmentedControl.Item>
          </SegmentedControl>
          <Text as="p">
            {queue === "open"
              ? "2 open reviews · Cover proof and index"
              : "1 resolved review · Page numbering"}
          </Text>
        </div>
      </IncreaseContrast>
    </div>
  )
}
