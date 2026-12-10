"use client";

import { Text } from "@liquidify/react/text";
import { useId, useState } from "react";
import { IncreaseContrast } from "@liquidify/glass";
import { LabeledContent, Section, TextField, Toggle } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function Example() {
  const [showRecovery, setShowRecovery] = useState(false);
  const id = useId();

  return (
    <div data-doc-example className="section-example">
      <IncreaseContrast level="on">
        <div className="section-example-stack">
          <LabeledContent label="Show recovery email">
            <Toggle aria-label="Show recovery email" checked={showRecovery} onChange={setShowRecovery} />
          </LabeledContent>
          <Section title="Contact details" footer="Use an address you check regularly.">
            {showRecovery && (
              <div key="recovery" className="section-example-field">
                <label htmlFor={id + "-recovery"}><Text variant="inherit" color="inherit">Recovery email</Text></label>
                <TextField id={id + "-recovery"} type="email" defaultValue="recovery@example.com" />
              </div>
            )}
            <div key="email" className="section-example-field">
              <label htmlFor={id + "-email"}><Text variant="inherit" color="inherit">Email</Text></label>
              <TextField id={id + "-email"} type="email" defaultValue="ada@example.com" />
            </div>
            <div key="name" className="section-example-field">
              <label htmlFor={id + "-name"}><Text variant="inherit" color="inherit">Display name</Text></label>
              <TextField id={id + "-name"} defaultValue="Ada" />
            </div>
          </Section>
        </div>
      </IncreaseContrast>
    </div>
  );
}
