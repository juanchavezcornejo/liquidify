import { IncreaseContrast } from "@liquidify/glass"
import { Section } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "./examples.css"

export default function Example() {
  const [showRecovery, setShowRecovery] = useState(false)
  return (
    <div data-doc-example className="section-example section-example-stack">
      <label className="section-example-option">
        <input type="checkbox" checked={showRecovery} onChange={(event) => setShowRecovery(event.target.checked)} />
        Show recovery email
      </label>
      <IncreaseContrast level="on">
        <Section title="Contact details" footer="Edit the email, then toggle the recovery row. The retained email draft stays in place.">
          {showRecovery && <label key="recovery" className="section-example-row">Recovery email<input type="email" defaultValue="recovery@example.com" /></label>}
          <label key="email" className="section-example-row">Email<input type="email" defaultValue="ada@example.com" /></label>
          {false}
          <label key="name" className="section-example-row">Display name<input defaultValue="Ada" /></label>
          {null}
        </Section>
      </IncreaseContrast>
    </div>
  )
}
