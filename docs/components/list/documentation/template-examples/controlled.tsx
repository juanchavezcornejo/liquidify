import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [appearance, setAppearance] = useState<string | null>("system")
  return (
    <main data-doc-example>
      <List selectionMode="single" value={appearance} onChange={setAppearance} aria-label="Appearance">
        <List.Section header="Automatic">
          <List.Item label="Use system appearance" value="system" />
        </List.Section>
        <List.Section header="Choose an appearance" footer="The parent owns the selected value across both sections.">
          <List.Item label="Light" value="light" />
          <List.Item label="Dark" value="dark" />
          <List.Item label="Managed appearance" value="managed" disabled />
        </List.Section>
      </List>
      <div className="list-doc-actions"><Button aria-label="Clear selection" onClick={() => setAppearance(null)}>Clear selection</Button></div>
      <p className="list-doc-status" role="status">Selected: {appearance ?? "none"}</p>
    </main>
  )
}
