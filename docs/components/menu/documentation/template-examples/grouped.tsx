import { useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [result, setResult] = useState("Choose a related command.")
  return (
    <div className="menu-anatomy" data-doc-example data-preview="overlay">
      <div className="menu-anatomy-demo">
        <Text as="p" variant="caption">
          1 · Visible trigger
        </Text>
        <Menu
          label="Project actions"
          defaultOpen
          items={[
            {
              kind: "section",
              id: "organize",
              label: "Organize",
              items: [
                {
                  kind: "item",
                  id: "duplicate",
                  label: "Duplicate project",
                  onClick: () => setResult("Project duplicated."),
                },
                { kind: "item", id: "move", label: "Move project", disabled: true },
              ],
            },
            {
              kind: "submenu",
              id: "export",
              label: "Export",
              items: [
                { kind: "item", id: "pdf", label: "Export PDF", onClick: () => setResult("PDF export requested.") },
                { kind: "item", id: "text", label: "Export text", onClick: () => setResult("Text export requested.") },
              ],
            },
            {
              kind: "section",
              id: "danger",
              items: [
                {
                  kind: "item",
                  id: "archive",
                  label: "Archive project…",
                  role: "destructive",
                  onClick: () => setResult("The application would ask for confirmation before archiving."),
                },
              ],
            },
          ]}
        />
      </div>
      <div className="menu-anatomy-key">
        <Text as="p">2 · Section labels group related commands.</Text>
        <Text as="p">3 · Export opens a submenu on the same surface.</Text>
        <Text as="p">4 · A separator sets the destructive command apart.</Text>
        <Text as="p" role="status">
          {result}
        </Text>
      </div>
    </div>
  )
}
