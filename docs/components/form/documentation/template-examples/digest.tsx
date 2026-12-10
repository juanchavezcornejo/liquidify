"use client";

import { useState } from "react";
import { Form, LabeledContent, Toggle } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  const [enabled, setEnabled] = useState(false);

  return (
    <div className="form-example" data-doc-example>
      <Form>
        <Form.Header key="digest-heading" labelProps={{ color: "primary" }}>Email digest</Form.Header>
        <Form.Body key="digest-settings">
          <LabeledContent label="Send digest" align="center">
            <Toggle aria-label="Send digest" checked={enabled} onChange={setEnabled} />
          </LabeledContent>
          {enabled && <LabeledContent label="Frequency" value="Daily" valueProps={{ color: "primary" }} />}
        </Form.Body>
        <Form.Footer key="digest-note" labelProps={{ color: "primary", variant: "footnote" }}>Uses the account email.</Form.Footer>
      </Form>
    </div>
  );
}
