import { Text } from "@liquidify/react/text"
import { useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import "@liquidify/react/styles.css"
import "./scroll.css"
import { Button, TextField, AdaptiveLayoutProvider, useAdaptiveLayoutInteraction, useNavigationSplitView } from "@liquidify/react"

function NoteEditor() {
  useAdaptiveLayoutInteraction({ active: true, target: "bottom" })
  const fieldId = useId()
  return <div><label htmlFor={fieldId}><Text variant="inherit" color="inherit">Draft note</Text></label><TextField id={fieldId} /></div>
}

export default function Transcript() {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const [editorHost, setEditorHost] = useState<HTMLDivElement | null>(null)
  const [editing, setEditing] = useState(false)
  const editorId = useId()
  const layout = useNavigationSplitView({ rootRef, scrollRef, bottomBar: { scrollBehavior: "hide" } })
  const root = layout.getRootProps()
  const scroll = layout.getScrollProps()
  const bar = layout.getBarProps("bottom")
  const editorLabel = editing ? "Close note editor" : "Open note editor"
  return (
    <div data-doc-example>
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
        <section aria-label="Transcript" ref={root.ref} onKeyDownCapture={root.onKeyDownCapture}>
          <Button aria-label={editorLabel} aria-controls={editorId} aria-expanded={editing}
            onClick={() => setEditing((open) => !open)}>
            {editorLabel}
          </Button>
          <section aria-label="Transcript entries" className="reading-surface"
            ref={scroll.ref} tabIndex={scroll.tabIndex} onScroll={scroll.onScroll}>
            {Array.from({ length: 30 }, (_, index) => <Text as="p" key={index}>Recording segment {index + 1}</Text>)}
          </section>
          <footer ref={bar.ref} inert={bar.inert} onFocus={bar.onFocus} onBlur={bar.onBlur}
            onPointerDownCapture={bar.onPointerDownCapture} onCompositionStartCapture={bar.onCompositionStartCapture}
            onCompositionEndCapture={bar.onCompositionEndCapture} hidden={layout.bottomBarState === "hidden"}>
            <Text>Transcript tools</Text>
          </footer>
        </section>
        {editing && editorHost && createPortal(<NoteEditor />, editorHost)}
      </AdaptiveLayoutProvider>
      <div id={editorId} ref={setEditorHost} />
    </div>
  )
}
