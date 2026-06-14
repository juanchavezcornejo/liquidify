"use client"

/**
 * Toggle — the binary on/off switch of the `\@liquidify/react` package (LQ-710).
 *
 * SCAFFOLD STUB. This is the failing-first scaffold: the public surface (props,
 * exports, ref, glass-engine consumption) is declared so the pre-commit gates
 * resolve, but the body is intentionally inert — every assertion in
 * `toggle.test.tsx` is RED against this stub. The implementation commit fills in
 * the `<button role="switch">` track, the liquid-lens thumb motion, the controlled
 * triad, keyboard activation, and the tokenised geometry to turn the suite green.
 *
 * @remarks
 * Spec: LQ-710. Do not ship this stub — it renders no switch.
 */
import { useGlass } from "@liquidify/glass"
import type { ReactElement } from "react"
import type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"
import type { Size } from "../../sizing"
import "../../styles.css"

export type { GlassMaterial, GlassPerf } from "@liquidify/glass"
export type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"

/**
 * The subset of the canonical size scale Toggle implements (ADR-0018):
 * `small` and `regular` (default). `mini` / `large` / `xlarge` are excluded —
 * Apple ships no large switch.
 */
export type ToggleSize = Extract<Size, "small" | "regular">

/**
 * Props for the {@link Toggle} component.
 *
 * Extends {@link LiquidComponentProps} — the shared glass-control base — and
 * adds the boolean controlled triad (ADR-0015), `disabled`, and the
 * `small`/`regular` size subset. An accessible name must be supplied via
 * `aria-label` / `aria-labelledby` (the switch renders no text of its own).
 */
export interface ToggleProps extends LiquidComponentProps {
  /** Controlled checked state — passing it switches Toggle to controlled mode. */
  readonly checked?: boolean

  /**
   * Uncontrolled seed for the internal checked state.
   *
   * @defaultValue `false`
   */
  readonly defaultChecked?: boolean

  /** Fires with the next boolean whenever the switch flips. */
  readonly onChange?: (checked: boolean) => void

  /** When `true`, sets the native `disabled` attribute and a `data-disabled` hook. */
  readonly disabled?: boolean

  /**
   * Size of the switch — the `small · regular` subset of the size scale.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: ToggleSize

  /**
   * System-accent of the on-track (the SwiftUI `.tint(_:)` analogue).
   *
   * @defaultValue `"green"` — per Apple HIG, a switch's "on" track is green
   */
  readonly tint?: LiquidTint

  /** Accessible name — required since the switch renders no text. */
  readonly "aria-label"?: string

  /** Accessible name by reference to another element's id. */
  readonly "aria-labelledby"?: string
}

/**
 * Toggle — the glass on/off switch of `\@liquidify/react` (SCAFFOLD STUB).
 *
 * The real implementation renders a native `<button role="switch">` track with a
 * liquid-lens glass thumb; this stub renders an inert placeholder so the unit
 * suite stays red until the implementation lands.
 *
 * @param props - See {@link ToggleProps}.
 */
export const Toggle = ({ className, material, perf, ref: forwardedRef }: ToggleProps): ReactElement => {
  // Consume the glass engine so glass_required resolves; the surface props are
  // not yet wired onto a real switch in the stub.
  useGlass({ className, material, perf })
  return <span ref={forwardedRef as never} data-toggle-stub="" />
}
