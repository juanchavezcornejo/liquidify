import { useState } from "react"
import { Button, AppBar } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function CustomTrigger() {
  const [minimized, setMinimized] = useState(true)
  return (
    <div data-doc-example className="minimizable-example">
      <AppBar.MinimizableRegion
        mode="independent"
        minimized={minimized}
        onMinimizedChange={setMinimized}
        expandLabel="Restore editing tools"
        compactLabel="Tools"
        trigger={(props) => <Button ref={props.ref}
            aria-label={props["aria-label"]} aria-expanded={props["aria-expanded"]} aria-controls={props["aria-controls"]}
            onClick={props.onClick} leadingIcon={props.leadingIcon} children={props.children} variant="glass" />}
        items={[{ id: "format", content: <Button aria-label="Format selection">Format</Button> }]}
      />
      <Button aria-label="Minimize editing tools" onClick={() => setMinimized(true)}>
        Minimize tools
      </Button>
    </div>
  )
}
