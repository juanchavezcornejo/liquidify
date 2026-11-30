import { useState } from "react"
import { Button, ExpandableBarRegion } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Placement() {
  const [side, setSide] = useState<"top" | "bottom">("bottom")
  const [arrangement, setArrangement] = useState<"stack" | "row">("stack")
  return (
    <div data-doc-example className="expandable-example">
      <label>
        Placement{" "}
        <select value={side} onChange={(event) => setSide(event.target.value as "top" | "bottom")}>
          <option value="bottom">Below</option>
          <option value="top">Above</option>
        </select>
      </label>
      <label>
        Arrangement{" "}
        <select
          value={arrangement}
          onChange={(event) => setArrangement(event.target.value as "stack" | "row")}
        >
          <option value="stack">Stack</option>
          <option value="row">Row</option>
        </select>
      </label>
      <p>Edit the draft, then change its placement or close and reopen the region.</p>
      <div className="disclosure-stage disclosure-stage--both">
        <ExpandableBarRegion actionLabels={{expand:"Expand actions",close:"Close actions"}}
          label="Edit"
          defaultOpen
          side={side}
          arrangement={arrangement}
          items={[
            {
              id: "name",
              content: <input type="text" aria-label="Retained placement draft" defaultValue="Draft name" />,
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
