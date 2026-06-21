"use client"

/**
 * Track — the shared pill rail of the `\@liquidify/react` package.
 *
 * The single horizontal bar both {@link Slider} and {@link ProgressIndicator}
 * render: a pill-radius groove (`lq-track-rail`, the neutral maximum track) with
 * a tinted active fill (`lq-track-fill`) anchored at its inline-start, optionally
 * wrapping a {@link Thumb} (Slider) or nothing (ProgressIndicator, the bar has no
 * knob). Extracting it guarantees the two controls' bars share one DOM + one
 * render path and can never drift — the same motivation as the shared {@link Thumb}.
 *
 * Geometry and colour stay **host-owned**: each control passes its own
 * `className` / `railClassName` / `fillClassName` (`lq-slider-track` /
 * `lq-progress-track`, etc.) so its width, height, and tint tokens resolve, while
 * the base `lq-track` / `lq-track-rail` / `lq-track-fill` classes mark the shared
 * elements (and carry the one truly-shared rule: the pill border-radius). Slider
 * binds its liquid-lens controller to the wrapper via the forwarded `ref` (the
 * measurement basis); ProgressIndicator needs no ref.
 *
 * @remarks
 * Lives at the package `src/` root (alongside `thumb.tsx` / `slot.tsx`), NOT under
 * `components/<name>/`, so the five-file `component_files` convention does not
 * apply — it is a shared internal primitive, not a catalogued component. Styling
 * is tokens-only (ADR-0003); the fill width is driven by the host (the engine's
 * `--lq-lens-x` for Slider, the JS-set `--lq-progress-fill-w` for ProgressIndicator).
 *
 * @example
 * ```tsx
 * // Slider — a thumb rides the track:
 * <Track ref={trackRef} className="lq-slider-track" railClassName="lq-slider-rail" fillClassName="lq-slider-fill">
 *   <Thumb ref={thumbRef} className="lq-slider-thumb" coatClassName="lq-slider-coat" />
 * </Track>
 *
 * // ProgressIndicator — a bare bar, no thumb:
 * <Track className="lq-progress-track" railClassName="lq-progress-rail" fillClassName="lq-progress-fill" />
 * ```
 */
import type { ReactElement, ReactNode, Ref } from "react"
import "./styles.css"

/**
 * Props for the {@link Track} primitive.
 *
 * The host control supplies its own geometry + colour classes; the component adds
 * the shared `lq-track` / `lq-track-rail` / `lq-track-fill` base classes and the
 * fixed `aria-hidden` decorative role (the bar is never the accessible name — the
 * host root carries the `role` + label).
 */
export interface TrackProps {
  /**
   * Host geometry class appended to the base `lq-track` — e.g.
   * `"lq-slider-track"` / `"lq-progress-track"` — selecting the control's width /
   * height tokens. For Slider it is also the `container-type: inline-size`
   * measurement basis the lens binds to.
   */
  readonly className?: string

  /**
   * Host groove class appended to the base `lq-track-rail` — e.g.
   * `"lq-slider-rail"` / `"lq-progress-rail"` — carrying the neutral track fill.
   */
  readonly railClassName?: string

  /**
   * Host fill class appended to the base `lq-track-fill` — e.g.
   * `"lq-slider-fill"` / `"lq-progress-fill"` — carrying the tinted active fill
   * and its driven width.
   */
  readonly fillClassName?: string

  /**
   * Content rendered after the fill — the {@link Thumb} for Slider, omitted for
   * ProgressIndicator (the bar has no knob).
   */
  readonly children?: ReactNode

  /**
   * Forwarded to the track wrapper element — the node Slider binds its lens
   * controller to (the geometry/measurement basis). ProgressIndicator omits it.
   */
  readonly ref?: Ref<HTMLSpanElement>
}

/**
 * Track — the shared pill rail rendered by {@link Slider} and {@link ProgressIndicator}.
 *
 * @param props - See {@link TrackProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - The whole subtree is `aria-hidden` — the bar is decorative; the host root
 *   owns the `role` + accessible name.
 */
export const Track = ({ className, railClassName, fillClassName, children, ref }: TrackProps): ReactElement => (
  <span ref={ref} aria-hidden="true" className={["lq-track", className].filter(Boolean).join(" ")}>
    <span aria-hidden="true" className={["lq-track-rail", railClassName].filter(Boolean).join(" ")} />
    <span aria-hidden="true" className={["lq-track-fill", fillClassName].filter(Boolean).join(" ")} />
    {children}
  </span>
)
