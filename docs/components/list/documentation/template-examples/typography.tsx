import { List } from "@liquidify/react/list"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  return (
    <main data-doc-example>
      <List aria-label="Account details">
        <List.Section
          header="Account"
          labelProps={{ color: "primary", weight: "bold" }}
          footer="Your changes stay on this device."
          footerProps={{ variant: "body", color: "primary", weight: "medium" }}
        >
          <List.Item label="Display name" detail="Ada Lovelace" labelProps={{ weight: "semibold" }} detailProps={{ color: "primary" }} />
        </List.Section>
        <List.Section
          header="Rich content"
          footer={<Text color="primary" weight="bold">This Text keeps its own typography.</Text>}
          footerProps={{ color: "secondary" }}
        >
          <List.Item label={<Text color="primary" italic>Research workspace</Text>} detail="Personal" />
        </List.Section>
      </List>
    </main>
  )
}
