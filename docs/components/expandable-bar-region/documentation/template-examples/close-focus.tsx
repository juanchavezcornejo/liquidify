import { useRef, useState } from "react"
import { Button, ExpandableBarRegion } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function CloseFocus() {
  const next = useRef<HTMLButtonElement>(null)
  const [redirect, setRedirect] = useState(true)
  return (
    <div data-doc-example className="expandable-example">
      <label>
        <input type="checkbox" checked={redirect} onChange={(event) => setRedirect(event.target.checked)} />{" "}
        Choose the next focus destination
      </label>
      <div className="disclosure-stage">
        <ExpandableBarRegion actionLabels={{expand:"Expand actions",close:"Close actions"}}
          label="Editor"
          onCloseAutoFocus={(event) => {
            if (redirect) {
              event.preventDefault()
              next.current?.focus()
            }
          }}
          items={[
            {
              id: "draft",
              content: <input type="text" aria-label="Focus example draft" defaultValue="Keep this draft" />,
            },
            {
              id: "finish",
              content: ({ close }) => (
                <Button aria-label="Finish editing" onClick={close}>
                  Finish editing
                </Button>
              ),
            },
          ]}
        />
      </div>
      <Button aria-label="Continue to next task" ref={next}>
        Continue to next task
      </Button>
      <p>Focus a disclosed control, then press Escape or choose Finish editing.</p>
    </div>
  )
}
