import { IncreaseContrast } from "@liquidify/glass"
import { Form, Section } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./examples.css"

export default function Example() {
  return (
    <div data-doc-example className="section-example">
      <IncreaseContrast level="on">
        <Form>
          <Section title="Profile" footer="Your profile is visible to your team.">
            <div className="section-example-row"><span>Name</span><strong>Ada Lovelace</strong></div>
            <div className="section-example-row"><span>Role</span><span>Administrator</span></div>
          </Section>
          <Section title="Workspace">
            <div className="section-example-row"><span>Region</span><span>Europe</span></div>
          </Section>
        </Form>
      </IncreaseContrast>
    </div>
  )
}
