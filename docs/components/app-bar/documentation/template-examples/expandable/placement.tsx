import { useState } from "react"
import { AppBar, Button, TextField, Picker } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Placement() {
  const [side, setSide] = useState<"top" | "bottom">("bottom")
  const [arrangement, setArrangement] = useState<"stack" | "row">("stack")
  return (
    <div data-doc-example className="expandable-example">
      <div>
        <p>Placement</p>
        <Picker aria-label="Placement" variant="segmented" value={side}
          onChange={(value) => setSide(value === "bottom" ? "bottom" : "top")}
          items={[{ value: "bottom", label: "Below" }, { value: "top", label: "Above" }]} />
      </div>
      <div>
        <p>Arrangement</p>
        <Picker aria-label="Arrangement" variant="segmented" value={arrangement}
          onChange={(value) => setArrangement(value === "stack" ? "stack" : "row")}
          items={[{ value: "stack", label: "Stack" }, { value: "row", label: "Row" }]} />
      </div>
      <p>Edit the draft, then change its placement or close and reopen the region.</p>
      <div className="disclosure-stage disclosure-stage--both">
        <AppBar.ExpandableRegion actionLabels={{expand:"Expand actions",close:"Close actions"}}
          label="Edit"
          defaultOpen
          side={side}
          arrangement={arrangement}
          items={[
            {
              id: "name",
              content: <TextField aria-label="Retained placement draft" defaultValue="Draft name" />,
            },
            {
              id: "done",
              content: ({ close }) => (
                <Button aria-label="Done" onClick={close}>
                  Done
                </Button>
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}
