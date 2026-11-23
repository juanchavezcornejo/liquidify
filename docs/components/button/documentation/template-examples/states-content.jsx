import { Button, Icon } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button variant="borderedProminent">Enabled</Button>
      <Button variant="borderedProminent" disabled>Disabled</Button>
      <Button variant="borderedProminent" leadingIcon={<Icon name="bookmark" />}>Icon</Button>
    </main>
  );
}