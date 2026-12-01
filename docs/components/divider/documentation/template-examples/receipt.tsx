import { Divider } from "@liquidify/react/divider"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function OrderTotal() {
  return (
    <div className="divider-example" data-doc-example>
      <p className="divider-amount"><span>Print</span><span>$24.00</span></p>
      <p className="divider-amount"><span>Postage</span><span>$4.00</span></p>
      <Divider orientation="horizontal" />
      <p className="divider-amount"><strong>Total</strong><strong>$28.00</strong></p>
    </div>
  )
}
