"use client"

import "@liquidify/react/styles.css"

import { AppBar, Button, Text } from "@liquidify/react"
import { useState } from "react"

export default function RecordingActions() {
  const [flagged, setFlagged] = useState(false)
  return (
    <div style={{ position: "relative", minBlockSize: "10rem" }}>
      <AppBar
        placement="top"
        style={{ insetInline: 0, insetBlockStart: 0 }}
        aria-label="Recording tools"
        slots={{
          start: <Text role="status">{flagged ? "Take 1 flagged" : "Take 1"}</Text>,
          end: (
            <AppBar.ExpandableRegion
              label="More"
              actionLabels={{ expand: "Show actions", close: "Hide actions" }}
              items={[
                {
                  id: "flag",
                  content: ({ close }) => (
                    <Button
                      aria-label="Flag recording"
                      onClick={() => {
                        setFlagged(true)
                        close()
                      }}
                    >
                      Flag recording
                    </Button>
                  ),
                },
              ]}
            />
          ),
        }}
      />
    </div>
  )
}
