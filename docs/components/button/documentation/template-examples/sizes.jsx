import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button aria-label="Small" variant="glassProminent" tint="blue" size="small">Small</Button>
      <Button aria-label="Regular" variant="glassProminent" tint="blue" size="regular">Regular</Button>
      <Button aria-label="Large" variant="glassProminent" tint="blue" size="large">Large</Button>
    </main>
  );
}