import { useState } from "react";
import { Button } from "@liquidify/react/button";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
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
      setStatus(validateName() ? `Ready to save ${name.trim()}.` : "Check the display name.");
    }}>
      <div className="docs-text-field-group">
        <label htmlFor="validated-name">Display name (required)</label>
        <TextField id="validated-name" name="displayName" required value={name} onChange={(value) => {
          setName(value);
          setStatus("");
        }} onBlur={validateName} aria-invalid={Boolean(error)} aria-describedby="validated-name-help" autoComplete="nickname" />
        <p id="validated-name-help" className="docs-text-field-help" aria-live="polite">
          {error || "Use at least three characters. This example does not save data."}
        </p>
      </div>
      <div><Button aria-label="Check display name" type="submit">Check display name</Button></div>
      <p role="status">{status}</p>
    </form>
  );
}
