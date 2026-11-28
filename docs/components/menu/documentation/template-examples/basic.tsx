import { useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [result, setResult] = useState("Choose a project command.")
  return (
    <div className="menu-example" data-doc-example data-preview="overlay">
      <Menu
        label="Project actions"
        items={[
          {
            kind: "item",
            id: "duplicate",
            label: "Duplicate project",
            onClick: () => setResult("A project copy was added to this example."),
          },
          {
            kind: "item",
            id: "pin",
            label: "Pin project",
            onClick: () => setResult("Project pinned in this example."),
          },
        ]}
      />
      <Text as="p" role="status">
        {result}
      </Text>
    </div>
  )
}
