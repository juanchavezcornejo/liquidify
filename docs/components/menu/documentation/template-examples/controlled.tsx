import { useState } from "react"
import { Menu } from "@liquidify/react/menu"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [open, setOpen] = useState(false)
  return (
    <div className="menu-example" data-doc-example="menu" data-preview="overlay">
      <div className="menu-example-row">
        <div className="menu-example-stage">
          <Menu
            style="button"
            label="Controlled commands"
            open={open}
            onOpenChange={setOpen}
            items={[{ kind: "item", id: "done", label: "Done" }]}
          />
        </div>
        <Button type="button" variant="bordered" aria-label="Show commands" onClick={() => setOpen(true)}>
          Show commands
        </Button>
      </div>
      <Text as="p" role="status">
        {open ? "Commands are open." : "Commands are closed."}
      </Text>
    </div>
  )
}
