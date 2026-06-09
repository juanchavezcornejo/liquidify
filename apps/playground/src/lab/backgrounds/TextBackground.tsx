/**
 * TextBackground — flowing lorem-ipsum paragraph (LQ-424, retuned LQ-516).
 *
 * Matched to the updated `__screenshots__/{light,dark}_text`: a long lorem-ipsum
 * paragraph filling the screen in San Francisco (the system-ui stack resolves to
 * SF on Apple platforms) at ~19px, regular weight, left-aligned with natural
 * paragraph flow. Exposes refraction sharpness at the glass edge — text under
 * glass stays legible (LQ-425) and its edges bend with the displacement map.
 * Scheme-aware (dark = light text on near-black) so the dark capture matches too.
 *
 * Determinism: a single fixed string repeats to fill the viewport; no per-render
 * variability.
 */
import type { CSSProperties, ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const PARAGRAPH =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. "
const BLOCK = PARAGRAPH.repeat(12)

export const TextBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="text"
      aria-hidden="true"
      style={
        {
          ...labBackgroundStyle,
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          // Measured from __screenshots__/light_text @390-frame: line pitch ≈ 29.5px
          // AND lowercase x-height band ≈ 12.7px ⇒ font ≈ 24px with tight leading
          // (24 × 1.23 ≈ 29.5px pitch). The earlier 22px/1.35 matched the pitch but
          // read smaller because the leading was too loose. Left text margin ≈ 18.6px;
          // the wall fills top→bottom edge (no vertical padding) like Apple's.
          fontSize: "24px",
          fontWeight: 400,
          lineHeight: 1.23,
          padding: "0 18px",
          overflow: "hidden",
          userSelect: "none",
          // Scheme-aware: dark text on a light wall in light mode, light text on a
          // near-black wall in dark mode — matching both __screenshots__/ text refs.
          // Carried in CSS custom props (`light-dark()` via var() indirection —
          // jsdom drops `light-dark()` written straight into a property; the frame
          // sets `color-scheme`, so the var resolves per scheme in the browser).
          "--txt-bg": "light-dark(#f5f5f7, #0a0a0a)",
          "--txt-fg": "light-dark(#1d1d1f, #e8e8ed)",
          color: "var(--txt-fg)",
          background: "var(--txt-bg)",
        } as CSSProperties
      }
    >
      {BLOCK}
    </div>
  )
}
