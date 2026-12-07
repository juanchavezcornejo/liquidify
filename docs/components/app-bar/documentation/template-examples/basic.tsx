import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { AppBar, Button } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./recording-queue.css"

export default function RecordingQueue() {
  const [recording, setRecording] = useState(1)
  const [message, setMessage] = useState("")

  return (
    <div data-doc-example>
      <div className="recording-queue-bar">
        <AppBar
          placement="top"
          aria-label="Recording queue"
          slots={{
            start: (
              <Button aria-label="Next recording" onClick={() => setRecording(value => value + 1)}>
                Next
              </Button>
            ),
            center: <Text as="strong" variant="inherit" color="inherit" weight="bold">Take {recording}</Text>,
            end: (
              <AppBar.ExpandableRegion
                label="More"
                actionLabels={{ expand: "Show recording actions", close: "Hide recording actions" }}
                items={[{
                  id: "flag",
                  content: ({ close }) => (
                    <Button aria-label="Mark for review" onClick={() => {
                      setMessage(`Take ${recording} marked for review.`)
                      close()
                    }}>Mark for review</Button>
                  ),
                }]}
              />
            ),
          }}
        />
      </div>
      <Text as="p" role="status">{message}</Text>
    </div>
  )
}
