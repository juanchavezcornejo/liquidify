import { Button, LIQUID_COLORS } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  return (
    <main>
      {LIQUID_COLORS.map((tint) => (
        <Button aria-label="Button" key={tint} variant="borderedProminent" tint={tint}>
          Button
        </Button>
      ))}
    </main>
  );
}