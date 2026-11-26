import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button aria-label="Default" variant="bordered">Default</Button>
      <Button aria-label="Delete" variant="bordered" role="destructive">Delete</Button>
      <Button aria-label="Cancel" variant="bordered" role="cancel">Cancel</Button>
    </main>
  );
}