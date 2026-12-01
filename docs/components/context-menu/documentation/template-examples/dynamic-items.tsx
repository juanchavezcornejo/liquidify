import { useEffect, useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [open, setOpen] = useState(false),
    [updated, setUpdated] = useState(false)
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => setUpdated(true), 1500)
    return () => clearTimeout(timer)
  }, [open])
  return (
    <div className="context-example" data-doc-example data-preview="overlay">
      <ContextMenu
        open={open}
        onOpenChange={setOpen}
        aria-label="Download actions"
        items={[
          updated
            ? { id: "open", label: "Open downloaded file" }
            : { id: "download", label: "Download file" },
          { id: "details", label: "File details" },
        ]}
      >
        <article className="context-card">
          <h3>Trail map</h3>
          <p>{updated ? "Available offline" : "Becomes available shortly after opening"}</p>
        </article>
      </ContextMenu>
      <p>Each command keeps a stable id; a newly available command receives a new id.</p>
    </div>
  )
}
