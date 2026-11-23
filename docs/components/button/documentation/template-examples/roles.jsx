import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      <Button variant="bordered">Default</Button>
      <Button variant="bordered" role="destructive">Delete</Button>
      <Button variant="bordered" role="cancel">Cancel</Button>
    </main>
  );
}