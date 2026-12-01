import { GroupBox, LabeledContent, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <div className="group-box-example" data-doc-example>
      <GroupBox label="Storage" labelProps={{ color: "primary" }}>
        <div className="group-box-rows">
          <Text color="primary">Backups use 18 GB of your plan.</Text>
          <GroupBox label="Oldest backup" labelProps={{ color: "primary" }}>
            <LabeledContent label="Created" value="12 May" valueProps={{ color: "primary" }} />
          </GroupBox>
        </div>
      </GroupBox>
    </div>
  );
}
