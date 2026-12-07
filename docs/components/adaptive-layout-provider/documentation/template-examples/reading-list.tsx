import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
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
        <NotesToggle notesId={notesId} />
        <aside id={notesId} aria-label="Reading notes" hidden={!layout.sidebarOpen}
          ref={notes.ref} inert={notes.inert} onFocus={notes.onFocus} onBlur={notes.onBlur}>
          <Text>Compare the two accounts of the crossing.</Text>
        </aside>
        <section aria-label="Book excerpt" className="reading-surface"
          ref={scroll.ref} tabIndex={scroll.tabIndex} onScroll={scroll.onScroll}>
          <Heading as="h3">The night crossing</Heading>
          <Text as="p">At dusk the crew set out from the sheltered cove.</Text>
          <Text as="p">Lanterns marked the channel until the coast dropped from view.</Text>
          <Text as="p">Just before dawn the headland appeared on the horizon.</Text>
        </section>
      </AdaptiveLayoutProvider>
    </section>
  )
}
