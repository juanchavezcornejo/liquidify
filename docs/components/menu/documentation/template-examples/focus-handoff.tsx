import { useRef, useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Dialog } from "@liquidify/react/dialog"
import { TextField } from "@liquidify/react/text-field"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [open, setOpen] = useState(false),
    [name, setName] = useState("Coastal notes")
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <div className="menu-example" data-doc-example data-preview="overlay">
      <Menu
        label="Document actions"
        ref={trigger}
        items={[{ kind: "item", id: "rename", label: "Rename document…", onClick: () => setOpen(true) }]}
      />
      <Text as="p">{name}</Text>
      <Dialog
        title="Rename document"
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) requestAnimationFrame(() => trigger.current?.focus())
        }}
        actions={[{ id: "done", label: "Done" }]}
      >
        <TextField aria-label="Document name" value={name} onChange={setName} />
      </Dialog>
    </div>
  )
}
