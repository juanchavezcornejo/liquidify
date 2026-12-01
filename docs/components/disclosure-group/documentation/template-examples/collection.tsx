import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function CollectionDetails() {
  return (
    <div className="disclosure-example" data-doc-example>
      <p className="disclosure-summary">Your print is ready for collection.</p>
      <DisclosureGroup label="Pickup instructions">
        <p className="disclosure-detail">Bring your order number to the print counter on the ground floor.</p>
      </DisclosureGroup>
    </div>
  )
}
