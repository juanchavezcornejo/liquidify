import { List } from "@liquidify/react/list"
import { useState } from "react"
import { Sidebar } from "@liquidify/react/sidebar"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const shelves = [
  { id: "fieldwork", label: "Fieldwork" },
  { id: "studio", label: "Studio" },
]
const books = [
  { title: "Tide tables", shelf: "fieldwork", favorite: true },
  { title: "Birdsong atlas", shelf: "fieldwork", favorite: false },
  { title: "Printmaking notes", shelf: "studio", favorite: false },
]

export default function Library() {
  const [view, setView] = useState<string | null>("all")
  const heading =
    view === "all"
      ? "All items"
      : view === "favorites"
        ? "Favorites"
        : shelves.find((shelf) => shelf.id === view)?.label
  const visible = books.filter(
    (book) => view === "all" || (view === "favorites" ? book.favorite : book.shelf === view),
  )

  return (
    <div data-doc-example="library" className="library-example">
      <div className="library-column">
        <Sidebar aria-label="Library" value={view} onChange={setView}>
          <Sidebar.Header key="header">
            <Text variant="headline">Library</Text>
          </Sidebar.Header>
          <Sidebar.Section key="browse" label="Browse">
            <Sidebar.Item key="all" aria-label="All items" value="all">
              All items
            </Sidebar.Item>
            <Sidebar.Item key="favorites" aria-label="Favorites" value="favorites">
              Favorites
            </Sidebar.Item>
            <Sidebar.Group key="shelves" label="Shelves" aria-label="Shelves" defaultExpanded>
              {shelves.map((shelf) => (
                <Sidebar.Item key={shelf.id} value={shelf.id} aria-label={shelf.label}>
                  {shelf.label}
                </Sidebar.Item>
              ))}
            </Sidebar.Group>
          </Sidebar.Section>
          <Sidebar.Footer key="footer">
            <Text variant="footnote">Signed in</Text>
          </Sidebar.Footer>
        </Sidebar>
      </div>
      <div className="library-detail">
        <Text as="h3" variant="headline">
          {heading}
        </Text>
        <List>
          <List.Section>
            {visible.map(book => <List.Item key={book.title} label={book.title} />)}
          </List.Section>
        </List>
      </div>
    </div>
  )
}
