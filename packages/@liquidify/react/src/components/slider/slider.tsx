"use client"

/**
 * Slider — the horizontal value selector of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Slider(value:in:step:)`. Unlike the era-one
 * slider there is **no glass container box**: the root is a plain, focusable
 * `<div role="slider">` that draws a neutral groove rail, a `LiquidColor`-tinted
 * minimum-track fill, and a glass thumb. Only the **thumb** is glass — one
 * `GlassPrimitive material="clear"` lens wrapping an opaque white "coat" pill
 * whose opacity is `calc(1 - --lq-lens-progress)`, so the pill reads solid at
 * rest and reveals the magnifier mid-press. The thumb reuses Toggle's exact
 * pill + magnifier geometry (the shared `--lq-toggle-{thumb,lens}-*` values,
 * mirrored into `--lq-slider-{thumb,lens}-*`).
 *
 * The signature behaviour is the liquid-lens thumb: the {@link useLiquidLens}
 * controller is bound to the **track** (not the thumb, the key divergence from
 * Toggle) so the inheriting `--lq-lens-*` custom properties drive the fill width
 * and the thumb transform from one smoothed source — they can never desync. At
 * rest (lens-progress ≈ 0) the thumb is clamped fully **within** the track; while
 * glassy (pressed / dragging) the clamp relaxes and the magnifier may overhang
 * the bar end — a pure-CSS interpolation off `--lq-lens-progress` (no JS layout
 * animation).
 *
 * Slider is an interactive control: `SliderProps extends ControlProps`, so it
 * carries `className` / `ref` / `asChild` and the restricted system-colour
 * `tint`, but exposes **no** `material` / `perf` / `size`. The fill defaults to
 * system blue (HIG slider fill, unlike Toggle's green) and follows the `tint`
 * prop across the {@link LIQUID_COLORS} palette.
 *
 * @remarks
 * Spec: LQ-711. Geometry, colour, and motion resolve entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <Slider aria-label="Volume" defaultValue={0.5} onChange={(v) => setVolume(v)} />
 * ```
 */
import { GlassPrimitive, LENS_PRESETS, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import type { LiquidColor, TintableControlProps } from "../../liquid-component-props"
import "../../styles.css"

export type { LiquidColor, TintableControlProps } from "../../liquid-component-props"

/**
 * The init-form family of the Slider, the SwiftUI `Slider` initialisers mapped
 * onto one prop (ADR-0023), resolved via the `data-variant` CSS selector:
 *
 * - `plain` — continuous, full-width track (`Slider(value:in:)`).
 * - `stepped` — snaps the value to `step` and the keyboard increment is `step`
 *   (`Slider(value:in:step:)`); no drawn ticks in v1.
 * - `bounds` — the track is shortened to seat a leading `minIcon` and trailing
 *   `maxIcon` (`Slider(value:in:minimumValueLabel:maximumValueLabel:)`).
 */
export type SliderVariant = "plain" | "stepped" | "bounds"

/**
 * Props for the {@link Slider} component.
 *
 * Extends {@link TintableControlProps} — the tintable interactive-control base —
 * so the surface (`className`), the forwarded `ref`, `asChild`, and the
 * restricted system-colour `tint` are inherited. As a control Slider exposes **no**
 * `material` / `perf` (the thumb material is the fixed engine detail `clear`,
 * not a consumer knob) and **no** `size` (Apple ships a single slider geometry).
 * It adds the numeric controlled triad (ADR-0015), the `min` / `max` / `step`
 * value model, `variant`, the `bounds` glyph slots, and `disabled`.
 *
 * @remarks
 * No `children`: the slider renders no text of its own, so an accessible name
 * **must** be supplied via `aria-label` / `aria-labelledby`. An optional
 * `aria-valuetext` is forwarded for stepped / labelled values where a bare
 * number is unclear. `asChild` is inherited from the base but unused (out of
 * scope per spec) — the slider is fixed internal elements with engine-driven
 * motion (ADR-0016).
 */
export interface SliderProps
  extends TintableControlProps,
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
   * Fires `true` on press / drag start and `false` on release — the SwiftUI
   * `onEditingChanged` analogue.
   */
  readonly onEditingChanged?: (editing: boolean) => void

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
   * the committed value to the nearest `min + round((raw - min) / step) * step`
   * and drives the `stepped` keyboard increment.
   *
   * @defaultValue `0` (continuous)
   */
  readonly step?: number

  /**
   * The init-form family of the slider ({@link SliderVariant}), resolved via the
   * `data-variant` CSS selector.
   *
   * @defaultValue `"plain"`
   */
  readonly variant?: SliderVariant

  /**
   * Leading bound glyph for `variant="bounds"` — an `<Icon>` / `ReactNode`
   * flanking the shortened track (the SwiftUI `minimumValueLabel` analogue).
   * Decorative; it does not supply the accessible name.
   */
  readonly minIcon?: ReactNode

  /**
   * Trailing bound glyph for `variant="bounds"` — an `<Icon>` / `ReactNode`
   * flanking the shortened track (the SwiftUI `maximumValueLabel` analogue).
   * Decorative; it does not supply the accessible name.
   */
  readonly maxIcon?: ReactNode

  /**
   * When `true`, the slider is dimmed (fill dimmed + thumb greyed), removed from
   * the tab order (`tabIndex={-1}`), and all pointer / keyboard interaction is
   * suppressed. Since the root is a `<div role="slider">` (no native
   * `disabled`), this sets `aria-disabled` plus a `data-disabled` styling hook.
   */
  readonly disabled?: boolean

  /**
   * System-accent of the minimum-track fill (the SwiftUI `.tint(_:)` analogue),
   * drawn from the restricted {@link LIQUID_COLORS} palette and applied via the
   * `data-tint` attribute selector in CSS. Per Apple HIG the slider fill is
   * system blue, so Slider defaults to `"blue"` (unlike Toggle's green).
   *
   * @defaultValue `"blue"`
   */
  readonly tint?: LiquidColor
}

/** Continuous (step=0) keyboard increment as a fraction of the range (1%). */
const CONTINUOUS_STEP_FRACTION = 0.01
/** PageUp / PageDown jump as a fraction of the range (10%). */
const PAGE_STEP_FRACTION = 0.1

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/**
 * Slider — the glass value selector of `\@liquidify/react`.
 *
 * Renders a plain `<div role="slider">` (the geometry/measurement basis and
 * event target — NOT a glass surface) wrapping the neutral rail, the accent
 * fill, and a single `GlassPrimitive material="clear"` thumb. The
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
 * - The only glass element is the thumb (`GlassPrimitive`); the root draws no
 *   glass material of its own (no `useGlass`).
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
  onEditingChanged,
  min = 0,
  max = 1,
  step = 0,
  variant = "plain",
  minIcon,
  maxIcon,
  disabled = false,
  tint = "blue",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-valuetext": ariaValueText,
}: SliderProps): ReactElement => {
  // `stepped` snaps to the `step` prop even when no positive step is given by
  // falling back to no-op (continuous): only a positive step quantises.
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

  // The ROOT <div role="slider"> is the event target + forwarded ref; the inner
  // .lq-slider-track is the geometry/measurement basis (it is the element the
  // lens binds to, so for the `bounds` variant the shortened track — not the
  // root — drives the value mapping). They coincide for plain / stepped.
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLSpanElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  const [dragging, setDragging] = useState(false)

  // The lens binds to the inner TRACK (not the thumb): --lq-lens-* custom
  // properties inherit to the fill + thumb (both track children), so the thumb
  // transform AND the accent fill width read the same smoothed --lq-lens-x and
  // can never desync. shape "pill" matches the knob. The shared thumb preset
  // (D2) gives Slider the tuned bloom + glide instead of the engine default —
  // the same magnifier feel as Toggle / Segmented, one source of truth.
  const lens = useLiquidLens(trackRef, { shape: "pill", ...LENS_PRESETS.thumb })

  const setRef = (node: HTMLDivElement | null): void => {
    rootRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  // The 0..1 track fraction for a value (the lens px basis below multiplies this
  // by the measured track width — fill width and thumb centre share it).
  const fractionOf = useCallback((v: number): number => (max > min ? (v - min) / (max - min) : 0), [min, max])

  // Map a 0..1 fraction to the --lq-lens-x px channel: the TRUE value position on
  // the measured track. This is the fill width AND the un-clamped thumb centre;
  // the rest-vs-glassy clamp (#6) is applied in CSS off --lq-lens-progress (the
  // thumb stays inside at rest, overhangs while glassy). Falls back to the raw
  // fraction when the rect is unmeasurable (jsdom 0×0) so the lens still
  // receives a finite value.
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
  // is measured live so the mapping tracks the container width.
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
      data-variant={variant}
      data-tint={tint}
      className={["lq-slider", className].filter(Boolean).join(" ")}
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
        onEditingChanged?.(true)
        lens?.grab() // press = grow the thumb into the magnifier in place
        commit(valueAt(e.clientX)) // jump-to-pointer
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        if (e.buttons === 0) return // not an active drag
        commit(valueAt(e.clientX)) // lens follows the pointer (dragging → follow)
      }}
      onPointerUp={() => {
        setDragging(false)
        onEditingChanged?.(false)
        lens?.release()
      }}
      onPointerCancel={() => {
        setDragging(false)
        onEditingChanged?.(false)
        lens?.release()
      }}
    >
      {variant === "bounds" && minIcon !== undefined ? (
        <span aria-hidden="true" className="lq-slider-bound lq-slider-bound-min">
          {minIcon}
        </span>
      ) : null}
      <span ref={trackRef} aria-hidden="true" className="lq-slider-track">
        <span aria-hidden="true" className="lq-slider-rail" />
        <span aria-hidden="true" className="lq-slider-fill" />
        <GlassPrimitive ref={thumbRef} as="span" material="clear" perf="high" shape="pill" className="lq-slider-thumb">
          <span aria-hidden="true" className="lq-slider-coat" />
        </GlassPrimitive>
      </span>
      {variant === "bounds" && maxIcon !== undefined ? (
        <span aria-hidden="true" className="lq-slider-bound lq-slider-bound-max">
          {maxIcon}
        </span>
      ) : null}
    </div>
  )
}
