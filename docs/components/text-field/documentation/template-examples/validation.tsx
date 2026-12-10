import { Text } from "@liquidify/react/text";
import { useRef, useState } from "react";
import { Button } from "@liquidify/react/button";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  const fieldRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  function validateName() {
    const message = name.trim().length < 3 ? "Enter at least three characters." : "";
    setError(message);
    return !message;
  }

  return (
    <form data-doc-example className="docs-text-field-example" noValidate onSubmit={(event) => {
      event.preventDefault();
      if (validateName()) {
        setStatus(`Ready to save ${name.trim()}.`);
      } else {
        setStatus("Check the display name.");
        fieldRef.current?.focus();
      }
    }}>
      <div className="docs-text-field-group">
        <label htmlFor="validated-name"><Text variant="inherit" color="inherit">Display name (required)</Text></label>
        <TextField id="validated-name" ref={fieldRef} name="displayName" required value={name} onChange={(value) => {
          setName(value);
          setStatus("");
        }} onBlur={validateName} aria-invalid={Boolean(error)} aria-describedby="validated-name-help" autoComplete="nickname" />
        <Text as="p" id="validated-name-help" color="secondary" aria-live="polite">
          {error || "Use at least three characters. This example does not save data."}
        </Text>
      </div>
      <div><Button variant="plain" aria-label="Check display name" type="submit">Check display name</Button></div>
      <Text as="p" role="status">{status}</Text>
    </form>
  );
}
