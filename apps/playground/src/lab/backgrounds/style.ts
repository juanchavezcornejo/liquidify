/**
 * Shared inline style for every Lab background root (LQ-424).
 *
 * Backgrounds paint the host they are rendered into via absolute
 * inset:0 + z-index:-1 — the story decorator places them behind the
 * subject content. Keeping the style as a frozen literal guarantees
 * byte-identical inline output across React reconciliations.
 */
import type { CSSProperties } from "react"

export const labBackgroundStyle: CSSProperties = Object.freeze({
  position: "absolute",
  inset: 0,
  zIndex: -1,
  pointerEvents: "none",
})
