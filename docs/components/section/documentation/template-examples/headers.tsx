import { IncreaseContrast } from "@liquidify/glass"
import { Section, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./examples.css"

export default function Example() {
  return (
    <div data-doc-example className="section-example section-example-stack">
      <IncreaseContrast level="on">
        <Section title="Fallback title" header="Storage" labelProps={{ variant: "footnote", weight: "bold", color: "primary" }} footer="Changes apply to this device.">
          <div className="section-example-row"><span>Available space</span><strong>24 GB</strong></div>
        </Section>
        <Section header={<h3 className="section-example-heading">Sync options</h3>} footer={<Text variant="footnote">Last checked <strong>just now</strong>.</Text>}>
          <div className="section-example-row"><span>Sync status</span><span>Up to date</span></div>
        </Section>
      </IncreaseContrast>
    </div>
  )
}
