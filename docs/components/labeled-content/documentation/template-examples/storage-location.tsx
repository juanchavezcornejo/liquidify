import { Text } from "@liquidify/react/text";
import { LabeledContent } from "@liquidify/react/labeled-content";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function StorageLocation() {
  const host = "archive-europe-west.example.org";

  return (
    <div data-doc-example className="detail-example detail-stack">
      <div lang="en" dir="ltr">
        <LabeledContent label="Backup storage location" value={host} valueProps={{ color: "primary" }} labelProps={{ weight: "semibold" }} />
      </div>
      <div lang="ar" dir="rtl">
        <LabeledContent label="موقع تخزين النسخة الاحتياطية" labelProps={{ weight: "semibold" }}>
          <bdi dir="ltr"><Text variant="inherit" color="inherit">{host}</Text></bdi>
        </LabeledContent>
      </div>
    </div>
  );
}
