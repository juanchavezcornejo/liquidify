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
 * Slider is an interactive control whose props extend the tintable control
 * base (parameterised on `HTMLDivElement`), so it carries `className`, a
 * `Ref<HTMLDivElement>` narrowed to the `role="slider"` root (charter §4), and
 * the restricted system-colour `tint`, but exposes **no** `material` / `perf` /
 * `size` and no `asChild`. The fill defaults to the app accent, matching
 * prominent buttons, and follows the `tint` prop across the
 * {@link LIQUID_COLORS} palette.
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
import { LENS_PRESETS, useIncreaseContrastContext, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type CSSProperties,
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
import { requireAccessibleName } from "../../shared/consumer-text"
import { isRtl } from "../../shared/direction"
import { clampFinite, coerceFinite } from "../../shared/finite"
import { useForwardedRef } from "../../shared/merge-refs"
import { quantiseSliderValue, sliderFraction, sliderKeyValue } from "../../shared/slider-number"
import { StatusBar } from "../../shared/status-bar"
import { type LabelProps, TextLabel } from "../../shared/text-label"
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
 * so the surface (`className`), the forwarded `ref`, and the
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
 * number is unclear. `asChild` is deliberately NOT inherited (Slider does not
 * mix in `SlottableProps`) — its internal elements have engine-driven motion,
 * so merging onto an arbitrary child is not meaningful (ADR-0016). The base's
 * `HTMLDivElement` type argument (charter §4) narrows the forwarded
 * {@link SliderProps.ref} to `Ref<HTMLDivElement>` — the concrete
 * `role="slider"` root, not the widened `Ref<HTMLElement>` default.
 */
interface SliderBaseProps
  extends TintableControlProps<HTMLDivElement>,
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
   * `data-tint` attribute selector in CSS. Defaults to the app's accent color,
   * matching prominent buttons; explicit named tints use the system palette.
   *
   * @defaultValue `"accent"`
   */
  readonly tint?: LiquidTintValue
}

interface SliderLabelProps extends SliderBaseProps {
  readonly "aria-label": string
}
interface SliderReferenceProps extends SliderBaseProps {
  readonly "aria-labelledby": string
}
export type SliderProps = SliderLabelProps | SliderReferenceProps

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
  tint = "accent",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-valuetext": ariaValueText,
}: SliderProps): ReactElement => {
  requireAccessibleName(ariaLabel, ariaLabelledby, "Slider")
  // Sanitise numeric props: a non-finite min/max/step or inverted bounds would
  // poison clamp/quantise into aria-valuenow="NaN". Coerce to finite, swap
  // inverted bounds, treat a non-positive/non-finite step as continuous (A9).
  const rawMin = coerceFinite(min, 0)
  const rawMax = coerceFinite(max, 1)
  const loBound = Math.min(rawMin, rawMax)
  const hiBound = Math.max(rawMin, rawMax)
  const safeStep = Number.isFinite(step) && step > 0 ? step : 0

  // Quantise a raw value into the consumer's domain (clamp to [min,max], then
  // snap when stepped) — one funnel for every commit path (pointer, keyboard,
  // controlled/bound clamp).
  const quantise = useCallback(
    (raw: number): number => {
      return quantiseSliderValue(raw, loBound, hiBound, safeStep)
    },
    [loBound, hiBound, safeStep],
  )

  // The shared controlled/uncontrolled state machine (audit §6.1). Every stored
  // value is quantised (seed here, commits via `quantise`), so the default no-op
  // policy `!Object.is(next, previous)` drops read-equal requests; per-value
  // gesture dedup is layered on by `lastEmitted` (below), closing the repeat gap
  // (§6.10). The default policy is also what lets the bound-clamp effect COMMIT a
  // clamp — the clamped value differs from the stale stored value (finding 7).
  const [sliderValue, setSliderValue] = useControllableState<number>({
    value,
    defaultValue: quantise(defaultValue ?? loBound),
    onChange,
    componentName: "Slider",
    propName: "value",
  })
  const current = quantise(sliderValue)

  // The ROOT <div role="slider"> is the event target + forwarded ref; the inner
  // .lq-slider-track is the geometry/measurement basis the lens binds to (so the
  // `bounds` shortened track drives the mapping; they coincide for plain/stepped).
  const [rootRef, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)
  const trackRef = useRef<HTMLSpanElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  // The last value actually emitted by a commit — dedupes repeat commits
  // MODE-INDEPENDENTLY (A8): controlled, the machine's `previous` stays pinned
  // to the parent's prop, so without this every pointermove/key-repeat inside
  // one detent would re-fire onChange with the same value.
  const lastEmitted = useRef(current)
  const [dragging, setDragging] = useState(false)
  // Keyboard-stepping coalescer: OS key-repeat fires far faster than the spring
  // settles, so a burst is treated like one drag gesture — bloom once, follow
  // each step, deflate a beat after the last key. `bursting` gates the one-time
  // grab; `timer` is the debounced deflate; `lastPx` the latest target. Refs
  // (not state) so the burst never re-renders mid-step.
  const keyGlide = useRef({ bursting: false, timer: 0, lastPx: 0 })
  // Is a pointer gesture in flight (editing(true) emitted, (false) pending)? The
  // teardown effect reads it to emit the balancing (false) on unmount mid-drag
  // (finding 5); the ref-held callback keeps that teardown on the latest prop.
  const editingRef = useRef(false)
  const activePointer = useRef<{ id: number; target: HTMLDivElement } | null>(null)
  const onEditingChangedRef = useRef(onEditingChanged)
  onEditingChangedRef.current = onEditingChanged
  // Emit an editing transition, keeping `editingRef` and the caller in lockstep
  // so begin/end always balance (press/release, cancel, unmount).
  const emitEditing = (editing: boolean): void => {
    if (editingRef.current === editing) return
    editingRef.current = editing
    onEditingChangedRef.current?.(editing)
  }

  // The lens binds to the inner TRACK (not the thumb): the inherited --lq-lens-*
  // props drive both the thumb transform and the fill width from one smoothed
  // source, so they never desync. The shared thumb preset (D2) gives the tuned
  // bloom + glide — the same magnifier feel as Toggle / Segmented.
  const lens = useLiquidLens(trackRef, { shape: "pill", ...LENS_PRESETS.thumb })

  const fractionOf = useCallback((v: number) => sliderFraction(v, loBound, hiBound), [loBound, hiBound])

  // Map a 0..1 fraction to the --lq-lens-x px channel: the TRUE value position on
  // the measured track (fill width AND un-clamped thumb centre; the rest-vs-
  // glassy clamp is CSS off --lq-lens-progress). Falls back to the raw fraction
  // when the rect is unmeasurable (jsdom 0×0) so the lens still gets a finite px.
  const lensX = useCallback((fraction: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect is mocked non-zero in the unit suite, so the 0-width fallback is the unreachable browser-only guard; real browsers always measure a non-zero track post-mount */
    if (rect === undefined || rect.width === 0) return fraction
    return fraction * rect.width
  }, [])

  const fraction = fractionOf(current)
  const latestFraction = useRef(fraction)
  latestFraction.current = fraction
  const contrast = useIncreaseContrastContext()

  // Settling and resize use the resolved value, including a controlled owner
  // that rejected the last request. A hidden track waits until measurable.
  const syncLens = useCallback(
    (immediate = false): void => {
      const width = trackRef.current?.getBoundingClientRect().width ?? 0
      if (width > 0) lens?.moveTo(latestFraction.current * width, { immediate })
    },
    [lens],
  )

  const endPointer = useCallback(
    (pointerId?: number): void => {
      const active = activePointer.current
      if (active === null || (pointerId !== undefined && pointerId !== active.id)) return
      activePointer.current = null
      setDragging(false)
      if (editingRef.current) {
        editingRef.current = false
        onEditingChangedRef.current?.(false)
      }
      if (active.target.hasPointerCapture?.(active.id)) active.target.releasePointerCapture(active.id)
      lens?.release()
      syncLens()
    },
    [lens, syncLens],
  )

  useEffect(() => {
    const track = trackRef.current
    if (track === null || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => syncLens(true))
    observer.observe(track)
    return () => observer.disconnect()
  }, [syncLens])

  // Re-key on `current`: seed immediately, then glide on later changes so a
  // parent-driven value repositions the fill/thumb (A2). `seeded` only chooses
  // immediate-vs-animated; the handlers below own the drag-follow feel.
  useEffect(() => {
    // Re-sync the cross-mode emit dedup on every resolved-value change so
    // `lastEmitted` never goes stale (finding 1). A held-key burst against a
    // rejecting controlled parent leaves `current` unchanged, so this does not
    // fire mid-burst — the per-value dedup in `commitFromKey` holds.
    lastEmitted.current = current
    latestFraction.current = fraction
    if (lens === null) return
    syncLens(!seeded.current)
    seeded.current = true
  }, [lens, current, fraction, syncLens])

  // Bound-update re-clamp (finding 7): when the bounds/step change, commit the
  // clamp of an out-of-range stored value so a later re-expansion cannot
  // RESURRECT it (`current` re-quantises on read, but the stored value must move
  // too). Uncontrolled only — a controlled parent clamps its own value.
  useEffect(() => {
    if (value !== undefined) return
    const clamped = quantise(sliderValue)
    if (!Object.is(clamped, sliderValue)) setSliderValue(clamped)
  }, [value, quantise, sliderValue, setSliderValue])

  // Blur-on-disable (charter §3 Shape-W): disabling a focused slider drops focus
  // alongside its `tabIndex={-1}` removal from the tab order.
  useEffect(() => {
    if (disabled) {
      rootRef.current?.blur()
      window.clearTimeout(keyGlide.current.timer)
      keyGlide.current.bursting = false
      endPointer()
      lens?.release()
      lens?.moveTo(lensX(fractionOf(current)))
    }
  }, [disabled, endPointer, lens, lensX, fractionOf, current, rootRef])

  const commit = (raw: number): void => {
    const next = quantise(raw)
    // Emit once per distinct value — a drag fires many pointermoves snapping to
    // the same detent; the ref dedupes in BOTH modes (`lastEmitted`) while the
    // lens still tracks every event (A8).
    if (!Object.is(next, lastEmitted.current)) {
      lastEmitted.current = next
      setSliderValue(next)
    }
    // Stepped: jump straight to the detent so the snap is VISIBLE while dragging
    // (the follow spring would smooth over discrete steps). Continuous: smooth
    // pointer-follow during a drag.
    const snapping = safeStep > 0
    lens?.moveTo(lensX(fractionOf(next)), snapping ? { immediate: dragging } : { follow: dragging })
  }

  // Keyboard commit: same per-keypress value contract as `commit`, but the LENS
  // is coalesced into one drag-like gesture so a held arrow glides smoothly.
  // First step blooms in place (`grab`); every step retargets with the follow
  // spring; a debounce deflates (`release`) a beat after the last keypress.
  const commitFromKey = (raw: number): void => {
    // A new burst is a new request, even if the owner rejected the last one.
    if (!keyGlide.current.bursting) lastEmitted.current = current
    const next = quantise(raw)
    // Share the pointer commit's cross-mode `lastEmitted` dedup (finding 1): a
    // held key resolving the same value every tick — at a bound, or against a
    // rejecting controlled parent — fires onChange once per distinct value, not
    // per repeat tick (§6.10). The lens burst below still blooms the thumb.
    if (!Object.is(next, lastEmitted.current)) {
      lastEmitted.current = next
      setSliderValue(next)
    }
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
      syncLens()
    }, KEY_GLIDE_IDLE_MS)
  }

  // Teardown: cancel a pending keyboard-glide deflate (so the timer never
  // `release()`s a torn-down lens), AND emit the balancing onEditingChanged
  // (false) if a gesture was still in flight at unmount (finding 5).
  useEffect(
    () => () => {
      window.clearTimeout(keyGlide.current.timer)
      activePointer.current = null
      if (editingRef.current) {
        editingRef.current = false
        onEditingChangedRef.current?.(false)
      }
    },
    [],
  )

  // Pointer x → a value in the consumer domain (jump-to-pointer); the track box
  // is measured live. The axis resolves against the effective document
  // direction: under `dir="rtl"` the fraction mirrors (left edge → max), so a
  // drag maps forward (finding 3), reusing the shared `resolveDirection`.
  const valueAt = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- the rect is mocked non-zero under test and resolves post-mount in browsers; the undefined/zero-width guard is unreachable in both */
    if (rect === undefined || rect.width === 0) return current
    const raw = clampFinite((clientX - rect.left) / rect.width, 0, 1)
    const fraction = isRtl(trackRef.current) ? 1 - raw : raw
    return loBound + fraction * (hiBound - loBound)
  }

  // Resolve the next value for a keyboard key, or null for an unhandled key.
  const keyValue = (key: string): number | null => sliderKeyValue(key, current, loBound, hiBound, safeStep)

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
      data-lq-contrast={contrast?.level}
      style={{ "--lq-slider-fraction": fraction } as CSSProperties}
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
        if (disabled || e.button !== 0 || activePointer.current !== null) return
        activePointer.current = { id: e.pointerId, target: e.currentTarget }
        // Re-sync the emit dedupe to the value at drag start so the first
        // jump-to-pointer still fires when it differs (A8).
        lastEmitted.current = current
        // A pointer gesture takes over any live keyboard glide: cancel its pending
        // deflate and clear the burst so the timer can't release mid-drag.
        window.clearTimeout(keyGlide.current.timer)
        keyGlide.current.bursting = false
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
        emitEditing(true)
        lens?.grab() // press = grow the thumb into the magnifier in place
        commit(valueAt(e.clientX)) // jump-to-pointer
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        if (disabled) return // Shape-W: every handler hard-suppresses when disabled
        if (activePointer.current?.id !== e.pointerId || activePointer.current === null || e.buttons === 0) return
        commit(valueAt(e.clientX)) // lens follows the pointer (dragging → follow)
      }}
      onPointerUp={(e) => endPointer(e.pointerId)}
      onPointerCancel={(e) => endPointer(e.pointerId)}
      onLostPointerCapture={(e) => endPointer(e.pointerId)}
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
