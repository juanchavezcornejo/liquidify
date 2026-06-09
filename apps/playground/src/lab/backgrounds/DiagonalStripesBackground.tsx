/**
 * DiagonalStripesBackground — repeating 45° two-tone bars, CSS-only.
 *
 * The strongest refraction-bow tell in the lab: a straight diagonal line
 * crossing the pane bows visibly where the lens warps it at the rim, a
 * deflection that axis-aligned (horizontal/vertical) stripes can hide because
 * the eye reads them as still-parallel. High-contrast black/white edges make
 * the chromatic split (dim 8) legible too. No SVG, no images, no random ids —
 * a single `repeating-linear-gradient` resolves byte-identically across
 * Chrome / WebKit on every host.
 */
import type { CSSProperties, ReactElement } from "react"
import { labBackgroundStyle } from "./style"

// LQ-516: stripe widened 22→35px to match the ~50px horizontal run measured in
// the updated `__screenshots__/dark_diagonal` (a 45° stripe of width W has a
// horizontal intercept W·√2, so ~50px ⇒ W≈35px). Two colours only — a GREY bar
// with the gap flipping white↔black per scheme (light: grey #cecece on white
// #f7f7f7; dark: grey #2a2a2a on black #060606). Scheme-aware via light-dark()
// in CSS custom props (the frame sets `color-scheme`); the `var()` indirection
// keeps the inline `background-image` jsdom-parseable (jsdom drops `light-dark()`
// written straight into the gradient string). Hard 50% stop = crisp seam so
// Playwright pixel diffs stay deterministic and the rim bow is unambiguous.
const STRIPE_WIDTH = 35
const GRADIENT = `repeating-linear-gradient(45deg, var(--diag-bar) 0px, var(--diag-bar) ${STRIPE_WIDTH}px, var(--diag-gap) ${STRIPE_WIDTH}px, var(--diag-gap) ${STRIPE_WIDTH * 2}px)`

export const DiagonalStripesBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="diagonal"
      style={
        {
          ...labBackgroundStyle,
          "--diag-bar": "light-dark(#cecece, #2a2a2a)",
          "--diag-gap": "light-dark(#f7f7f7, #060606)",
          backgroundColor: "var(--diag-gap)",
          backgroundImage: GRADIENT,
        } as CSSProperties
      }
    />
  )
}
