"use client";

import { Text } from "@liquidify/react/text";
import { useId, useState } from "react";
import { LabeledContent } from "@liquidify/react/labeled-content";
import { Toggle } from "@liquidify/react/toggle";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function BackupPreference() {
  const labelId = useId();
  const [enabled, setEnabled] = useState(false);

  return (
    <div data-doc-example className="detail-example">
      <LabeledContent align="center" label={<Text variant="inherit" color="inherit" id={labelId}>Automatic backups</Text>}>
        <Toggle
          variant="switch"
          size="regular"
          aria-labelledby={labelId}
          checked={enabled}
          onChange={setEnabled}
        />
      </LabeledContent>
    </div>
  );
}
