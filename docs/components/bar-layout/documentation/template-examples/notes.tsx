import { Text } from "@liquidify/react/text"
import { useId, useRef } from "react"
import { AdaptiveLayoutProvider, BarLayout, Button, useNavigationSplitView } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

function ProofNotes() {
  const notesId = useId()
  return (
    <BarLayout
      center={<Text as="strong" variant="inherit" color="inherit" weight="bold">Harbor proof</Text>}
      end={layout => layout && (
        <Button aria-label="Proof notes" aria-expanded={layout.sidebarOpen}
          aria-controls={layout.sidebarOpen ? notesId : undefined}
          onClick={() => layout.setSidebarOpen(!layout.sidebarOpen, "toggle")}>
          Notes
        </Button>
      )}
      sidebar={layout => layout?.sidebarOpen ? (
        <aside id={notesId} aria-label="Proof notes" className="proof-results">
          <Text>Keep the reflection on the left edge of the frame.</Text>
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
      <AdaptiveLayoutProvider
        topBarState={layout.topBarState}
        bottomBarState={layout.bottomBarState}
        sidebarOpen={layout.sidebarOpen}
        compactLayout={layout.compactLayout}
        requestBarState={layout.requestBarState}
        setSidebarOpen={layout.setSidebarOpen}
        expand={layout.expand}
        registerInteraction={layout.registerInteraction}
        registerRegion={layout.registerRegion}
        getRootProps={layout.getRootProps}
        getScrollProps={layout.getScrollProps}
        getBarProps={layout.getBarProps}
        getSidebarProps={layout.getSidebarProps}
        columnVisibility={layout.columnVisibility}
        setColumnVisibility={layout.setColumnVisibility}
        preferredCompactColumn={layout.preferredCompactColumn}
        compactColumn={layout.compactColumn}
        setPreferredCompactColumn={layout.setPreferredCompactColumn}
        compactOpen={layout.compactOpen}
        setCompactOpen={layout.setCompactOpen}
      >
        <ProofNotes />
      </AdaptiveLayoutProvider>
    </section>
  )
}
