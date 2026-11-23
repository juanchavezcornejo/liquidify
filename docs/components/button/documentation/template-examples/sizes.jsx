import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button variant="glassProminent" tint="blue" size="small">Small</Button>
      <Button variant="glassProminent" tint="blue" size="regular">Regular</Button>
      <Button variant="glassProminent" tint="blue" size="large">Large</Button>
    </main>
  );
}