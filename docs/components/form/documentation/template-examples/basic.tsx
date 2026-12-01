import { Form, LabeledContent, Section, Text, Toggle } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <div className="form-example" data-doc-example>
      <Form>
        <Form.Section
          key="alerts"
          title="Alerts"
          labelProps={{ color: "primary" }}
          footer={<Text variant="footnote" color="primary">Applies to this device.</Text>}
        >
          <LabeledContent label="Mentions">
            <Toggle aria-label="Mentions" defaultChecked />
          </LabeledContent>
          <LabeledContent label="Replies">
            <Toggle aria-label="Replies" />
          </LabeledContent>
        </Form.Section>
        <Section key="account" title="Account" labelProps={{ color: "primary" }}>
          <LabeledContent label="Plan" value="Personal" valueProps={{ color: "primary" }} />
        </Section>
      </Form>
    </div>
  );
}
