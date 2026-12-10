import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { AppBar, Button, TextField } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Basic() {
  const [message, setMessage] = useState("No action yet")
  return (
    <div data-doc-example className="expandable-example">
      <Text as="p">Open the controls, edit the draft, and close and reopen them.</Text>
      <div className="disclosure-stage">
        <AppBar.ExpandableRegion actionLabels={{expand:"Expand actions",close:"Close actions"}}
          label="Project actions"
          items={[
            {
              id: "draft",
              content: <TextField aria-label="Project draft" defaultValue="Untitled project" />,
            },
            {
              id: "apply",
              content: ({ close }) => (
                <Button
                  aria-label="Apply draft"
                  onClick={() => {
                    setMessage("Application action completed")
                    close()
                  }}
                >
                  Apply draft
                </Button>
              ),
            },
          ]}
        />
      </div>
      <Text as="p" role="status">{message}</Text>
    </div>
  )
}
