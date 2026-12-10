import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const actions = [
    { id: "copy", label: "Copy details" },
    { id: "delete", label: "Delete itinerary", role: "destructive" as const },
  ]
  return (
    <div className="context-example context-anatomy" data-doc-example data-preview="overlay" data-capture-keys="ArrowDown ArrowUp">
      <section>
        <Heading as="h2">Source</Heading>
        <ContextMenu aria-label="Original itinerary actions" items={actions}>
          <article className="context-card">
            <Heading as="h3">Weekend itinerary</Heading>
            <Text as="p">A compact summary</Text>
          </article>
        </ContextMenu>
      </section>
      <section>
        <Heading as="h2">Preview and actions</Heading>
        <ContextMenu
          defaultOpen
          aria-label="Preview itinerary actions"
          items={actions}
          preview={() => (
            <article className="context-card">
              <Heading as="h3">Weekend itinerary</Heading>
              <Text as="p">Coastal walk · 9:00 AM</Text>
              <Text as="p">Meet at the north trail entrance.</Text>
            </article>
          )}
        >
          <Text variant="inherit" color="inherit">Weekend itinerary</Text>
        </ContextMenu>
      </section>
    </div>
  )
}
