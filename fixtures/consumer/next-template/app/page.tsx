import { Alert } from "@liquidify/react/alert"
import { Button } from "@liquidify/react/button"

// `Page` is itself a React Server Component (no "use client" here) — it
// imports and renders the client-only Button/Alert directly, the exact shape
// an App Router consumer uses. Proves the package's own "use client"
// directive (scripts/postbuild/add-use-client.mjs) is sufficient for RSC
// boundaries without the consumer adding one of their own.
export default function Page() {
  return (
    <main>
      <Button aria-label="Consumer fixture button">Consumer fixture button</Button>
      <Alert
        title="Consumer fixture alert"
        message="Rendered from the packed @liquidify/react tarball."
        defaultOpen
        actions={[{ id: "ok", label: "OK", role: "cancel" }]}
      />
    </main>
  )
}
