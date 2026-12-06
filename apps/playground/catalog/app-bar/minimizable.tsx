"use client"

import "@liquidify/react/styles.css"

import { AppBar, Button, Text } from "@liquidify/react"
import { useState } from "react"

export default function EditingTools() {
  const [edits, setEdits] = useState(0)
  return (
    <div style={{ position: "relative", minBlockSize: "10rem" }}>
      <AppBar
        placement="bottom"
        style={{ insetInline: 0, insetBlockEnd: 0 }}
        aria-label="Editing tools"
        slots={{
          start: <Text role="status">Edits: {edits}</Text>,
          end: (
            <AppBar.MinimizableRegion
              mode="independent"
              defaultMinimized
              expandLabel="Restore tools"
              items={[
                {
                  id: "edit",
                  content: (
                    <Button aria-label="Apply edit" onClick={() => setEdits(edits + 1)}>
                      Apply edit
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
