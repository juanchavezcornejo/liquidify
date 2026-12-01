import { Material } from "@liquidify/glass"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  return (
    <div className="context-example" data-doc-example data-preview="overlay">
      <Material default="clear">
        <ContextMenu
          aria-label="Default frosted actions"
          items={[{ id: "copy", label: "Copy details" }]}
        >
          <article className="context-card">
            <h3>Frosted default</h3>
            <p>The surrounding provider uses clear material.</p>
          </article>
        </ContextMenu>
      </Material>
      <ContextMenu
        material="regular"
        aria-label="Explicit regular actions"
        items={[{ id: "copy", label: "Copy details" }]}
      >
        <article className="context-card">
          <h3>Explicit regular material</h3>
          <p>An instance prop overrides the frosted default.</p>
        </article>
      </ContextMenu>
    </div>
  )
}
