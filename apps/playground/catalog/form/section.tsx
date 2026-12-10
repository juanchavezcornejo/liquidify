"use client"

import { Form, LabeledContent, Section } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function Example() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Form>
        <Section key="profile" title="Profile" footer="Your team can see these details.">
          <LabeledContent label="Name" value="Ada Lovelace" />
          <LabeledContent label="Role" value="Administrator" />
        </Section>
        <Form.Section key="workspace" title="Workspace">
          <LabeledContent label="Region" value="Europe" />
        </Form.Section>
      </Form>
    </div>
  )
}
