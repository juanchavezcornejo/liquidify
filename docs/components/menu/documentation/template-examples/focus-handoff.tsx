import { useId, useRef, useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Dialog } from "@liquidify/react/dialog"
import { TextField } from "@liquidify/react/text-field"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const fieldId = useId()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("Coastal notes")
  const [draft, setDraft] = useState(name)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <div className="menu-example" data-doc-example="menu" data-preview="overlay">
      <Menu
        style="button"
        label="Document actions"
        ref={trigger}
        items={[
          {
            kind: "item",
            id: "rename",
            label: "Rename document…",
            onClick: () => {
              setDraft(name)
              setOpen(true)
            },
          },
        ]}
      />
      <Text as="p" role="status">
        {name}
      </Text>
      <Dialog
        size="small"
        title="Rename document"
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) requestAnimationFrame(() => trigger.current?.focus())
        }}
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "save", label: "Save", disabled: !draft.trim(), onClick: () => setName(draft.trim()) },
        ]}
      >
        <div className="menu-example-stack">
          <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Document name</Text></label>
          <TextField id={fieldId} value={draft} onChange={setDraft} />
        </div>
      </Dialog>
    </div>
  )
}
