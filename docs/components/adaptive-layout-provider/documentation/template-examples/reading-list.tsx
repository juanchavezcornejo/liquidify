import { useId, useRef } from "react"
import "@liquidify/react/styles.css"
import "./scroll.css"
import { Button, AdaptiveLayoutProvider, useAdaptiveLayoutContext, useNavigationSplitView } from "@liquidify/react"

function NotesToggle({ notesId }: { notesId: string }) {
  const layout = useAdaptiveLayoutContext()
  if (!layout) return null
  return (
    <Button aria-label="Reading notes" aria-controls={notesId} aria-expanded={layout.sidebarOpen}
      onClick={() => layout.setSidebarOpen(!layout.sidebarOpen, "toggle")}>
      Reading notes
    </Button>
  )
}

export default function ReadingList() {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const notesId = useId()
  const layout = useNavigationSplitView({ rootRef, scrollRef, defaultValue: "detailOnly" })

  const root = layout.getRootProps()
  const scroll = layout.getScrollProps()
  const notes = layout.getSidebarProps()

  return (
    <section data-doc-example aria-label="Reading desk" ref={root.ref} onKeyDownCapture={root.onKeyDownCapture}>
      <AdaptiveLayoutProvider controller={layout}>
        <NotesToggle notesId={notesId} />
        <aside id={notesId} aria-label="Reading notes" hidden={!layout.sidebarOpen}
          ref={notes.ref} inert={notes.inert} onFocus={notes.onFocus} onBlur={notes.onBlur}>
          Compare the two accounts of the crossing.
        </aside>
        <section aria-label="Book excerpt" className="reading-surface"
          ref={scroll.ref} tabIndex={scroll.tabIndex} onScroll={scroll.onScroll}>
          <h3>The night crossing</h3>
          <p>At dusk the crew set out from the sheltered cove.</p>
          <p>Lanterns marked the channel until the coast dropped from view.</p>
          <p>Just before dawn the headland appeared on the horizon.</p>
        </section>
      </AdaptiveLayoutProvider>
    </section>
  )
}
