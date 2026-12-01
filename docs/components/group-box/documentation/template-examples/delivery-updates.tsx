import { GroupBox, Heading, Toggle } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <div className="group-box-example" data-doc-example>
      <GroupBox label={<Heading as="h2" variant="subsection">Delivery updates</Heading>}>
        <div className="group-box-options">
          <Toggle variant="checkbox" aria-label="By email" defaultChecked>
            By email
          </Toggle>
          <Toggle variant="checkbox" aria-label="By text message">
            By text message
          </Toggle>
        </div>
      </GroupBox>
    </div>
  );
}
