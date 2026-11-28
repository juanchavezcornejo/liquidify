import { useState } from "react"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [lastRequest, setLastRequest] = useState("No change requested")
  return (
    <main data-doc-example>
      <List selectionMode="single" defaultValue="weekly" onChange={setLastRequest} aria-label="Summary frequency">
        <List.Section header="Email summaries" footer="Weekly seeds the selection only when this List mounts.">
          <List.Item label="Daily" value="daily" />
          <List.Item label="Weekly" value="weekly" />
          <List.Item label="Never" value="never" />
        </List.Section>
      </List>
      <p className="list-doc-status" role="status">Last change: {lastRequest}</p>
    </main>
  )
}
