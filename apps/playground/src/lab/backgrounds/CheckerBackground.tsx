/**
 * CheckerBackground — 16px gray checker tile, CSS-only (LQ-424).
 *
 * Two-tone repeating gradient. No SVG, no images, no random ids. Every
 * pixel resolves from a deterministic linear-gradient cross, so the
 * tile renders byte-identically across Chrome / WebKit / Firefox on
 * every host OS. This is the default Lab background — the contract
 * surface every engine ticket (LQ-425, LQ-426, …) measures itself
 * against.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const TILE = "16px 16px"

// 2-tile checker via paired 45deg gradients on offset origins. The
// gradient stops are 50% / 50% so the seam between tiles is hard, not
// anti-aliased, which keeps Playwright's pixel diffs deterministic.
const CHECKER_GRADIENT = [
  "linear-gradient(45deg, #cccccc 25%, transparent 25%)",
  "linear-gradient(-45deg, #cccccc 25%, transparent 25%)",
  "linear-gradient(45deg, transparent 75%, #cccccc 75%)",
  "linear-gradient(-45deg, transparent 75%, #cccccc 75%)",
].join(", ")

const CHECKER_POSITION = "0 0, 0 8px, 8px -8px, -8px 0"

export const CheckerBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="checker"
      style={{
        ...labBackgroundStyle,
        backgroundColor: "#ffffff",
        backgroundImage: CHECKER_GRADIENT,
        backgroundSize: `${TILE}, ${TILE}, ${TILE}, ${TILE}`,
        backgroundPosition: CHECKER_POSITION,
      }}
    />
  )
}
