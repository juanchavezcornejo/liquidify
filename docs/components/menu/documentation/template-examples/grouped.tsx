import { useRef, useState } from "react"
import { Dialog } from "@liquidify/react/dialog"
import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [result, setResult] = useState("Choose a related command.")
  const [confirming, setConfirming] = useState(false)
  const [archived, setArchived] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <div
      className="menu-anatomy"
      data-doc-example="menu"
      data-preview="overlay"
      data-capture-isolate="[role=menu]"
      data-capture-include="[role=menu] + .lq-menu-focus-ring"
      data-capture-stage="680x400"
      data-capture-mobile-stage="320x420"
      data-capture-keys="ArrowDown ArrowUp"
    >
      <div className="menu-anatomy-demo">
        <Text as="p" variant="caption">
          1 · Visible trigger
        </Text>
        <Menu
          style="button"
          label="Project actions"
          ref={trigger}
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
                  disabled: archived,
                  onClick: () => setConfirming(true),
                },
              ],
            },
          ]}
        />
      </div>
      <div className="menu-anatomy-key">
        <Text as="p">2 · Organize groups related commands.</Text>
        <Text as="p">3 · Export reveals the available formats.</Text>
        <Text as="p">4 · A separator sets Archive project apart.</Text>
        <Text as="p" role="status">
          {result}
        </Text>
      </div>
      <Dialog
        size="small"
        title="Archive project?"
        description="This example will mark the project as archived."
        descriptionProps={{ color: "primary" }}
        open={confirming}
        onOpenChange={(next) => {
          setConfirming(next)
          if (!next) requestAnimationFrame(() => trigger.current?.focus())
        }}
        actions={[
          { id: "cancel", role: "cancel", label: "Cancel" },
          {
            id: "confirm",
            role: "destructive",
            label: "Archive project",
            onClick: () => {
              setArchived(true)
              setResult("Project archived.")
            },
          },
        ]}
      />
    </div>
  )
}
