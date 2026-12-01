import { useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [copies, setCopies] = useState(0)
  const [pinned, setPinned] = useState(false)
  return (
    <div className="menu-example" data-doc-example="menu" data-preview="overlay">
      <div className="menu-example-stage">
        <Menu
          style="button"
          label="Project actions"
          items={[
            {
              kind: "item",
              id: "duplicate",
              label: "Duplicate project",
              onClick: () => setCopies((count) => count + 1),
            },
            {
              kind: "item",
              id: "pin",
              label: pinned ? "Unpin project" : "Pin project",
              onClick: () => setPinned((current) => !current),
            },
          ]}
        />
      </div>
      <Text as="p" role="status">
        {copies} project {copies === 1 ? "copy" : "copies"}. {pinned ? "Pinned." : "Unpinned."}
      </Text>
    </div>
  )
}
