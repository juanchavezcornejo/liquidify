import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { ProgressIndicator } from "@liquidify/react/progress-indicator"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

const totalMB = 25
const percent = new Intl.NumberFormat("en", { style: "percent" })

export default function Example() {
  const titleId = useId()
  const [sentMB, setSentMB] = useState(16)
  const fraction = sentMB / totalMB
  const finished = sentMB === totalMB

  return (
    <div className="progress-demo" data-doc-example="progress-indicator">
      <Text as="h3" variant="headline" id={titleId}>
        Upload field recording
      </Text>
      {finished ? null : (
        <ProgressIndicator aria-labelledby={titleId} value={fraction}>
          {percent.format(fraction)}
        </ProgressIndicator>
      )}
      <Text as="p" role="status">
        {finished ? "Field recording uploaded." : ""}
      </Text>
      <Button
        type="button"
        variant="bordered"
        aria-label={finished ? "Replay upload" : "Send next 3 MB"}
        onClick={() => setSentMB((sent) => (sent === totalMB ? 16 : Math.min(sent + 3, totalMB)))}
      >
        {finished ? "Replay upload" : "Send next 3 MB"}
      </Button>
    </div>
  )
}
