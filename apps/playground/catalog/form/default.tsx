"use client"

import { Form, LabeledContent, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function App({ title = "Email digest" }: { title?: string } = {}) {
  const [enabled, setEnabled] = useState(false)

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Form>
        <Form.Header key="digest-heading" labelProps={{ color: "primary" }}>
          {title}
        </Form.Header>
        <Form.Body key="digest-settings">
          <LabeledContent label="Send digest" align="center">
            <Toggle aria-label="Send digest" checked={enabled} onChange={setEnabled} />
          </LabeledContent>
          {enabled && <LabeledContent label="Frequency" value="Daily" valueProps={{ color: "primary" }} />}
        </Form.Body>
        <Form.Footer key="digest-note" labelProps={{ color: "primary", variant: "footnote" }}>
          Uses the account email.
        </Form.Footer>
      </Form>
    </div>
  )
}
