/**
 * GradientBackground — three-stop diagonal gradient (LQ-424).
 *
 * Wide hue sweep at 135deg (red → violet → cyan). Surfaces refraction
 * smoothness in regions without sharp edges: where the checker shows
 * line-bend artifacts, the gradient shows colour-shift artifacts.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const GRADIENT = "linear-gradient(135deg, #ff3b30 0%, #af52de 50%, #32ade6 100%)"

export const GradientBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="gradient"
      style={{
        ...labBackgroundStyle,
        backgroundImage: GRADIENT,
      }}
    />
  )
}
