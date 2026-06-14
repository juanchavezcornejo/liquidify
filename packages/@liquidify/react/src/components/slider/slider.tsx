"use client"

/**
 * Slider — the horizontal value selector of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Slider(value:in:step:)`, rendering Apple's
 * Liquid Glass material via the CSS/SVG glass engine (ADR-0009). The DOM root is
 * a focusable `<div role="slider">` that *is* the track and the `useGlass`
 * surface (`material="clear"`, so the accent fill is never frosted over). Inside
 * it sit three children: a neutral rail (the maximum track), an accent fill (the
 * minimum track, whose `width` reads the smoothed `--lq-lens-x`), and one
 * `GlassPrimitive material="clear"` thumb wrapping an opaque white "coat" knob
 * whose opacity is `calc(1 - --lq-lens-progress)`.
 *
 * The signature behaviour is the liquid-lens thumb: the {@link useLiquidLens}
 * controller is bound to the **track** (not the thumb, the key divergence from
 * Toggle) so the inheriting `--lq-lens-*` custom properties drive the fill width
 * and the thumb transform from one smoothed source — they can never desync. On
 * press the opaque knob grows into a translucent glass magnifier (~1.5×) that
 * follows the pointer 1:1 while the fill tracks it in lockstep; release
 * contracts it opaque. Motion lifted verbatim from the engine-v2 bench (LQ-514)
 * and tokenised for production.
 *
 * Unlike Toggle (which diverges its default to green), Slider keeps the
 * {@link LiquidComponentProps} default `tint="accent"` (= systemBlue), matching
 * the HIG slider fill.
 *
 * @remarks
 * Spec: LQ-711. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <Slider aria-label="Volume" defaultValue={0.5} onChange={(v) => setVolume(v)} />
 * ```
 */
import { GlassPrimitive, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"
import type { Size } from "../../sizing"
import "../../styles.css"

export type { GlassMaterial, GlassPerf } from "@liquidify/glass"
export type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"

/**
 * The subset of the canonical size scale Slider implements (ADR-0018):
 * `small` (compact, for toolbars / dense list rows) and `regular` (the iOS
 * standard slider, the default). `mini` / `large` / `xlarge` are intentionally
 * excluded — Apple ships a single slider size.
 */
export type SliderSize = Extract<Size, "small" | "regular">

/**
 * Props for the {@link Slider} component.
 *
 * Extends {@link LiquidComponentProps} — the shared glass-control base — so the
 * surface (`className`), the forwarded `ref`, the system-accent `tint`, and the
 * engine chain (`material` / `perf`) are common to every control. Slider adds
 * the numeric controlled triad (ADR-0015), the `min` / `max` / `step` value
 * model, `disabled`, and narrows `size` to the two slider sizes.
 *
 * @remarks
 * No `children`: the slider renders no text of its own, so an accessible name
 * **must** be supplied via `aria-label` / `aria-labelledby`. An optional
 * `aria-valuetext` is forwarded for stepped / labelled values where a bare
 * number is unclear. `asChild` is omitted (out of scope per spec) — the slider
 * is fixed internal elements with engine-driven motion (ADR-0016).
 */
export interface SliderProps
  extends LiquidComponentProps,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-valuetext"> {
  /**
   * Controlled value. Passing this switches Slider to controlled mode: the
   * rendered value always reflects this prop (clamped into `[min, max]`) and the
   * consumer owns it via {@link SliderProps.onChange}.
   */
  readonly value?: number

  /**
   * Uncontrolled seed for the internal value (ignored once
   * {@link SliderProps.value} is supplied). Clamped into `[min, max]`.
   *
   * @defaultValue `min`
   */
  readonly defaultValue?: number

  /**
   * Fires with the next clamped/snapped number whenever the value moves —
   * pointer jump, drag, or a keyboard step. Always called, in both controlled
   * and uncontrolled modes.
   */
  readonly onChange?: (next: number) => void

  /**
   * Lower bound of the value range.
   *
   * @defaultValue `0`
   */
  readonly min?: number

  /**
   * Upper bound of the value range.
   *
   * @defaultValue `1`
   */
  readonly max?: number

  /**
   * Snap increment. `0` is continuous (free movement); a positive value snaps
   * the committed value to the nearest `min + round((raw - min) / step) * step`.
   *
   * @defaultValue `0` (continuous)
   */
  readonly step?: number

  /**
   * When `true`, the slider is dimmed, removed from the tab order
   * (`tabIndex={-1}`), and all pointer / keyboard interaction is suppressed.
   * Since the root is a `<div role="slider">` (no native `disabled`), this sets
   * `aria-disabled` plus a `data-disabled` styling hook.
   */
  readonly disabled?: boolean

  /**
   * Size of the slider — the `small · regular` subset of the canonical
   * {@link LiquidComponentProps.size | size scale}. Resolved to geometry via the
   * `data-size` attribute selector in `styles.css`.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: SliderSize

  /**
   * System-accent of the minimum-track fill (the SwiftUI `.tint(_:)` analogue),
   * applied via the `data-tint` attribute selector in CSS. Keeps the
   * {@link LiquidComponentProps} default of `"accent"` (systemBlue): per Apple
   * HIG the slider fill is blue (unlike Toggle's green on-track).
   *
   * @defaultValue `"accent"`
   */
  readonly tint?: LiquidTint
}

/** Continuous (step=0) keyboard increment as a fraction of the range (1%). */
const CONTINUOUS_STEP_FRACTION = 0.01
/** PageUp / PageDown jump as a fraction of the range (10%). */
const PAGE_STEP_FRACTION = 0.1

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/**
 * Slider — the glass value selector of `\@liquidify/react`.
 *
 * Renders a `<div role="slider">` (the track) wrapping the neutral rail, the
 * accent fill, and a single `GlassPrimitive material="clear"` thumb. The
 * grow/follow/contract motion is the engine {@link useLiquidLens} controller
 * bound to the track; the fill width and thumb geometry are pure CSS off
 * `--lq-lens-progress` / `--lq-lens-x`, so there is no JS layout animation.
 * Controlled or uncontrolled per ADR-0015; the full APG keyboard map;
 * `:focus-visible` ring.
 *
 * @param props - See {@link SliderProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). The lens custom properties are written by
 *   the engine; CSS consumes them.
 * - Glass surface via `useGlass()`; the thumb glass via `GlassPrimitive`.
 *
 * @example
 * ```tsx
 * <Slider aria-label="Brightness" value={level} onChange={setLevel} tint="orange" />
 * ```
 */
export const Slider = ({
  value,
  defaultValue,
  onChange,
  min = 0,
  max = 1,
  step = 0,
  disabled = false,
  size = "regular",
  tint = "accent",
  className,
  perf = "high",
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-valuetext": ariaValueText,
}: SliderProps): ReactElement => {
  // Quantise a raw value into the consumer's domain: clamp to [min, max], then
  // snap to the nearest step when stepped. One funnel for every commit path
  // (pointer, keyboard, controlled clamp).
  const quantise = useCallback(
    (raw: number): number => {
      const bounded = clamp(raw, min, max)
      if (step <= 0) return bounded
      const snapped = min + Math.round((bounded - min) / step) * step
      return clamp(snapped, min, max)
    },
    [min, max, step],
  )

  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(() => quantise(defaultValue ?? min))
  const current = quantise(isControlled ? value : internalValue)

  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  const [dragging, setDragging] = useState(false)

  // The lens binds to the TRACK (not the thumb): --lq-lens-* custom properties
  // inherit, so the thumb transform AND the accent fill width both read the same
  // smoothed --lq-lens-x and can never desync. shape "pill" matches the knob.
  const lens = useLiquidLens(trackRef, { shape: "pill" })

  // The track is the glass surface; material is fixed to "clear" (not inherited)
  // so the accent fill is never frosted over.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "clear", perf })

  const setRef = (node: HTMLDivElement | null): void => {
    trackRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  // The 0..1 track fraction for a value (the lens px basis below multiplies this
  // by the measured track width — fill width and thumb centre share it).
  const fractionOf = useCallback((v: number): number => (max > min ? (v - min) / (max - min) : 0), [min, max])

  // Map a 0..1 fraction to the --lq-lens-x px channel: the fill width / thumb
  // centre on the measured track, so geometry follows [data-size] without
  // re-encoding px in JS. Falls back to the raw fraction when the rect is
  // unmeasurable (jsdom 0×0) so the lens still receives a finite value.
  const lensX = useCallback((fraction: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect is mocked non-zero in the unit suite, so the 0-width fallback is the unreachable browser-only guard; real browsers always measure a non-zero track post-mount */
    if (rect === undefined || rect.width === 0) return fraction
    return fraction * rect.width
  }, [])

  // Seed the lens position once the controller exists; later moves are animated
  // by the handlers below.
  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(lensX(fractionOf(current)), { immediate: true })
  }, [lens, current, fractionOf, lensX])

  const commit = (raw: number): void => {
    const next = quantise(raw)
    if (!isControlled) setInternalValue(next)
    onChange?.(next)
    lens?.moveTo(lensX(fractionOf(next)), { follow: dragging })
  }

  // Pointer x → a value in the consumer domain (jump-to-pointer). The track box
  // is measured live so the mapping tracks [data-size] / container width.
  const valueAt = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- the rect is mocked non-zero under test and resolves post-mount in browsers; the undefined/zero-width guard is unreachable in both */
    if (rect === undefined || rect.width === 0) return current
    return min + clamp((clientX - rect.left) / rect.width, 0, 1) * (max - min)
  }

  // Resolve the next value for a keyboard key, or null for an unhandled key.
  const keyValue = (key: string): number | null => {
    const span = max - min
    const stepDelta = step > 0 ? step : span * CONTINUOUS_STEP_FRACTION
    const pageDelta = span * PAGE_STEP_FRACTION
    switch (key) {
      case "ArrowRight":
      case "ArrowUp":
        return current + stepDelta
      case "ArrowLeft":
      case "ArrowDown":
        return current - stepDelta
      case "Home":
        return min
      case "End":
        return max
      case "PageUp":
        return current + pageDelta
      case "PageDown":
        return current - pageDelta
      default:
        return null
    }
  }

  return (
    <div
      {...glassAttrs}
      ref={setRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-orientation="horizontal"
      aria-valuenow={current}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={ariaValueText}
      aria-disabled={disabled || undefined}
      data-state={dragging ? "dragging" : "idle"}
      data-disabled={disabled || undefined}
      data-size={size}
      data-tint={tint}
      className={["lq-slider", glassClassName].filter(Boolean).join(" ")}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        const next = keyValue(e.key)
        if (next === null) return
        e.preventDefault()
        commit(next) // spring to the new position (dragging === false → no follow)
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        if (disabled) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
        lens?.grab() // press = grow the thumb into the magnifier in place
        commit(valueAt(e.clientX)) // jump-to-pointer
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        if (e.buttons === 0) return // not an active drag
        commit(valueAt(e.clientX)) // lens follows the pointer (dragging → follow)
      }}
      onPointerUp={() => {
        setDragging(false)
        lens?.release()
      }}
      onPointerCancel={() => {
        setDragging(false)
        lens?.release()
      }}
    >
      <span aria-hidden="true" className="lq-slider-rail" />
      <span aria-hidden="true" className="lq-slider-fill" />
      <GlassPrimitive ref={thumbRef} as="span" material="clear" perf="high" shape="pill" className="lq-slider-thumb">
        <span aria-hidden="true" className="lq-slider-coat" />
      </GlassPrimitive>
    </div>
  )
}
