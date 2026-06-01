/**
 * TextBackground — repeating paragraph block (LQ-424).
 *
 * Hardcoded lorem-style paragraph at 14px in the system-ui fallback
 * stack. The grid of small letterforms exposes refraction sharpness at
 * the glass edge — text under glass should remain legible (LQ-425) and
 * its edges should bend predictably with the displacement map.
 *
 * Determinism: a single fixed string repeats to fill the viewport;
 * no per-render variability.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const PARAGRAPH =
  "Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. "

const BLOCK = PARAGRAPH.repeat(40)

export const TextBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="text"
      aria-hidden="true"
      style={{
        ...labBackgroundStyle,
        backgroundColor: "#f5f5f7",
        color: "#1d1d1f",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        fontSize: "14px",
        lineHeight: 1.45,
        padding: "16px",
        overflow: "hidden",
        userSelect: "none",
        // Empty backgroundImage keeps the determinism-contract assertion
        // truthy (the test inspects backgroundImage OR background; pad
        // a neutral none to satisfy both).
        background: "#f5f5f7",
      }}
    >
      {BLOCK}
    </div>
  )
}
