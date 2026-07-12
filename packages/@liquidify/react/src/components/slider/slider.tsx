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
 * Slider is an interactive control: `SliderProps extends TintableControlProps`,
 * so it carries `className` / `ref` / `asChild` and the restricted system-colour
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
import { LENS_PRESETS, useLiquidLens } from "@liquidify/glass"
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
import type { LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
import { clampFinite, coerceFinite } from "../../shared/finite"
import { StatusBar } from "../../shared/status-bar"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import "../../styles.css"
import { Thumb } from "../../shared/thumb"
import { useControllableState } from "../../shared/use-controllable-state"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * The init-form family of the Slider, the SwiftUI `Slider` initialisers mapped
 * onto one prop (ADR-0023), resolved via the `data-variant` CSS selector:
 *
 * - `plain` — continuous, full-width track (`Slider(value:in:)`).
 * - `stepped` — snaps the value to `step` and the keyboard increment is `step`
 *   (`Slider(value:in:step:)`); no drawn ticks in v1.
 * - `bounds` — the track is shortened to seat a leading `minLabel` and trailing
 *   `maxLabel` (`Slider(value:in:minimumValueLabel:maximumValueLabel:)`).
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
   * Leading bound label for `variant="bounds"` — an `<Icon>` / `ReactNode`
   * flanking the shortened track (the SwiftUI `minimumValueLabel` analogue).
   * Decorative; it does not supply the accessible name.
   */
  readonly minLabel?: ReactNode

  /**
   * Trailing bound label for `variant="bounds"` — an `<Icon>` / `ReactNode`
   * flanking the shortened track (the SwiftUI `maximumValueLabel` analogue).
   * Decorative; it does not supply the accessible name.
   */
  readonly maxLabel?: ReactNode

  /**
   * Per-instance typography override for the bound labels, forwarded to the
   * internal {@link Text} (ADR-0028). Token-backed axes only; the HIG default is
   * `variant="footnote"` / `color="secondary"`. Applies only when a bound label
   * is a string/number — an `<Icon>` / element bound passes through unwrapped.
   */
  readonly labelProps?: LabelProps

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
  readonly tint?: LiquidTintValue
}

/** Continuous (step=0) keyboard increment as a fraction of the range (1%). */
const CONTINUOUS_STEP_FRACTION = 0.01
/** PageUp / PageDown jump as a fraction of the range (10%). */
const PAGE_STEP_FRACTION = 0.1
/**
 * Idle gap (ms) after the last keyboard step that ends a stepping burst. While a
 * burst is live the thumb is bloomed and follows each step with the smooth drag
 * spring; this long after the final keypress it deflates. Sized above the OS
 * key-repeat interval (~30–50ms) so a held arrow stays one continuous glide.
 */
const KEY_GLIDE_IDLE_MS = 140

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
  minLabel,
  maxLabel,
  labelProps,
  disabled = false,
  tint = "blue",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-valuetext": ariaValueText,
}: SliderProps): ReactElement => {
  // Sanitise numeric props: a non-finite min/max/step (NaN/±Infinity) or inverted
  // bounds (min > max) would poison clamp/quantise into aria-valuenow="NaN". Coerce
  // to finite, swap inverted bounds, and treat a non-positive/non-finite step as
  // continuous (A9). Valid inputs are unchanged: loBound===min, hiBound===max.
  const rawMin = coerceFinite(min, 0)
  const rawMax = coerceFinite(max, 1)
  const loBound = Math.min(rawMin, rawMax)
  const hiBound = Math.max(rawMin, rawMax)
  const safeStep = Number.isFinite(step) && step > 0 ? step : 0

  // `stepped` snaps to the `step` prop even when no positive step is given by
  // falling back to no-op (continuous): only a positive step quantises.
  // Quantise a raw value into the consumer's domain: clamp to [min, max], then
  // snap to the nearest step when stepped. One funnel for every commit path
  // (pointer, keyboard, controlled clamp).
  const quantise = useCallback(
    (raw: number): number => {
      const bounded = clampFinite(raw, loBound, hiBound)
      if (safeStep <= 0) return bounded
      const snapped = loBound + Math.round((bounded - loBound) / safeStep) * safeStep
      return clampFinite(snapped, loBound, hiBound)
    },
    [loBound, hiBound, safeStep],
  )

  // The shared controlled/uncontrolled state machine (audit §6.1). Committed
  // values are quantised at the call sites below; the stored/controlled value
  // is re-quantised on read (`current`) so later bound/step changes re-clamp.
  // The no-op policy compares against the QUANTISED previous value, so a
  // request that leaves the rendered value unchanged — a drag re-snapping to
  // the same detent, a key step at the floor/ceiling (the commitFromKey dedupe
  // gap, §6.10), or a raw controlled value that quantises to the same number —
  // emits nothing (A8/§8).
  const [sliderValue, setSliderValue] = useControllableState<number>({
    value,
    defaultValue: quantise(defaultValue ?? loBound),
    onChange,
    shouldNotify: (next, previous) => !Object.is(next, quantise(previous)),
    componentName: "Slider",
    propName: "value",
  })
  const current = quantise(sliderValue)

  // The ROOT <div role="slider"> is the event target + forwarded ref; the inner
  // .lq-slider-track is the geometry/measurement basis (it is the element the
  // lens binds to, so for the `bounds` variant the shortened track — not the
  // root — drives the value mapping). They coincide for plain / stepped.
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLSpanElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  // The last value actually emitted by a pointer commit — dedupes repeat
  // commits during a drag MODE-INDEPENDENTLY (A8). Uncontrolled, the shared
  // machine's previous value advances per accepted request and dedupes on its
  // own; controlled, the previous value stays pinned to the parent's prop, so
  // while a parent rejects (or defers) the request every pointermove inside
  // one detent would otherwise re-fire onChange with the same value.
  const lastEmitted = useRef(current)
  const [dragging, setDragging] = useState(false)
  // Keyboard-stepping coalescer: OS key-repeat fires a step every few tens of
  // milliseconds, far
  // faster than the underdamped position spring can settle, so a naive per-press
  // `moveTo` reads as unit-by-unit stutter. Instead a burst is treated like one
  // drag gesture — bloom once, follow each step with the smooth spring, deflate a
  // beat after the last key. `bursting` gates the one-time grab; `timer` is the
  // debounced deflate; `lastPx` is the most recent target (the deflate rests on
  // it). Refs (not state) so the burst never re-renders mid-step.
  const keyGlide = useRef({ bursting: false, timer: 0, lastPx: 0 })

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
  const fractionOf = useCallback(
    (v: number): number => (hiBound > loBound ? (v - loBound) / (hiBound - loBound) : 0),
    [loBound, hiBound],
  )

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

  // Re-key on `current`: seed immediately, then glide on every later change so a
  // parent-driven value repositions the fill/thumb instead of freezing at the
  // mount position (A2). `seeded` only chooses immediate-vs-animated; the pointer
  // and keyboard handlers below still own the drag-follow feel.
  useEffect(() => {
    if (lens === null) return
    lens.moveTo(lensX(fractionOf(current)), { immediate: !seeded.current })
    seeded.current = true
  }, [lens, current, fractionOf, lensX])

  const commit = (raw: number): void => {
    const next = quantise(raw)
    // Emit only on a real value change — a drag fires many pointermoves that snap
    // to the same detent (or repeat the same continuous value); the ref dedupes
    // in BOTH modes (see `lastEmitted`) so onChange fires once per distinct
    // value while the lens still tracks every event (A8). The shared no-op
    // policy behind setSliderValue additionally drops a request equal to the
    // resolved value (§8).
    if (!Object.is(next, lastEmitted.current)) {
      lastEmitted.current = next
      setSliderValue(next)
    }
    // Stepped (step > 0): jump the thumb + fill straight to the detent so the
    // snap is VISIBLE while dragging — the pointer-follow spring would smooth
    // over the discrete steps and read as continuous motion. Continuous
    // (step === 0): smooth pointer-follow during a drag.
    const snapping = safeStep > 0
    lens?.moveTo(lensX(fractionOf(next)), snapping ? { immediate: dragging } : { follow: dragging })
  }

  // Keyboard commit: same per-keypress value contract as `commit` (state +
  // onChange + aria fire every step), but the LENS is coalesced into a single
  // drag-like gesture so a held arrow glides smoothly instead of stuttering
  // unit-by-unit. First step of a burst blooms in place (`grab`); every step —
  // including rapid repeats — retargets with the stiff follow spring (the same
  // smooth tracking a pointer drag uses), so the moving target is chased
  // cleanly; a debounce deflates (`release`) a beat after the last keypress.
  const commitFromKey = (raw: number): void => {
    const next = quantise(raw)
    // Same shared no-op policy as `commit`: a key step that cannot move the
    // value (held ArrowRight at max, Home at min) emits nothing — closing the
    // key-repeat dedupe gap (§6.10). The lens burst below still runs so the
    // thumb blooms under the pressed key.
    setSliderValue(next)
    const px = lensX(fractionOf(next))
    keyGlide.current.lastPx = px
    if (!keyGlide.current.bursting) {
      keyGlide.current.bursting = true
      lens?.grab() // press = grow the thumb into the magnifier in place
    }
    lens?.moveTo(px, { follow: true }) // smooth tracking across rapid steps
    window.clearTimeout(keyGlide.current.timer)
    keyGlide.current.timer = window.setTimeout(() => {
      keyGlide.current.bursting = false
      lens?.release() // deflate once the stepping burst goes idle
    }, KEY_GLIDE_IDLE_MS)
  }

  // Cancel a pending keyboard-glide deflate if the slider unmounts mid-burst, so
  // the timer never fires `release()` on a torn-down lens.
  useEffect(() => () => window.clearTimeout(keyGlide.current.timer), [])

  // Pointer x → a value in the consumer domain (jump-to-pointer). The track box
  // is measured live so the mapping tracks the container width.
  const valueAt = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- the rect is mocked non-zero under test and resolves post-mount in browsers; the undefined/zero-width guard is unreachable in both */
    if (rect === undefined || rect.width === 0) return current
    return loBound + clampFinite((clientX - rect.left) / rect.width, 0, 1) * (hiBound - loBound)
  }

  // Resolve the next value for a keyboard key, or null for an unhandled key.
  const keyValue = (key: string): number | null => {
    const span = hiBound - loBound
    const stepDelta = safeStep > 0 ? safeStep : span * CONTINUOUS_STEP_FRACTION
    const pageDelta = span * PAGE_STEP_FRACTION
    switch (key) {
      case "ArrowRight":
      case "ArrowUp":
        return current + stepDelta
      case "ArrowLeft":
      case "ArrowDown":
        return current - stepDelta
      case "Home":
        return loBound
      case "End":
        return hiBound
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
      aria-valuemin={loBound}
      aria-valuemax={hiBound}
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
        commitFromKey(next) // coalesced bloom + smooth glide across rapid steps
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        if (disabled) return
        // Re-sync the emit dedupe to the value at drag start so the first
        // jump-to-pointer still fires when it differs (A8).
        lastEmitted.current = current
        // A pointer gesture takes over any live keyboard glide: cancel its pending
        // deflate and clear the burst so the timer can't release mid-drag.
        window.clearTimeout(keyGlide.current.timer)
        keyGlide.current.bursting = false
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
      {variant === "bounds" && minLabel !== undefined ? (
        <span aria-hidden="true" className="lq-slider-bound lq-slider-bound-min">
          <TextLabel variant="footnote" color="secondary" {...labelProps}>
            {minLabel}
          </TextLabel>
        </span>
      ) : null}
      <StatusBar
        ref={trackRef}
        className="lq-slider-track"
        railClassName="lq-slider-rail"
        fillClassName="lq-slider-fill"
      >
        <Thumb ref={thumbRef} className="lq-slider-thumb" coatClassName="lq-slider-coat" />
      </StatusBar>
      {variant === "bounds" && maxLabel !== undefined ? (
        <span aria-hidden="true" className="lq-slider-bound lq-slider-bound-max">
          <TextLabel variant="footnote" color="secondary" {...labelProps}>
            {maxLabel}
          </TextLabel>
        </span>
      ) : null}
    </div>
  )
}
