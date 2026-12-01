import { IncreaseContrast } from "@liquidify/glass";
import { Form, LabeledContent, Section } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function Example() {
  return (
    <div data-doc-example className="section-example">
      <IncreaseContrast level="on">
        <Form>
          <Section key="profile" title="Profile" footer="Your team can see these details.">
            <LabeledContent label="Name" value="Ada Lovelace" />
            <LabeledContent label="Role" value="Administrator" />
          </Section>
          <Form.Section key="workspace" title="Workspace">
            <LabeledContent label="Region" value="Europe" />
          </Form.Section>
        </Form>
      </IncreaseContrast>
    </div>
  );
}
