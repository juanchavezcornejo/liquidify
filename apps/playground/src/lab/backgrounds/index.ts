/**
 * Refraction Lab background barrel (LQ-424, LQ-516).
 *
 * Re-exports the CSS-only backgrounds plus the `LabBackgroundKind` discriminator
 * the Storybook toolbar switches on. `none` is now a real background (the plain
 * system backdrop — solid white/black per scheme), matching Apple's "None"
 * reference capture, not a "paint nothing" sentinel.
 */
import type { ComponentType } from "react"
import { CheckerBackground } from "./CheckerBackground"
import { ColorStripesBackground } from "./ColorStripesBackground"
import { DiagonalStripesBackground } from "./DiagonalStripesBackground"
import { GradientBackground } from "./GradientBackground"
import { NoneBackground } from "./NoneBackground"
import { PhotoBackground } from "./PhotoBackground"
import { TextBackground } from "./TextBackground"

export { CheckerBackground } from "./CheckerBackground"
export { ColorStripesBackground } from "./ColorStripesBackground"
export { DiagonalStripesBackground } from "./DiagonalStripesBackground"
export { GradientBackground } from "./GradientBackground"
export { NoneBackground } from "./NoneBackground"
export { PhotoBackground } from "./PhotoBackground"
export { TextBackground } from "./TextBackground"

export const LAB_BACKGROUND_KINDS = ["none", "checker", "stripes", "diagonal", "photo", "gradient", "text"] as const

export type LabBackgroundKind = (typeof LAB_BACKGROUND_KINDS)[number]

/** Alias kept for callers that historically distinguished a `none` sentinel. */
export type LabBackgroundToolbarValue = LabBackgroundKind

export const LAB_BACKGROUND_COMPONENTS: Record<LabBackgroundKind, ComponentType> = {
  none: NoneBackground,
  checker: CheckerBackground,
  stripes: ColorStripesBackground,
  diagonal: DiagonalStripesBackground,
  photo: PhotoBackground,
  gradient: GradientBackground,
  text: TextBackground,
}
