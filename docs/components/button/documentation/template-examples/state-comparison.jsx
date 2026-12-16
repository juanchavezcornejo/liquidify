import { Button } from "@liquidify/react/button";
import "@liquidify/react/styles.css";
import "./state-comparison.css";

export default function ButtonStates() {
  return (
    <main>
      {["Default", "Keyboard focus", "Disabled", "Loading"].map((state) => (
        <section key={state}>
          <span>{state}</span>
          <Button
            aria-label="Save changes"
            variant="borderedProminent"
            data-capture-focus={state === "Keyboard focus" ? "" : undefined}
            disabled={state === "Disabled"}
            loading={state === "Loading"}
            loadingLabel="Saving changes"
          >
            Save changes
          </Button>
        </section>
      ))}
    </main>
  );
}
