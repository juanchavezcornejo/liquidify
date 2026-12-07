import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { AppBar, Button, TextField, Toggle } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Controlled() {
  const [open, setOpen] = useState(false)
  const [accept, setAccept] = useState(true)
  const [request, setRequest] = useState("None")
  return (
    <div data-doc-example className="expandable-example">
      <Toggle variant="button" aria-label="Accept disclosure requests" checked={accept} onChange={setAccept}>
        Accept disclosure requests
      </Toggle>
      <Button aria-label="Change from parent" onClick={() => setOpen((value) => !value)}>
        Change from parent
      </Button>
      <div className="disclosure-stage">
        <AppBar.ExpandableRegion actionLabels={{expand:"Expand actions",close:"Close actions"}}
          label="Filters"
          open={open}
          onOpenChange={(next) => {
            setRequest(next ? "Open" : "Close")
            if (accept) setOpen(next)
          }}
          items={[
            {
              id: "filter",
              content: <TextField aria-label="Filter draft" defaultValue="All projects" />,
            },
            {
              id: "done",
              content: ({ close }) => (
                <Button aria-label="Done filtering" onClick={close}>
                  Done filtering
                </Button>
              ),
            },
          ]}
        />
      </div>
      <Text as="p" role="status">
        Last request: {request}. Parent state: {open ? "open" : "closed"}.
      </Text>
    </div>
  )
}
