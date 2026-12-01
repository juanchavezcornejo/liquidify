import { useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [inspected, setInspected] = useState(false)
  const items = [
    {
      kind: "item" as const,
      id: "inspect",
      label: inspected ? "Hide project details" : "Inspect project",
      onClick: () => setInspected((shown) => !shown),
    },
  ]
  return (
    <div className="menu-example" data-doc-example="menu" data-preview="overlay">
      <div className="menu-example-row">
        <div className="menu-example-stack">
          <Text as="p">menu · regular</Text>
          <Menu label="Actions" items={items} />
        </div>
        <div className="menu-example-stack">
          <Text as="p">button · small</Text>
          <Menu label="Actions" style="button" size="small" items={items} />
        </div>
        <div className="menu-example-stack">
          <Text as="p">button · regular</Text>
          <Menu label="Actions" style="button" size="regular" items={items} />
        </div>
        <div className="menu-example-stack">
          <Text as="p">Disabled trigger</Text>
          <Menu label="Unavailable actions" disabled items={items} />
        </div>
      </div>
      <Text as="p" role="status">
        {inspected ? "Coastal notes · 3 contributors" : "Project details are hidden."}
      </Text>
    </div>
  )
}
