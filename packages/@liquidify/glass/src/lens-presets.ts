import type { SpringParams } from "@liquidify/motion"

/**
 * The bloom + glide springs shared by the Toggle / Slider / Segmented thumb —
 * the single tuned source of truth for the magnifier feel (D2).
 *
 * These were copy-pasted per component, which is exactly how the engine-default
 * position spring (`{ stiffness: 260 }`) leaked into a control that intended the
 * tuned `{ stiffness: 420 }` glide. Referencing one preset keeps the three
 * controls temporally consistent: change the feel here, all three move together.
 */
const THUMB_SPRINGS: {
  readonly progressParams: SpringParams
  readonly positionParams: SpringParams
} = {
  /** rest → lens bloom on grab (the opaque coat fading into glass). */
  progressParams: { stiffness: 500, damping: 30, mass: 1 },
  /**
   * Glide to the target — the tuned thumb travel (≈ 280–340 ms, slight
   * overshoot, no bounce). Deliberately the tuned `420`, NOT the engine default
   * `260`, so a control reads as the same magnifier whether it relies on the
   * preset or sets its own.
   */
  positionParams: { stiffness: 420, damping: 26, mass: 1 },
}

/**
 * Named lens-motion presets. Spread into a {@link useLiquidLens} options object:
 * `useLiquidLens(ref, { shape: "pill", ...LENS_PRESETS.thumb })`.
 */
export const LENS_PRESETS = {
  /** Toggle & Slider — the canonical thumb bloom + glide. */
  thumb: THUMB_SPRINGS,
  /**
   * Segmented — the thumb bloom spring plus a SUBTLE velocity-coupled
   * CONTRACTION, and a slightly SLOWER glide. The pill is a full-segment-wide
   * capsule (not a small disc like the Toggle/Slider thumb), so the thumb's
   * one-axis WIDEN blew it into an oval that overflowed its neighbours mid-glide.
   * `positionParams` softens the travel (stiffness 340, ~11% slower than the
   * thumb's 420) so the pill glides rather than darts; `stretchMax` 1.4 /
   * `stretchRef` 900 make `--lq-lens-stretch` a 1→1.4 velocity SIGNAL that engages
   * mid-glide. The CSS reads that signal but shrinks BOTH axes below 1
   * (scaleX & scaleY) — the pill pulls in / contracts while it glides and snaps
   * back to 1×1 on landing, never widening past its segment. The bloom
   * (`travelBoostRef`) is unchanged.
   */
  segmented: {
    ...THUMB_SPRINGS,
    positionParams: { stiffness: 340, damping: 26, mass: 1 },
    stretchMax: 1.4,
    stretchRef: 900,
    travelBoostRef: 520,
  },
} as const

/** A key of {@link LENS_PRESETS}. */
export type LensPreset = keyof typeof LENS_PRESETS
