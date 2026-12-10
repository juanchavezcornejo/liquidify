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
        <h2>Source</h2>
        <ContextMenu aria-label="Original itinerary actions" items={actions}>
          <article className="context-card">
            <h3>Weekend itinerary</h3>
            <p>A compact summary</p>
          </article>
        </ContextMenu>
      </section>
      <section>
        <h2>Preview and actions</h2>
        <ContextMenu
          defaultOpen
          aria-label="Preview itinerary actions"
          items={actions}
          preview={() => (
            <article className="context-card">
              <h3>Weekend itinerary</h3>
              <p>Coastal walk · 9:00 AM</p>
              <p>Meet at the north trail entrance.</p>
            </article>
          )}
        >
          <span>Weekend itinerary</span>
        </ContextMenu>
      </section>
    </div>
  )
}
