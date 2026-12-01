"use client";

import { useId } from "react";
import { Label } from "@liquidify/react/label";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function CollectionName() {
  const fieldId = useId();

  return (
    <div data-doc-example className="collection-example collection-stack">
      <label htmlFor={fieldId}>
        <Label title="Collection name" variant="titleOnly" labelProps={{ weight: "semibold" }} />
      </label>
      <TextField id={fieldId} name="collectionName" defaultValue="Weekend reading" />
    </div>
  );
}
