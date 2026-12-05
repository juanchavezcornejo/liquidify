import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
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
          aria-label="Inherited clear actions"
          items={[{ id: "copy", label: "Copy details" }]}
        >
          <article className="context-card">
            <Heading as="h3">Inherited clear material</Heading>
            <Text as="p">The surrounding provider uses clear material.</Text>
          </article>
        </ContextMenu>
        <ContextMenu
          material="regular"
          aria-label="Explicit regular actions"
          items={[{ id: "copy", label: "Copy details" }]}
        >
          <article className="context-card">
            <Heading as="h3">Explicit regular material</Heading>
            <Text as="p">This menu overrides the surrounding clear material.</Text>
          </article>
        </ContextMenu>
      </Material>
    </div>
  )
}
