import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { ProgressIndicator } from "@liquidify/react/progress-indicator"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Example() {
  const [found, setFound] = useState(false)
  const task = "Finding audio inputs"
  const action = found ? "Search again" : "Simulate device response"

  return (
    <div className="progress-demo" data-doc-example="progress-indicator">
      {found ? null : (
        <ProgressIndicator aria-label={task} size="small" labelProps={{ color: "primary" }}>
          {task}
        </ProgressIndicator>
      )}
      <Text as="p" role="status">
        {found ? "Studio microphone found." : ""}
      </Text>
      <Button type="button" variant="bordered" aria-label={action} onClick={() => setFound(!found)}>
        {action}
      </Button>
    </div>
  )
}
