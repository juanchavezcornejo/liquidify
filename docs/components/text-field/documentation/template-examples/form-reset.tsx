import { Text } from "@liquidify/react/text";
import { useState } from "react";
import { Button } from "@liquidify/react/button";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  const [name, setName] = useState("Alex");
  return (
    <form data-doc-example className="docs-text-field-example" onReset={() => setName("Alex")}>
      <div className="docs-text-field-group">
        <label htmlFor="reset-name"><Text variant="inherit" color="inherit">Display name</Text></label>
        <TextField id="reset-name" name="displayName" value={name} onChange={setName} />
      </div>
      <div className="docs-text-field-group">
        <label htmlFor="reset-description"><Text variant="inherit" color="inherit">Short description</Text></label>
        <TextField id="reset-description" name="description" multiline minLines={2} maxLines={4} defaultValue="A short introduction." />
      </div>
      <div><Button variant="plain" aria-label="Reset form" type="reset">Reset form</Button></div>
    </form>
  );
}
