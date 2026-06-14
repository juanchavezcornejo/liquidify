"use client"

/**
 * Segmented — scaffold stub (LQ-712).
 *
 * Intentionally renders an empty `<div>` so the failing-first unit suite is RED
 * against this stub; the implementation commit fills in the real glass control.
 */
import { useGlass } from "@liquidify/glass"
import type { AriaAttributes, ReactElement, ReactNode } from "react"
import type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"
import type { Size } from "../../sizing"

export type { GlassMaterial, GlassPerf } from "@liquidify/glass"
export type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"

/** The two segmented sizes (ADR-0018). */
export type SegmentedSize = Extract<Size, "small" | "regular">

/** One segment in the value-select model. */
export interface SegmentedItem {
  readonly value: string
  readonly label: ReactNode
  readonly disabled?: boolean
}

/** Props for the {@link Segmented} component. */
export interface SegmentedProps extends LiquidComponentProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  readonly items: readonly SegmentedItem[]
  readonly value?: string
  readonly defaultValue?: string
  readonly onChange?: (next: string) => void
  readonly disabled?: boolean
  readonly size?: SegmentedSize
  readonly tint?: LiquidTint
}

/** Scaffold stub — replaced by the implementation commit. */
export const Segmented = ({ className, perf = "high" }: SegmentedProps): ReactElement => {
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "clear", perf })
  return <div {...glassAttrs} className={glassClassName} />
}
