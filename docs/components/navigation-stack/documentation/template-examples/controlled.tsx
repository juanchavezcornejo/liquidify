import { useState } from "react"
import { Button, Text } from "@liquidify/react"
import { NavigationStack } from "@liquidify/react/navigation-stack"
import "@liquidify/react/styles.css"
import "./layout.css"

type Destination = { id: string; title: string }
const chapter: Destination = { id: "chapter", title: "Chapter" }
const notes: Destination = { id: "notes", title: "Notes" }
const savedPath = [chapter, notes]

export default function ControlledPath() {
  const [path, setPath] = useState<readonly Destination[]>(savedPath)
  const [locked, setLocked] = useState(false)

  return (
    <div data-doc-example="navigation-stack">
      <div className="navigation-example-toolbar">
        <Text as="p">
          Committed path: {path.length ? path.map((item) => item.title).join(" / ") : "Empty"}
        </Text>
        <div className="navigation-example-actions">
          <Button aria-label="Restore saved path" onClick={() => setPath(savedPath)}>
            Restore saved path
          </Button>
          <Button aria-label="Lock path" aria-pressed={locked} onClick={() => setLocked(!locked)}>
            Lock path
          </Button>
        </div>
      </div>
      <div className="navigation-example-frame">
        <NavigationStack<Destination>
          backLabel="Back"
          value={path}
          onChange={(next) => {
            if (!locked) setPath(next)
          }}
          getDestinationKey={(item) => item.id}
          renderDestination={(item, navigation) => (
            <div className="navigation-example-body">
              <Text as="h2" variant="title2" tabIndex={-1}>
                {item.title}
              </Text>
              <Text as="p">
                {item.id === notes.id
                  ? "Marginal notes for the first chapter."
                  : "Read the chapter or open its notes."}
              </Text>
              {item.id === chapter.id ? (
                <Button aria-label="Open notes" onClick={() => navigation.push(notes)}>
                  Open notes
                </Button>
              ) : (
                <Button aria-label="Return to library" onClick={navigation.popToRoot}>
                  Return to library
                </Button>
              )}
            </div>
          )}
        >
          {(navigation) => (
            <div className="navigation-example-body">
              <Text as="h2" variant="title2" tabIndex={-1}>
                Library
              </Text>
              <Button aria-label="Open chapter" onClick={() => navigation.push(chapter)}>
                Open chapter
              </Button>
            </div>
          )}
        </NavigationStack>
      </div>
    </div>
  )
}
