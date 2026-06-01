/**
 * Refraction Lab background barrel (LQ-424).
 *
 * Re-exports the five CSS-only backgrounds plus the `LabBackgroundKind`
 * discriminator the Storybook toolbar switches on. `none` is not a
 * component — it is the toolbar value that suppresses the decorator.
 */
import type { ComponentType } from "react"
import { CheckerBackground } from "./CheckerBackground"
import { ColorStripesBackground } from "./ColorStripesBackground"
import { GradientBackground } from "./GradientBackground"
import { PhotoBackground } from "./PhotoBackground"
import { TextBackground } from "./TextBackground"

export { CheckerBackground } from "./CheckerBackground"
export { ColorStripesBackground } from "./ColorStripesBackground"
export { GradientBackground } from "./GradientBackground"
export { PhotoBackground } from "./PhotoBackground"
export { TextBackground } from "./TextBackground"

export const LAB_BACKGROUND_KINDS = ["checker", "stripes", "photo", "gradient", "text"] as const

export type LabBackgroundKind = (typeof LAB_BACKGROUND_KINDS)[number]

export type LabBackgroundToolbarValue = LabBackgroundKind | "none"

export const LAB_BACKGROUND_COMPONENTS: Record<LabBackgroundKind, ComponentType> = {
  checker: CheckerBackground,
  stripes: ColorStripesBackground,
  photo: PhotoBackground,
  gradient: GradientBackground,
  text: TextBackground,
}
