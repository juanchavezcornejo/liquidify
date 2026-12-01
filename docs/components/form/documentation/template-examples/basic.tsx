import { Button, Form, TextField } from "@liquidify/react";
import "@liquidify/react/styles.css";

export default function App() {
  return (
    <main>
      <Form>
        <Form.Section title="Profile">
          <TextField aria-label="Name" name="name" placeholder="Name" />
          <Button aria-label="Save">Save</Button>
        </Form.Section>
      </Form>
    </main>
  );
}
