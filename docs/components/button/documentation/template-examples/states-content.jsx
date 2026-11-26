import { Button, Icon } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button aria-label="Enabled" variant="borderedProminent">Enabled</Button>
      <Button aria-label="Disabled" variant="borderedProminent" disabled>Disabled</Button>
      <Button aria-label="Icon" variant="borderedProminent" leadingIcon={<Icon name="bookmark" />}>Icon</Button>
    </main>
  );
}