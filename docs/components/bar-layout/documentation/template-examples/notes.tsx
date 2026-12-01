import { useId, useRef } from "react"
import { AdaptiveLayoutProvider, BarLayout, Button, useNavigationSplitView } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

function ProofNotes() {
  const notesId = useId()
  return (
    <BarLayout
      center={<strong>Harbor proof</strong>}
      end={layout => layout && (
        <Button aria-label="Proof notes" aria-expanded={layout.sidebarOpen}
          aria-controls={layout.sidebarOpen ? notesId : undefined}
          onClick={() => layout.setSidebarOpen(!layout.sidebarOpen, "toggle")}>
          Notes
        </Button>
      )}
      sidebar={layout => layout?.sidebarOpen ? (
        <aside id={notesId} aria-label="Proof notes" className="proof-results">
          Keep the reflection on the left edge of the frame.
        </aside>
      ) : null}
    />
  )
}

export default function ReviewDesk() {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const layout = useNavigationSplitView({ rootRef, scrollRef, defaultValue: "detailOnly" })
  const root = layout.getRootProps()
  return (
    <section data-doc-example className="proof-review" aria-label="Proof review desk"
      ref={root.ref} onKeyDownCapture={root.onKeyDownCapture}>
      <AdaptiveLayoutProvider controller={layout}>
        <ProofNotes />
      </AdaptiveLayoutProvider>
    </section>
  )
}
