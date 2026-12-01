import { useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [saved, setSaved] = useState(false)
  return (
    <div className="menu-example" data-doc-example="menu" data-preview="overlay">
      <div className="menu-example-stage">
        <Menu
          style="button"
          label="Reading actions"
          items={[
            {
              kind: "item",
              id: "save",
              label: saved ? "Saved to reading list" : "Save to reading list",
              onClick: (event) => {
                event.preventDefault()
                setSaved(true)
              },
            },
            { kind: "item", id: "done", label: "Done" },
          ]}
        />
      </div>
      <Text as="p" role="status">
        {saved
          ? "Added to your reading list. Choose Done to close."
          : "Save updates application state and keeps the menu open."}
      </Text>
    </div>
  )
}
