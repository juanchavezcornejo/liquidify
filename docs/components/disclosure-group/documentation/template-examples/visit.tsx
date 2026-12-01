import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function VisitDetails() {
  return (
    <div className="disclosure-example" data-doc-example>
      <p className="disclosure-summary">Studio tour · Saturday at 10 am</p>
      <DisclosureGroup label="Meeting point" defaultExpanded>
        <p className="disclosure-detail">Meet your guide at the garden entrance on Elm Street.</p>
      </DisclosureGroup>
      <DisclosureGroup label="Step-free access">
        <p className="disclosure-detail">Use the level path from the east gate to the garden entrance.</p>
      </DisclosureGroup>
    </div>
  )
}
