import { useState } from "react"
import { GlassPrimitive } from "@liquidify/glass"
import { Button, MinimizableBarRegion } from "@liquidify/react"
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
      <label>
        Request policy{" "}
        <select
          value={policy}
          onChange={(event) => {
            setPolicy(event.target.value)
            setPending(undefined)
          }}
        >
          <option value="accept">Accept immediately</option>
          <option value="readonly">Read only</option>
          <option value="delay">Apply later</option>
        </select>
      </label>
      <label>
        Outside draft <input defaultValue="Keep writing here" />
      </label>
      <MinimizableBarRegion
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
                  Retained draft <input defaultValue="Keep this draft" />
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
      <p role="status">
        {pending === undefined ? "No pending request." : "Expansion requested; the parent has not committed it."}
      </p>
    </div>
  )
}
