import { Text } from "@liquidify/react/text"
import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function VisitDetails() {
  return (
    <div className="disclosure-example" data-doc-example>
      <div className="disclosure-summary">
        <Text as="p">Studio tour · Saturday at 10 am</Text>
      </div>
      <DisclosureGroup label="Meeting point" defaultExpanded>
        <div className="disclosure-detail">
          <Text as="p">Meet your guide at the garden entrance on Elm Street.</Text>
        </div>
      </DisclosureGroup>
      <DisclosureGroup label="Step-free access">
        <div className="disclosure-detail">
          <Text as="p">Use the level path from the east gate to the garden entrance.</Text>
        </div>
      </DisclosureGroup>
    </div>
  )
}
