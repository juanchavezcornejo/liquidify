import { useState } from "react"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [opened, setOpened] = useState(false)
  return (
    <main data-doc-example>
      <List aria-label="Workspace settings">
        <List.Section header="Workspace" footer="Choose a destination or open a local preference.">
          <List.Item label="Project overview" href="#project-overview" disclosure aria-current="page" />
          <List.Item label="Notifications" detail="On" disclosure onClick={() => setOpened(true)} />
          <List.Item label="Application version" detail="1.0" />
          <List.Item label="Managed preference" onClick={() => {}} disabled />
        </List.Section>
      </List>
      <p className="list-doc-status" role="status">{opened ? "Notification preferences opened." : "No local preference opened."}</p>
      <p id="project-overview" className="list-doc-status">Project overview destination</p>
    </main>
  )
}
