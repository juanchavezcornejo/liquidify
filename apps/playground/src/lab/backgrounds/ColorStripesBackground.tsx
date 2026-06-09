/**
 * ColorStripesBackground — vertical spectral rainbow bars (LQ-424, retuned
 * LQ-515).
 *
 * Pixel-matched to the real iOS capture `__screenshots__/light_stripes` (and
 * `dark_stripes`, which carries identical bars): SIX bands, each ~65px wide in
 * the 390px frame (measured: 6×65 across the pure-bg band), at the EXACT hues
 * Apple uses — sampled straight from the capture's band centres: deep red,
 * orange, chartreuse-yellow, cyan, blue, magenta-purple, all at ~0xbf value
 * (saturated but slightly deep, not neon). The prior pastel stops read washed-out
 * next to the ref; these match it 1:1.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const STRIPE_WIDTH = 65
// Sampled from __screenshots__/light_stripes band centres (LQ-515).
const STOPS = ["#bf2626", "#bf7026", "#bcbf26", "#2691bf", "#2926bf", "#8e26bf"] as const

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
