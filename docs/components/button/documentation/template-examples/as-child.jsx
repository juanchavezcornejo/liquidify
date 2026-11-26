import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button aria-label="Open settings" asChild disabled variant="glass">
        <a href="#settings">Open settings</a>
      </Button>
    </main>
  );
}