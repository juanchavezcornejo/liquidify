import { Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function NestedThemes() {
  return <div data-doc-example className="theme-example theme-columns">
    <Theme type="light"><section className="theme-panel" aria-label="Light scope"><strong>Light scope</strong><p>A scheme applies to its descendants.</p>
      <Theme type="dark"><section className="theme-panel" aria-label="Nested dark scope"><strong>Nested dark scope</strong><p>The nearest scope wins.</p></section></Theme>
    </section></Theme>
    <Theme type="dark"><section className="theme-panel" aria-label="Dark sibling scope"><strong>Dark sibling scope</strong><p>A sibling keeps its own appearance.</p></section></Theme>
  </div>
}
