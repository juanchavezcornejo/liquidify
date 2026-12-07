import { Text } from "@liquidify/react/text"
import { Divider } from "@liquidify/react/divider"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function OrderTotal() {
  return (
    <div className="divider-example" data-doc-example>
      <div className="divider-amount"><Text variant="inherit" color="inherit">Print</Text><Text variant="inherit" color="inherit">$24.00</Text></div>
      <div className="divider-amount"><Text variant="inherit" color="inherit">Postage</Text><Text variant="inherit" color="inherit">$4.00</Text></div>
      <Divider orientation="horizontal" />
      <div className="divider-amount"><Text as="strong" variant="inherit" color="inherit" weight="bold">Total</Text><Text as="strong" variant="inherit" color="inherit" weight="bold">$28.00</Text></div>
    </div>
  )
}
