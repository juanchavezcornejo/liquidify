import { Text } from "@liquidify/react/text";
import { useState } from "react";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  const [name, setName] = useState("Alex");

  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="controlled-name"><Text variant="inherit" color="inherit">Display name</Text></label>
        <TextField id="controlled-name" value={name} onChange={setName} />
      </div>
      <Text as="p">Profile preview: {name || "No name entered"}</Text>
    </div>
  );
}
