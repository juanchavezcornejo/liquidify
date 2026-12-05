import { Text } from "@liquidify/react/text";
import { LabeledContent } from "@liquidify/react/labeled-content";
import "@liquidify/react/styles.css";
import "./examples.css";

const lastBackup = "2026-04-18T23:30:00Z";
const displayDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
}).format(new Date(lastBackup));

export default function BackupDetails() {
  return (
    <div data-doc-example className="detail-example detail-stack">
      <LabeledContent label="Last backup" labelProps={{ weight: "semibold" }}>
        <time dateTime={lastBackup}><Text variant="inherit" color="inherit">{displayDate}</Text></time>
      </LabeledContent>
      <LabeledContent label="Copies retained" valueProps={{ color: "primary", weight: "semibold" }}>
        {3}
      </LabeledContent>
    </div>
  );
}
