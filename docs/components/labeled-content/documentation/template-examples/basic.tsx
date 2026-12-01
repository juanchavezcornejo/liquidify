import { LabeledContent } from "@liquidify/react/labeled-content";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function SoftwareVersion() {
  return (
    <div data-doc-example className="detail-example">
      <LabeledContent label="Version" value="2.4.0" valueProps={{ color: "primary" }} labelProps={{ weight: "semibold" }} />
    </div>
  );
}
