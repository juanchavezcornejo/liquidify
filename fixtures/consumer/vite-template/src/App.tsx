import { Alert } from "@liquidify/react/alert"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"

// consumer_fixture_matrix (§12/§14): the minimum real surface a consumer
// exercises — one control (Button) + one overlay (Alert), both via their
// per-component subpath entries, plus the aggregate stylesheet. Alert is
// mounted `defaultOpen` so the packed CSS/markup is present without needing
// pointer interaction in a headless render.
export function App() {
  return (
    <main>
      <Button aria-label="Consumer fixture button" onClick={() => {}}>Consumer fixture button</Button>
      <Alert
        title="Consumer fixture alert"
        message="Rendered from the packed @liquidify/react tarball."
        defaultOpen
        actions={[{ id: "ok", label: "OK", role: "cancel" }]}
      />
    </main>
  )
}
