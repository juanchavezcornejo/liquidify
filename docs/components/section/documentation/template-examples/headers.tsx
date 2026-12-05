import { IncreaseContrast } from "@liquidify/glass";
import { Heading, LabeledContent, Section, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function Example() {
  return (
    <div data-doc-example className="section-example">
      <IncreaseContrast level="on">
        <div className="section-example-stack">
          <Section
            header="Storage"
            labelProps={{ variant: "footnote", weight: "bold", color: "primary" }}
            footer="Changes apply to this device."
          >
            <LabeledContent label="Available space" value="24 GB" />
          </Section>
          <Section
            header={<Heading as="h2" variant="section">Sync options</Heading>}
            footer={<Text variant="footnote">Last checked <Text as="strong" variant="inherit" color="inherit" weight="bold">just now</Text>.</Text>}
          >
            <LabeledContent label="Sync status" value="Up to date" />
          </Section>
        </div>
      </IncreaseContrast>
    </div>
  );
}
