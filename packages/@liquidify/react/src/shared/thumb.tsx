"use client"

/**
 * Thumb — the shared glass knob of the `@liquidify/react` package.
 *
 * The single magnifier thumb {@link Toggle}, {@link Slider}, and
 * {@link SegmentedControl} render: one `GlassPrimitive material="clear" perf="high" shape="pill"`
 * (the only glass element in each control)
 * wrapping an `aria-hidden` opaque "coat" pill whose opacity is
 * `calc(1 - var(--lq-lens-progress))`, so the knob reads solid at rest and
 * floods into the translucent glass magnifier mid-press. All three controls
 * drive it from the engine {@link useLiquidLens} controller via the inherited
 * `--lq-lens-*` custom properties — the geometry is pure CSS, no JS layout.
 *
 * Extracting it guarantees the three controls' knobs share one DOM + one
 * render path and can never drift. Geometry and coat colour stay
 * **host-owned**: each control passes its own `className` / `coatClassName`
 * (`lq-toggle-thumb` / `lq-slider-thumb` / `lq-segmented-control-indicator`,
 * etc.) so its size tokens and scheme overrides resolve, while the base
 * `lq-thumb` / `lq-thumb-coat` classes mark the shared element.
 *
 * @remarks
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — it is a shared internal
 * primitive, not a catalogued component. Styling is tokens-only (ADR-0003);
 * the lens custom properties are written by the engine and consumed by CSS.
 *
 * @example
 * ```tsx
 * <Thumb ref={thumbRef} className="lq-slider-thumb" coatClassName="lq-slider-coat" />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import type { ReactElement, Ref } from "react"
import "../styles.css"

/**
 * Props for the {@link Thumb} primitive.
 *
 * The host control supplies its own geometry + coat classes; the component
 * adds the shared `lq-thumb` / `lq-thumb-coat` base classes and the fixed
 * engine glass detail (`material="clear" perf="high" shape="pill"`), which
 * is never a knob.
 */
export interface ThumbProps {
  /**
   * Host geometry class appended to the base `lq-thumb` — e.g.
   * `"lq-toggle-thumb"` / `"lq-slider-thumb"` / `"lq-segmented-control-indicator"` —
   * selecting the control's pill / magnifier size tokens.
   */
  readonly className?: string

  /**
   * Host coat class appended to the base `lq-thumb-coat` — e.g.
   * `"lq-toggle-coat"` / `"lq-slider-coat"` — carrying scheme / disabled coat
   * overrides.
   */
  readonly coatClassName?: string

  /**
   * Forwarded to the glass thumb element — the node the host binds the lens
   * controller to (Toggle) or keeps for parity (Slider / SegmentedControl,
   * whose lens binds to the track).
   */
  readonly ref?: Ref<HTMLDivElement>
}

/**
 * Thumb — the shared glass knob rendered by {@link Toggle}, {@link Slider},
 * and {@link SegmentedControl}.
 *
 * @param props - See {@link ThumbProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - The glass material is the fixed engine detail `clear`; `perf="high"` opts
 *   the edge-lensing filter in. Neither is a consumer knob.
 */
export const Thumb = ({ className, coatClassName, ref }: ThumbProps): ReactElement => (
  <GlassPrimitive
    ref={ref}
    as="span"
    material="clear"
    perf="high"
    shape="pill"
    className={["lq-thumb", className].filter(Boolean).join(" ")}
  >
    <span aria-hidden="true" className={["lq-thumb-coat", coatClassName].filter(Boolean).join(" ")} />
  </GlassPrimitive>
)
