import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [archived, setArchived] = useState(false)
  const [open, setOpen] = useState(false)
  return (
    <div className="context-example" data-doc-example data-preview="overlay">
      <ContextMenu
        open={open}
        onOpenChange={setOpen}
        aria-label="Document actions"
        items={[
          {
            id: "archive",
            label: archived ? "Restore document" : "Archive document",
            onClick: () => setArchived((value) => !value),
          },
          { id: "done", label: "Done" },
        ]}
      >
        <article className="context-card">
          <Heading as="h3">Travel notes</Heading>
          <Text as="p">{archived ? "Archived" : "In your documents"}</Text>
        </article>
      </ContextMenu>
      <Button
        variant="plain"
        type="button"
        aria-label="Show document actions"
        onClick={() => setOpen(true)}
      >
        Show document actions
      </Button>
      <Text as="p" role="status">{open ? "Actions open" : "Actions closed"}</Text>
    </div>
  )
}
