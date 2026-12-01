import { useState } from "react"
import { Button, MinimizableBarRegion } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function CustomTrigger() {
  const [minimized, setMinimized] = useState(true)
  return (
    <div data-doc-example className="minimizable-example">
      <MinimizableBarRegion
        mode="independent"
        minimized={minimized}
        onMinimizedChange={setMinimized}
        expandLabel="Restore editing tools"
        compactLabel="Tools"
        trigger={(props) => <Button loadingLabel="Loading" {...props} variant="glass" />}
        items={[{ id: "format", content: <Button aria-label="Format selection">Format</Button> }]}
      />
      <Button aria-label="Minimize editing tools" onClick={() => setMinimized(true)}>
        Minimize tools
      </Button>
    </div>
  )
}
