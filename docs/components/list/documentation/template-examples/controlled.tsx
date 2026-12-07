import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [appearance, setAppearance] = useState<string | null>("system")
  return (
    <main data-doc-example="list">
      <List selectionMode="single" value={appearance} onChange={setAppearance} aria-label="Appearance">
        <List.Section key="automatic" header="Automatic" labelProps={{ color: "primary" }}>
          <List.Item key="system" label="Use system appearance" value="system" />
        </List.Section>
        <List.Section
          key="manual"
          header="Choose an appearance"
          footer="The parent owns the selected value across both sections."
          labelProps={{ color: "primary" }}
          footerProps={{ color: "primary" }}
        >
          <List.Item key="light" label="Light" value="light" />
          <List.Item key="dark" label="Dark" value="dark" />
          <List.Item key="managed" label="Managed appearance" value="managed" disabled />
        </List.Section>
      </List>
      <div className="list-doc-actions">
        <Button
          variant="bordered"
          tint="indigo"
          aria-label="Clear selection"
          onClick={() => setAppearance(null)}
        >
          Clear selection
        </Button>
      </div>
      <Text as="p" wrap="breakWord" role="status">
        Selected: {appearance ?? "none"}
      </Text>
    </main>
  )
}
