import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { GlassPrimitive } from "@liquidify/glass"
import { AppBar, Button, TextField, Picker } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Controlled() {
  const [minimized, setMinimized] = useState(true)
  const [policy, setPolicy] = useState("accept")
  const [pending, setPending] = useState<boolean | undefined>()
  return (
    <div data-doc-example className="minimizable-example">
      <div>
        <Text as="p">Request policy</Text>
        <Picker aria-label="Request policy" variant="segmented" value={policy}
          onChange={(value) => { setPolicy(value); setPending(undefined) }}
          items={[{ value: "accept", label: "Accept immediately" }, { value: "readonly", label: "Read only" }, { value: "delay", label: "Apply later" }]} />
      </div>
      <label>
        <Text variant="inherit" color="inherit">Outside draft</Text>
        <TextField defaultValue="Keep writing here" />
      </label>
      <AppBar.MinimizableRegion
        mode="independent"
        minimized={minimized}
        onMinimizedChange={
          policy === "readonly"
            ? undefined
            : (next) => {
                if (policy === "delay") setPending(next)
                else setMinimized(next)
              }
        }
        expandLabel="Restore draft controls"
        items={[
          {
            id: "draft",
            content: (
              <GlassPrimitive className="example-surface">
                <label>
                  <Text variant="inherit" color="inherit">Retained draft</Text>
                  <TextField defaultValue="Keep this draft" />
                </label>
              </GlassPrimitive>
            ),
          },
        ]}
      />
      <div className="example-actions">
        <Button
          aria-label="Apply requested expansion"
          disabled={pending === undefined}
          onClick={() => {
            if (pending !== undefined) setMinimized(pending)
            setPending(undefined)
          }}
        >
          Apply request
        </Button>
        <Button
          aria-label="Minimize draft controls"
          onClick={() => {
            setMinimized(true)
            setPending(undefined)
          }}
        >
          Minimize
        </Button>
      </div>
      <Text as="p" role="status">
        {pending === undefined ? "No pending request." : "Expansion requested; the parent has not committed it."}
      </Text>
    </div>
  )
}
