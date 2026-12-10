import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { List } from "@liquidify/react/list"
import "@liquidify/react/styles.css"
import "./layout.css"

const initialItems = [
  { id: "engineering", label: "Engineering", detail: "12 members" },
  { id: "design", label: "Design", detail: "8 members" },
  { id: "research", label: "Research", detail: "5 members" },
]

export default function App() {
  const [items, setItems] = useState(initialItems)
  const [selected, setSelected] = useState<string | null>("design")
  return (
    <main data-doc-example="list">
      <div className="list-doc-actions">
        <Button
          variant="bordered"
          tint="indigo"
          aria-label="Reverse order"
          onClick={() => setItems((current) => [...current].reverse())}
        >
          Reverse order
        </Button>
      </div>
      <List selectionMode="single" value={selected} onChange={setSelected} aria-label="Workspace">
        <List.Section
          header="Available workspaces"
          footer="Stable item IDs are both React keys and selection values."
          labelProps={{ color: "primary" }}
          footerProps={{ color: "primary" }}
        >
          {items.map((item) => (
            <List.Item
              key={item.id}
              value={item.id}
              label={item.label}
              detail={item.detail}
              detailProps={{ color: "primary" }}
            />
          ))}
        </List.Section>
      </List>
      <Text as="p" wrap="breakWord" role="status">
        Selected workspace: {selected ?? "none"}
      </Text>
    </main>
  )
}
