/**
 * ColorStripesBackground — repeating 24px vertical CMY+RGB bars (LQ-424).
 *
 * Saturated primary/secondary bars surface chromatic edge artifacts:
 * once the engine activates per-channel displacement (LQ-426), the
 * cyan/magenta fringe at the glass border becomes visible as a
 * 1–2px halo along each stripe boundary. Pre-LQ-426 baselines should
 * show clean bars under glass tint.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const STRIPE_WIDTH = 24
const STOPS = ["#00ffff", "#ff00ff", "#ffff00", "#ff0000", "#00ff00", "#0000ff"] as const

const stripes = STOPS.map((color, i) => {
  const start = i * STRIPE_WIDTH
  const end = (i + 1) * STRIPE_WIDTH
  return `${color} ${start}px ${end}px`
}).join(", ")

const GRADIENT = `repeating-linear-gradient(90deg, ${stripes})`

export const ColorStripesBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="stripes"
      style={{
        ...labBackgroundStyle,
        backgroundColor: "#000000",
        backgroundImage: GRADIENT,
      }}
    />
  )
}
