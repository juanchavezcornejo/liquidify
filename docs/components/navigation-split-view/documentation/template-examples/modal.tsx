import { useState } from "react"
import { Button, Heading, Icon, Text } from "@liquidify/react"
import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import "@liquidify/react/styles.css"
import "./preview.css"

const notes = [
  { title: "Departures", text: "The first ferry leaves the harbor at 8 a.m." },
  {
    title: "Tickets",
    text: "Collect your ticket at the kiosk before boarding.",
  },
]

export default function App() {
  const [note, setNote] = useState(notes[0]!)
  return (
    <div className="split-example-viewport" data-doc-example="navigation-split-view" data-preview="overlay">
      <NavigationSplitView
        title="Ferry guide"
        skipLinkLabel="Skip to ferry guide"
        compactPresentation="modal"
        compactSidebarLabel="Guide sections"
        compactSidebarCloseLabel="Close sections"
        sidebarToggleLabels={{ show: "Show sections", hide: "Hide sections" }}
        sidebarProps={{ "aria-label": "Guide sections" }}
        topBar={null}
        bottomBar={null}
        sidebar={(layout) => (
          <div className="split-column">
            <Heading as="h2" variant="subsection">
              Guide sections
            </Heading>
            {notes.map((item) => (
              <Button
                key={item.title}
                aria-label={item.title}
                aria-pressed={note === item}
                leadingIcon={
                  note === item ? <Icon name="checkmark" /> : undefined
                }
                variant={note === item ? "glassProminent" : "glass"}
                onClick={() => {
                  setNote(item)
                  layout.setCompactOpen(false)
                }}
              >
                {item.title}
              </Button>
            ))}
          </div>
        )}
      >
        {(layout) => (
          <div className="split-column">
            {layout.compactLayout && (
              <Button
                aria-label="Browse sections"
                onClick={() => layout.setCompactOpen(true)}
              >
                Browse sections
              </Button>
            )}
            <Heading as="h1">{note.title}</Heading>
            <Text as="p">{note.text}</Text>
          </div>
        )}
      </NavigationSplitView>
    </div>
  )
}
