import { useState } from "react"
import { Button, ExpandableBarRegion } from "@liquidify/react"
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
      <label>
        <input type="checkbox" checked={accept} onChange={(event) => setAccept(event.target.checked)} />{" "}
        Accept disclosure requests
      </label>
      <Button aria-label="Change from parent" onClick={() => setOpen((value) => !value)}>
        Change from parent
      </Button>
      <div className="disclosure-stage">
        <ExpandableBarRegion actionLabels={{expand:"Expand actions",close:"Close actions"}}
          label="Filters"
          open={open}
          onOpenChange={(next) => {
            setRequest(next ? "Open" : "Close")
            if (accept) setOpen(next)
          }}
          items={[
            {
              id: "filter",
              content: <input type="text" aria-label="Filter draft" defaultValue="All projects" />,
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
      <p role="status">
        Last request: {request}. Parent state: {open ? "open" : "closed"}.
      </p>
    </div>
  )
}
