import { useId, useState } from "react"
import { PageControl } from "@liquidify/react/page-control"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const stops = [
  { title: "River landing", note: "Meet the ferry at the foot of Mill Street." },
  { title: "Market square", note: "Follow the cobblestones to the covered market." },
  { title: "Signal tower", note: "Climb the steps for a view of the harbor." },
]

export default function WalkingTour() {
  const [index, setIndex] = useState(0)
  const base = useId()
  const stop = stops[index]!

  return (
    <div data-doc-example="page-control" className="tour-example">
      <div role="tabpanel" aria-labelledby={`${base}-tab-${index}`} tabIndex={0} className="tour-panel">
        <Text as="p" variant="caption">
          Stop {index + 1} of {stops.length}
        </Text>
        <Text as="h3" variant="title2">
          {stop.title}
        </Text>
        <Text as="p">{stop.note}</Text>
      </div>
      <PageControl
        id={base}
        aria-label="Harbor walk stops"
        count={stops.length}
        value={index}
        onChange={setIndex}
        getPageLabel={(i, count) => `${stops[i]!.title}, stop ${i + 1} of ${count}`}
      />
    </div>
  )
}
