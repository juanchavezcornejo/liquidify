import { Theme } from "@liquidify/glass"
import { Button } from "@liquidify/react"

/**
 * Minimal Liquidify surface. `<Theme type="system">` follows the OS scheme;
 * the Button's text colour + font flip automatically (LQ-530/533).
 */
export function App() {
  return (
    <Theme type="system">
      <main
        style={{
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          gap: "var(--lq-space-16)",
        }}
      >
        <h1>Liquidify starter</h1>
        <Button aria-label="Liquid Glass">Liquid Glass</Button>
      </main>
    </Theme>
  )
}
