"use client"

/**
 * Slider — scaffold stub (LQ-711).
 *
 * Intentionally minimal so the failing-first unit suite is RED: it renders an
 * empty `<div>` with no role, no value attributes, and no interaction. The
 * implementation step replaces this with the real glass slider that reuses the
 * lab track magnifier motion.
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement } from "react"
import type { LiquidComponentProps } from "../../liquid-component-props"
import type { Size } from "../../sizing"

/** The size subset Slider implements (stub — see spec ## Sizes). */
export type SliderSize = Extract<Size, "small" | "regular">

/** Props for the {@link Slider} component (stub — see spec ## Interaction). */
export interface SliderProps extends LiquidComponentProps {
  /** Controlled value (stub). */
  readonly value?: number
  /** Uncontrolled seed (stub). */
  readonly defaultValue?: number
  /** Change handler (stub). */
  readonly onChange?: (next: number) => void
}

/**
 * Slider — scaffold stub.
 *
 * Consumes the glass engine (`useGlass`) so `glass_required` is satisfied, but
 * renders no role / value attributes / interaction, keeping the unit suite RED
 * until the implementation step.
 *
 * @param _props - See {@link SliderProps}.
 */
export const Slider = (_props: SliderProps): ReactElement => {
  const {
    props: { className },
  } = useGlass({ material: "clear", perf: "high" })
  return <div className={className} />
}
