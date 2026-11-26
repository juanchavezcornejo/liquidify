import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button aria-label="Button" variant="automatic">Button</Button>
      <Button aria-label="Button" variant="plain">Button</Button>
      <Button aria-label="Button" variant="bordered">Button</Button>
      <Button aria-label="Button" variant="borderedProminent">Button</Button>
      <Button aria-label="Button" variant="borderless">Button</Button>
      <Button aria-label="Button" variant="glass">Button</Button>
      <Button aria-label="Button" variant="glassProminent">Button</Button>
    </main>
  );
}