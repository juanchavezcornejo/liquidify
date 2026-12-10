import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [lastRequest, setLastRequest] = useState("No change requested")
  return (
    <main data-doc-example="list">
      <List
        selectionMode="single"
        defaultValue="weekly"
        onChange={setLastRequest}
        aria-label="Summary frequency"
      >
        <List.Section
          header="Email summaries"
          footer="Weekly seeds the selection only when this List mounts."
          labelProps={{ color: "primary" }}
          footerProps={{ color: "primary" }}
        >
          <List.Item key="daily" label="Daily" value="daily" />
          <List.Item key="weekly" label="Weekly" value="weekly" />
          <List.Item key="never" label="Never" value="never" />
        </List.Section>
      </List>
      <Text as="p" wrap="breakWord" role="status">
        Last change: {lastRequest}
      </Text>
    </main>
  )
}
