import { useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import "@liquidify/react/styles.css"
import "./scroll.css"
import { Button, TextField, AdaptiveLayoutProvider, useAdaptiveLayoutInteraction, useNavigationSplitView } from "@liquidify/react"

function NoteEditor() {
  useAdaptiveLayoutInteraction({ active: true, target: "bottom" })
  const fieldId = useId()
  return <div><label htmlFor={fieldId}>Draft note</label><TextField id={fieldId} /></div>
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
      <AdaptiveLayoutProvider controller={layout}>
        <section aria-label="Transcript" ref={root.ref} onKeyDownCapture={root.onKeyDownCapture}>
          <Button aria-label={editorLabel} aria-controls={editorId} aria-expanded={editing}
            onClick={() => setEditing((open) => !open)}>
            {editorLabel}
          </Button>
          <section aria-label="Transcript entries" className="reading-surface"
            ref={scroll.ref} tabIndex={scroll.tabIndex} onScroll={scroll.onScroll}>
            {Array.from({ length: 30 }, (_, index) => <p key={index}>Recording segment {index + 1}</p>)}
          </section>
          <footer ref={bar.ref} inert={bar.inert} onFocus={bar.onFocus} onBlur={bar.onBlur}
            onPointerDownCapture={bar.onPointerDownCapture} onCompositionStartCapture={bar.onCompositionStartCapture}
            onCompositionEndCapture={bar.onCompositionEndCapture} hidden={layout.bottomBarState === "hidden"}>
            Transcript tools
          </footer>
        </section>
        {editing && editorHost && createPortal(<NoteEditor />, editorHost)}
      </AdaptiveLayoutProvider>
      <div id={editorId} ref={setEditorHost} />
    </div>
  )
}
