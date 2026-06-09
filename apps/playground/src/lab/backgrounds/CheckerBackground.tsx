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
import type { CSSProperties, ReactElement } from "react"
import { labBackgroundStyle } from "./style"

// LQ-515: tile sized so the VISIBLE square (= tile/2) is ~35px @390px-frame,
// measured directly from `__screenshots__/light_checker` (squares span ~35px across
// the 1320px capture scaled to the 390px frame). The prior 28px tile gave 14px
// squares — too many, too small vs Apple's larger checks ("greater in engine").
// 70px tile → 35px squares = a 1:1 size match. Square colour (#d2d2d2 light) also
// measured from the ref. Scheme-aware square + ground carried in CSS custom props
// (`light-dark()` via var() indirection — jsdom drops `light-dark` written
// straight into a gradient string; the frame sets `color-scheme`).
const TILE = "70px 70px"

// 2-tile checker via paired 45deg gradients on offset origins. Stops at 25/75%
// give a hard, anti-alias-free seam so Playwright pixel diffs stay deterministic.
const CHECKER_GRADIENT = [
  "linear-gradient(45deg, var(--chk-sq) 25%, transparent 25%)",
  "linear-gradient(-45deg, var(--chk-sq) 25%, transparent 25%)",
  "linear-gradient(45deg, transparent 75%, var(--chk-sq) 75%)",
  "linear-gradient(-45deg, transparent 75%, var(--chk-sq) 75%)",
].join(", ")

const CHECKER_POSITION = "0 0, 0 35px, 35px -35px, -35px 0"

export const CheckerBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="checker"
      style={
        {
          ...labBackgroundStyle,
          // LQ-516: sampled from the updated `__screenshots__/{light,dark}_checker` —
          // grey squares kept across both schemes, the field flips white↔black.
          // light: grey #cecece on white #f9f9f9; dark: grey #292929 on black #060606.
          "--chk-sq": "light-dark(#cecece, #292929)",
          "--chk-bg": "light-dark(#f9f9f9, #060606)",
          backgroundColor: "var(--chk-bg)",
          backgroundImage: CHECKER_GRADIENT,
          backgroundSize: `${TILE}, ${TILE}, ${TILE}, ${TILE}`,
          backgroundPosition: CHECKER_POSITION,
        } as CSSProperties
      }
    />
  )
}
