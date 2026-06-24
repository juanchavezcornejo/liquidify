"use client"

/**
 * StatusBar — the shared pill rail with value-driven fill logic of the
 * `\@liquidify/react` package.
 *
 * Replaces the former `Track` primitive and extends it with an optional `value`
 * prop (0…1): when provided the component clamps the fraction and writes
 * `--lq-sb-fill-w` as a CSS custom property on itself via `useLayoutEffect` +
 * `setProperty`, so the host fill span can read the percentage without a banned
 * inline-style value (ADR-0003 carve-out — a percentage is not a token
 * reference). When omitted the fill width is externally driven; for Slider the
 * engine writes `--lq-lens-x` to the same element and the fill CSS reads that
 * variable instead.
 *
 * Shared by {@link ProgressIndicator} (linear bar, value-driven) and
 * {@link Slider} (interactive, lens-driven — no `value` passed here).
 *
 * @remarks
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — it is an internal primitive, not
 * a catalogued component. Styling is tokens-only (ADR-0003); the fill custom
 * property is written by this component; the lens custom properties are written
 * by the engine and consumed by CSS.
 *
 * @example
 * ```tsx
 * // ProgressIndicator — value-driven fill, no thumb:
 * <StatusBar value={0.6} className="lq-progress-track" railClassName="lq-progress-rail" fillClassName="lq-progress-fill" />
 *
 * // Slider — lens-driven fill, thumb child:
 * <StatusBar ref={trackRef} className="lq-slider-track" railClassName="lq-slider-rail" fillClassName="lq-slider-fill">
 *   <Thumb ref={thumbRef} className="lq-slider-thumb" coatClassName="lq-slider-coat" />
 * </StatusBar>
 * ```
 */
import { type ReactElement, type ReactNode, type Ref, useCallback, useLayoutEffect, useRef } from "react"
import "../styles.css"
import { Track } from "./track"

/**
 * Props for the {@link StatusBar} primitive.
 *
 * The host control supplies its own geometry + colour classes and optionally a
 * `value` (0…1) to drive the fill width. The component adds the shared
 * `lq-track` / `lq-track-rail` / `lq-track-fill` base classes and writes
 * `--lq-sb-fill-w` when a value is provided.
 */
export interface StatusBarProps {
  /**
   * Fractional fill value in `[0, 1]`. When provided, the fill width is driven
   * by `--lq-sb-fill-w` (written via `setProperty` on this element). When
   * omitted, fill is externally driven — the engine's `--lq-lens-x` for Slider.
   * Out-of-range values are clamped silently.
   */
  readonly value?: number

  /**
   * Host geometry class appended to the base `lq-track` — e.g.
   * `"lq-slider-track"` / `"lq-progress-track"` — selecting the control's width
   * and height tokens.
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
   * controller to (the geometry and measurement basis). ProgressIndicator omits it.
   */
  readonly ref?: Ref<HTMLSpanElement>
}

// A non-finite value (NaN/±Infinity) clamps to the low bound rather than
// poisoning the fill width — StatusBar is a shared primitive and self-defends (A9).
const clamp = (n: number, lo: number, hi: number): number => (Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo)

/**
 * StatusBar — the shared pill rail rendered by {@link ProgressIndicator} (linear)
 * and {@link Slider}.
 *
 * @param props - See {@link StatusBarProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - The whole subtree is `aria-hidden` — the bar is decorative; the host root
 *   owns the `role` and accessible name.
 * - When `value` is provided, `--lq-sb-fill-w` is written on this element via
 *   `setProperty` (ADR-0003 carve-out); the fill span reads it by CSS cascade.
 */
export const StatusBar = ({
  value,
  className,
  railClassName,
  fillClassName,
  children,
  ref: forwardedRef,
}: StatusBarProps): ReactElement => {
  const spanRef = useRef<HTMLSpanElement>(null)

  const setRef = useCallback(
    (node: HTMLSpanElement | null): void => {
      spanRef.current = node
      if (typeof forwardedRef === "function") forwardedRef(node)
      else if (forwardedRef !== null && forwardedRef !== undefined) {
        ;(forwardedRef as { current: HTMLSpanElement | null }).current = node
      }
    },
    [forwardedRef],
  )

  useLayoutEffect(() => {
    const el = spanRef.current
    if (el === null) return
    if (value !== undefined && Number.isFinite(value)) {
      el.style.setProperty("--lq-sb-fill-w", `${Math.round(clamp(value, 0, 1) * 100)}%`)
    } else {
      el.style.removeProperty("--lq-sb-fill-w")
    }
  }, [value])

  return (
    <Track ref={setRef} className={className}>
      <span aria-hidden="true" className={["lq-track-rail", railClassName].filter(Boolean).join(" ")} />
      <span aria-hidden="true" className={["lq-track-fill", fillClassName].filter(Boolean).join(" ")} />
      {children}
    </Track>
  )
}
