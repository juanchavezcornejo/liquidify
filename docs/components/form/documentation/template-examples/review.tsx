"use client";

import { type FormEvent, useId, useState } from "react";
import { Button, Form, Text, TextField } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  const fieldId = useId();
  const [message, setMessage] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setMessage(`Profile preview for ${fields.get("displayName")}.`);
  }

  return (
    <form className="form-example" data-doc-example onSubmit={review}>
      <Form>
        <Form.Section title="Profile" labelProps={{ color: "primary" }}>
          <div className="form-example-field">
            <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Display name (required)</Text></label>
            <TextField
              id={fieldId}
              name="displayName"
              required
              onChange={() => setMessage("")}
            />
          </div>
        </Form.Section>
      </Form>
      <div className="form-example-actions">
        <Button aria-label="Review profile" type="submit" variant="borderedProminent" tint="indigo">
          Review profile
        </Button>
        <Text as="p" role="status" wrap="breakWord">{message}</Text>
      </div>
    </form>
  );
}
