import { useId } from "react"
import { Button, Text, TextField } from "@liquidify/react"
import { NavigationStack } from "@liquidify/react/navigation-stack"
import "@liquidify/react/styles.css"
import "./layout.css"

function DraftField({ label }: { label: string }) {
  const id = useId()
  return (
    <div className="navigation-example-field">
      <label htmlFor={id}><Text variant="inherit" color="inherit">{label}</Text></label>
      <TextField id={id} defaultValue="" />
    </div>
  )
}

function NotesStack() {
  return (
    <div className="navigation-example-inner">
      <NavigationStack<string>
        backLabel="Back to note list"
        getDestinationKey={String}
        renderDestination={(title) => (
          <div className="navigation-example-body">
            <Text as="h3" variant="title3" tabIndex={-1}>
              {title}
            </Text>
            <DraftField label="Note draft" />
          </div>
        )}
      >
        {(navigation) => (
          <div className="navigation-example-body">
            <Text as="h3" variant="title3" tabIndex={-1}>
              Note list
            </Text>
            <Button aria-label="Edit a note" onClick={() => navigation.push("Note details")}>
              Edit a note
            </Button>
          </div>
        )}
      </NavigationStack>
    </div>
  )
}

export default function NestedEditing() {
  return (
    <div data-doc-example="navigation-stack" className="navigation-example-editor">
      <NavigationStack<string>
        backLabel="Back to library"
        getDestinationKey={String}
        renderDestination={(chapter, navigation) => (
          <div className="navigation-example-body">
            <Text as="h2" variant="title2" tabIndex={-1}>
              {chapter}
            </Text>
            {chapter === "Chapter editor" && (
              <Button
                aria-label="Replace this chapter"
                onClick={() => navigation.replace("Replacement chapter")}
              >
                Replace this chapter
              </Button>
            )}
            <NotesStack />
          </div>
        )}
      >
        {(navigation) => (
          <div className="navigation-example-body">
            <Text as="h2" variant="title2" tabIndex={-1}>
              Library
            </Text>
            <DraftField label="Library draft" />
            <Button aria-label="Open chapter editor" onClick={() => navigation.push("Chapter editor")}>
              Open chapter editor
            </Button>
          </div>
        )}
      </NavigationStack>
    </div>
  )
}
