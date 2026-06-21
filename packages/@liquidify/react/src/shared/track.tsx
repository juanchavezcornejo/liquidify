"use client"

/**
 * Track — the shared pill container of the `@liquidify/react` package.
 *
 * The base primitive that {@link StatusBar} (the filled-Track presentation),
 * {@link Toggle}, and {@link SegmentedControl} all compose: a single
 * `aria-hidden` pill `<span>` wrapping the glass {@link Thumb} knob and,
 * for StatusBar, the neutral rail and accent fill spans.
 *
 * Extracting this guarantees all three controls share one DOM wrapper path
 * and can never drift. Geometry is host-owned: each control passes its own
 * `className` (`lq-toggle-indicator-track`, `lq-segmented-control-indicator-track`,
 * `lq-slider-track`) so its size tokens resolve, while the base `lq-track`
 * class scopes the shared rail custom-property definitions.
 *
 * @remarks
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — it is an internal primitive,
 * not a catalogued component. Styling is tokens-only (ADR-0003); the base
 * `lq-track` class is defined in `styles.css` and loaded by each consuming
 * control (Track itself imports no CSS).
 *
 * @example
 * ```tsx
 * // Toggle — bare Track, no fill:
 * <Track className="lq-toggle-indicator-track">
 *   <Thumb ref={thumbRef} className="lq-toggle-thumb" coatClassName="lq-toggle-coat" />
 * </Track>
 *
 * // StatusBar — fills Track with rail + fill children (composed internally):
 * <Track ref={trackRef} className="lq-slider-track">
 *   <span aria-hidden="true" className="lq-track-rail lq-slider-rail" />
 *   <span aria-hidden="true" className="lq-track-fill lq-slider-fill" />
 *   <Thumb ref={thumbRef} className="lq-slider-thumb" coatClassName="lq-slider-coat" />
 * </Track>
 * ```
 */
import { type ReactElement, type ReactNode, type Ref, useRef } from "react"

/**
 * Props for the {@link Track} primitive.
 *
 * The host control supplies its own geometry class and optionally a ref to
 * the span. The component adds the shared `lq-track` base class.
 */
export interface TrackProps {
  /**
   * Host geometry class appended to the base `lq-track` — e.g.
   * `"lq-toggle-indicator-track"` / `"lq-segmented-control-indicator-track"` /
   * `"lq-slider-track"` — selecting the control's layout tokens.
   */
  readonly className?: string

  /**
   * Content rendered inside the pill container — the {@link Thumb} for
   * Toggle/SegmentedControl, or rail + fill + Thumb for StatusBar.
   */
  readonly children?: ReactNode

  /**
   * Forwarded to the track span — the node hosts bind their lens controller
   * to (Slider via StatusBar) or use as a measurement basis.
   */
  readonly ref?: Ref<HTMLSpanElement>
}

/**
 * Track — the shared pill container rendered by {@link StatusBar},
 * {@link Toggle}, and {@link SegmentedControl}.
 *
 * @param props - See {@link TrackProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Always `aria-hidden="true"` — wraps decorative/glass elements only;
 *   the host root owns the `role` and accessible name.
 * - No CSS imports, no engine calls — pure DOM primitive.
 */
export const Track = ({ className, children, ref: forwardedRef }: TrackProps): ReactElement => {
  const spanRef = useRef<HTMLSpanElement>(null)

  const setRef = (node: HTMLSpanElement | null): void => {
    spanRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLSpanElement | null }).current = node
    }
  }

  return (
    <span ref={setRef} aria-hidden="true" className={["lq-track", className].filter(Boolean).join(" ")}>
      {children}
    </span>
  )
}
