import { Text } from "@liquidify/react/text"
import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function CollectionDetails() {
  return (
    <div className="disclosure-example" data-doc-example>
      <div className="disclosure-summary">
        <Text as="p">Your print is ready for collection.</Text>
      </div>
      <DisclosureGroup label="Pickup instructions">
        <div className="disclosure-detail">
          <Text as="p">Bring your order number to the print counter on the ground floor.</Text>
        </div>
      </DisclosureGroup>
    </div>
  )
}
