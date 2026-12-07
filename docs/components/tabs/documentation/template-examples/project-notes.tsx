import { useState } from "react"
import { Icon, Tabs, Text, TextField, Toggle } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function ProjectNotes() {
  const [section, setSection] = useState("notes")
  const [draft, setDraft] = useState("Check the gallery lighting")

  return (
    <div data-doc-example="project-notes" className="tabs-example">
      <Tabs aria-label="Exhibition project" contentPlacement="bottom" value={section} onChange={setSection}>
        <Tabs.Item value="notes" label="Notes" icon={<Icon name="text-editor" />}>
          <label className="tabs-example-field">
            <Text variant="inherit" color="inherit">Installation note</Text>
            <TextField value={draft} onChange={setDraft} />
          </label>
          <Toggle variant="checkbox" defaultChecked={false}>Lighting checked for this visit</Toggle>
        </Tabs.Item>
        <Tabs.Item value="brief" label="Brief" icon={<Icon name="doc-text" />}>
          <Text as="p">Gallery opens at 10 a.m. Review the installation note before opening.</Text>
        </Tabs.Item>
      </Tabs>
    </div>
  )
}
