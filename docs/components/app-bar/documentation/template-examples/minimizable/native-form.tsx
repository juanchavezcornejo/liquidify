import { Text } from "@liquidify/react/text"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { GlassPrimitive } from "@liquidify/glass"
import { AppBar, Button, TextField } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function NativeForm() {
  const [minimized, setMinimized] = useState(true)
  const [validationRequest, setValidationRequest] = useState(0)
  const [result, setResult] = useState("")
  const region = useRef<HTMLDivElement>(null)
  const firstInvalid = useRef<HTMLInputElement | null>(null)
  const validationTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (validationTimer.current !== null) clearTimeout(validationTimer.current)
    },
    [],
  )
  useLayoutEffect(() => {
    if (!validationRequest) return
    const field = firstInvalid.current
    firstInvalid.current = null
    if (field?.isConnected) field.focus()
  }, [validationRequest])
  return (
    <form
      data-doc-example
      className="minimizable-example"
      onInvalidCapture={(event) => {
        if (!(event.target instanceof HTMLInputElement) || !region.current?.contains(event.target)) return
        // Native validation continues; the application reveals and focuses its first invalid field.
        event.preventDefault()
        if (firstInvalid.current) return
        firstInvalid.current = event.target
        // Collect the entire native validation pass before revealing its first invalid field.
        validationTimer.current = setTimeout(() => {
          validationTimer.current = null
          setMinimized(false)
          setValidationRequest((request) => request + 1)
        }, 0)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setResult(`Submitted: ${data.get("title")}`)
      }}
      onReset={() => {
        if (validationTimer.current !== null) clearTimeout(validationTimer.current)
        validationTimer.current = null
        firstInvalid.current = null
        setResult("")
      }}
    >
      <AppBar.MinimizableRegion
        ref={region}
        mode="independent"
        minimized={minimized}
        onMinimizedChange={setMinimized}
        expandLabel="Restore document fields"
        items={[
          {
            id: "fields",
            content: (
              <GlassPrimitive className="example-surface">
                <label>
                  <Text variant="inherit" color="inherit">Title</Text>
                  <TextField name="title" required defaultValue="" />
                </label>
                <label>
                  <Text variant="inherit" color="inherit">Recipient</Text>
                  <TextField name="recipient" type="email" required defaultValue="" />
                </label>
              </GlassPrimitive>
            ),
          },
        ]}
      />
      <div className="example-actions">
        <Button aria-label="Minimize document fields" onClick={() => setMinimized(true)}>
          Minimize fields
        </Button>
        <Button type="submit" aria-label="Submit document">
          Submit
        </Button>
        <Button type="reset" aria-label="Reset document">
          Reset
        </Button>
      </div>
      <Text as="p" role="status">
        {result || "Submit while minimized to reveal the first invalid field. Nothing is sent automatically."}
      </Text>
    </form>
  )
}
