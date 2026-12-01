import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { ProgressIndicator } from "@liquidify/react/progress-indicator"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Example() {
  const [imported, setImported] = useState<number | undefined>(undefined)
  const total = 3
  const finished = imported === total
  const label = imported === undefined ? "Reading track list…" : `${imported} of ${total} tracks`
  const action = imported === undefined ? "Read track list" : finished ? "Start again" : "Import next track"

  function advance() {
    setImported((count) => (count === undefined ? 0 : count === total ? undefined : count + 1))
  }

  return (
    <div className="progress-demo" data-doc-example="progress-indicator">
      {finished ? null : (
        <ProgressIndicator
          aria-label="Import recordings"
          variant="linear"
          value={imported === undefined ? undefined : imported / total}
        >
          {label}
        </ProgressIndicator>
      )}
      <Text as="p" role="status">
        {finished ? "All three tracks are in your library." : ""}
      </Text>
      <Button type="button" variant="bordered" aria-label={action} onClick={advance}>
        {action}
      </Button>
    </div>
  )
}
