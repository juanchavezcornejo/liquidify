import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button variant="automatic">Button</Button>
      <Button variant="plain">Button</Button>
      <Button variant="bordered">Button</Button>
      <Button variant="borderedProminent">Button</Button>
      <Button variant="borderless">Button</Button>
      <Button variant="glass">Button</Button>
      <Button variant="glassProminent">Button</Button>
    </main>
  );
}