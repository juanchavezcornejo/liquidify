import { GroupBox, LabeledContent } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <div className="group-box-example" data-doc-example>
      <GroupBox label="Backup schedule" labelProps={{ color: "primary" }}>
        <div className="group-box-rows">
          <LabeledContent label="Frequency" value="Daily" valueProps={{ color: "primary" }} />
          <LabeledContent label="Time" value="03:00 UTC" valueProps={{ color: "primary" }} />
        </div>
      </GroupBox>
    </div>
  );
}
