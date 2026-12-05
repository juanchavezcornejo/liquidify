import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const [opened, setOpened] = useState(false)
  return (
    <main data-doc-example="list">
      <List aria-label="Workspace settings">
        <List.Section
          header="Workspace"
          footer="Choose a destination or open a local preference."
          labelProps={{ color: "primary" }}
          footerProps={{ color: "primary" }}
        >
          <List.Item key="overview" label="Project overview" href="#project-overview" disclosure />
          <List.Item
            key="notifications"
            label="Notifications"
            detail="On"
            detailProps={{ color: "primary" }}
            disclosure
            aria-expanded={opened}
            aria-controls="notification-preferences"
            onClick={() => setOpened((current) => !current)}
          />
          <List.Item
            key="version"
            label="Application version"
            detail="1.0"
            detailProps={{ color: "primary" }}
          />
          <List.Item key="managed" label="Managed preference" onClick={() => {}} disabled />
        </List.Section>
      </List>
      <Text as="p" wrap="breakWord" role="status">
        {opened ? "Notification preferences opened." : "No local preference opened."}
      </Text>
      <section id="notification-preferences" hidden={!opened} aria-label="Notification preferences">
        <Text as="p" wrap="breakWord">Daily summaries are on for this workspace.</Text>
      </section>
      <Text as="p" id="project-overview" wrap="breakWord">
        Project overview destination
      </Text>
    </main>
  )
}
