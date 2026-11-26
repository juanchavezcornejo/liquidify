import { Button, Icon } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button aria-label="Confirm" variant="bordered" leadingIcon={<Icon name="checkmark" />}>Confirm</Button>
      <Button aria-label="Sort" variant="bordered" trailingIcon={<Icon name="chevron-up-down" />}>Sort</Button>
      <Button variant="bordered" leadingIcon={<Icon name="list-bullet" />} aria-label="List" />
    </main>
  );
}