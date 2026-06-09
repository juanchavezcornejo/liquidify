/**
 * GradientBackground — three-stop diagonal gradient (LQ-424, retuned LQ-516).
 *
 * Scheme-aware cool sweep matched to `__screenshots__/{light,dark}_gradient` and the
 * SwiftUI source the design uses:
 *   LinearGradient(colors: [HSB(.75,.7,.6), HSB(.61,.8,.55), HSB(.50,.7,.65)],
 *                  startPoint(.2,0) → endPoint(.8,1))   // ≈ #632d99→#1c428c→#31a5a5
 * The capture lightens the top toward white in light mode (pale lavender) and
 * deepens it toward black in dark mode (deep purple), both converging to the same
 * teal at the bottom (measured: light top #d9ccf1, dark top #3e3056, bottom
 * #2b91a1). The 0.2,0→0.8,1 vector maps to a ≈150deg CSS angle (down, leaning
 * right). Surfaces refraction smoothness in edge-free regions: where the checker
 * shows line-bend, the gradient shows colour-shift.
 *
 * Scheme-aware stops live in CSS custom props (`light-dark()` via `var()`
 * indirection — jsdom drops `light-dark()` written straight into a gradient
 * string; the frame sets `color-scheme`).
 */
import type { CSSProperties, ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const GRADIENT = "linear-gradient(150deg, var(--grad-1) 0%, var(--grad-2) 50%, var(--grad-3) 100%)"

export const GradientBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="gradient"
      style={
        {
          ...labBackgroundStyle,
          "--grad-1": "light-dark(#d9ccf1, #3e3056)",
          "--grad-2": "light-dark(#6f93e0, #1c428c)",
          "--grad-3": "light-dark(#3aa6b0, #2b91a1)",
          backgroundColor: "var(--grad-1)",
          backgroundImage: GRADIENT,
        } as CSSProperties
      }
    />
  )
}
