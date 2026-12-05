import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button, AppBar } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Basic() {
  const [edits, setEdits] = useState(0)
  return (
    <div data-doc-example className="minimizable-example">
      <AppBar.MinimizableRegion
        mode="independent"
        defaultMinimized
        expandLabel="Restore editing controls"
        items={[
          {
            id: "edit",
            content: (
              <Button aria-label="Edit selection" onClick={() => setEdits(edits + 1)}>
                Edit selection
              </Button>
            ),
          },
        ]}
      />
      <Text as="p" role="status">Edits: {edits}</Text>
    </div>
  )
}
