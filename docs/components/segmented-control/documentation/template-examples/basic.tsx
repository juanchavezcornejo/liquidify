import { useId, useState } from "react"
import { IncreaseContrast } from "@liquidify/glass"
import { SegmentedControl } from "@liquidify/react/segmented-control"
import { Toggle } from "@liquidify/react/toggle"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./examples.css"

export default function ReviewQueue() {
  const label = useId()
  const [queue, setQueue] = useState("open")
  const [includeResolved, setIncludeResolved] = useState(true)

  return (
    <div data-doc-example="review-queue" className="segment-demo">
      <IncreaseContrast level="on">
        <form className="segment-stack" onReset={() => {
          setQueue("open")
          setIncludeResolved(true)
        }}>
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
            <SegmentedControl.Item key="held" value="held" disabled>
              Held
            </SegmentedControl.Item>
            {includeResolved && (
              <SegmentedControl.Item key="resolved" value="resolved">
                Resolved
              </SegmentedControl.Item>
            )}
          </SegmentedControl>
          <Text as="p">
            {queue === "open"
              ? "2 open reviews · Cover proof and index"
              : "1 resolved review · Page numbering"}
          </Text>
          <Text as="p">Held reviews are unavailable while assignments are paused.</Text>
          <Toggle variant="checkbox" checked={includeResolved} onChange={include => {
            setIncludeResolved(include)
            if (!include && queue === "resolved") setQueue("open")
          }}>Include resolved reviews</Toggle>
          <div><Button type="reset" aria-label="Reset review filter">Reset review filter</Button></div>
        </form>
      </IncreaseContrast>
    </div>
  )
}
