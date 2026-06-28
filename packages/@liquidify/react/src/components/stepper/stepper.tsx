"use client"

/**
 * Stepper — the discrete-step value control of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Stepper(value:in:step:)` with Liquid Glass
 * fidelity. A single horizontal glass capsule (`GlassPrimitive material="regular"`)
 * hosts two equal-width segments (decrement `−` / increment `+`) split by a
 * hairline divider. The root is a focusable `<div role="spinbutton">` carrying
 * the accessible value attributes and keyboard handler. The capsule is the
 * **only** glass element; the root draws no glass of its own.
 *
 * Two variants map the two SwiftUI Stepper init families:
 * - `"value"` (default): value-bound form — controlled-numeric triad (ADR-0015),
 *   clamped to `[min, max]`, at-bound segment dimming.
 * - `"callback"`: callback-only form — no value binding; both segments always
 *   active; presses fire `onIncrement` / `onDecrement`.
 *
 * @remarks
 * Spec: LQ-713. Geometry, colour, and interaction resolve entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no
 * raw units live in source (ADR-0003). The glass material is fixed to `regular`
 * (the frosted frosted pill), not a consumer knob. No tint axis (demo renders
 * an untinted capsule).
 *
 * @example
 * ```tsx
 * <Stepper aria-label="Quantity" min={0} max={10} defaultValue={3} onChange={setQty} />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import {
  type AriaAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useState,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { clampFinite, coerceFinite } from "../../shared/finite"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import "../../styles.css"

export type { ControlProps } from "../../liquid-component-props"

/**
 * The initialiser-family discriminant for {@link Stepper}.
 *
 * - `"value"` — value-bound form: the controlled-numeric triad drives the
 *   displayed value and the segment dim/active state (default).
 * - `"callback"` — callback-only form: no value binding; `onIncrement` /
 *   `onDecrement` fire on each press; both segments are always active.
 */
export type StepperVariant = "value" | "callback"

/**
 * Props for the {@link Stepper} component.
 *
 * Extends {@link ControlProps} — the tint-free interactive-control base —
 * so the surface (`className`), the forwarded `ref`, and `asChild` are
 * inherited. As a control Stepper exposes **no** `material` / `perf` (the
 * capsule material is the fixed engine detail `regular`) and **no** `size`
 * (Apple ships one iOS stepper geometry, ADR-0023). No `tint` — the demo
 * renders an untinted capsule (ADR-0024).
 */
export interface StepperProps
  extends ControlProps,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-valuetext"> {
  /**
   * Variant — `"value"` (default) or `"callback"`.
   *
   * @defaultValue `"value"`
   */
  readonly variant?: StepperVariant

  /**
   * Controlled value (value mode). Passing this switches Stepper to controlled
   * mode: the rendered value always reflects this (clamped) and the consumer
   * owns it via {@link StepperProps.onChange}.
   */
  readonly value?: number

  /**
   * Uncontrolled seed for the internal value (ignored once
   * {@link StepperProps.value} is supplied). Clamped into `[min, max]`.
   *
   * @defaultValue `min` (when bounded), else `0`
   */
  readonly defaultValue?: number

  /**
   * Fires with the next clamped value whenever the value changes (value mode).
   * Called in both controlled and uncontrolled modes.
   */
  readonly onChange?: (next: number) => void

  /**
   * Lower bound of the value range.
   *
   * @defaultValue `undefined` (unbounded)
   */
  readonly min?: number

  /**
   * Upper bound of the value range.
   *
   * @defaultValue `undefined` (unbounded)
   */
  readonly max?: number

  /**
   * Increment / decrement magnitude.
   *
   * @defaultValue `1`
   */
  readonly step?: number

  /**
   * Optional visible label content, rendered next to the capsule in a row —
   * the SwiftUI `label:` closure / `init(_ titleKey:)` analogue
   * (`<Stepper aria-label="Quantity">Quantity</Stepper>`). The accessible name
   * is **not** sourced from here; supply `aria-label` / `aria-labelledby` for
   * the screen-reader name (the segment buttons derive theirs from it).
   */
  readonly children?: ReactNode

  /**
   * Per-instance typography override for the visible label, forwarded to the
   * internal {@link Text} (ADR-0028). Token-backed axes only (`variant`,
   * `weight`, `color`, `tint`, `tracking`, …); the HIG default is
   * `variant="body"` / `color="primary"`. Applies only when {@link StepperProps.children}
   * is a string/number — a label element the consumer passes is rendered as-is.
   */
  readonly labelProps?: LabelProps

  /**
   * Fires on each `+` press in callback-only mode.
   */
  readonly onIncrement?: () => void

  /**
   * Fires on each `−` press in callback-only mode.
   */
  readonly onDecrement?: () => void

  /**
   * Fires `true` on segment `pointerdown`, `false` on `pointerup` /
   * `pointercancel` — the SwiftUI `onEditingChanged` analogue.
   */
  readonly onEditingChanged?: (editing: boolean) => void

  /**
   * When `true`, both segments are inert; `aria-disabled` + `data-disabled` on
   * the root; `disabled` on each segment button; `tabIndex={-1}` on the root.
   */
  readonly disabled?: boolean
}

/**
 * Stepper — the glass discrete-step control of `\@liquidify/react`.
 *
 * Renders a plain `<div role="spinbutton">` root (the geometry and keyboard
 * target — NOT a glass surface) wrapping a single
 * `GlassPrimitive material="regular"` capsule that holds both segments and the
 * hairline divider. The root draws no glass of its own.
 *
 * @param props - See {@link StepperProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). The data-* attributes drive CSS selectors;
 *   no raw units or inline styles in component source.
 * - No tint axis — the demo renders an untinted frosted capsule.
 *
 * @example
 * ```tsx
 * <Stepper aria-label="Quantity" min={0} max={10} defaultValue={3} onChange={setQty} />
 * ```
 */
export const Stepper = ({
  variant = "value",
  value,
  defaultValue,
  onChange,
  min,
  max,
  step = 1,
  children,
  labelProps,
  onIncrement,
  onDecrement,
  onEditingChanged,
  disabled = false,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-valuetext": ariaValueText,
}: StepperProps): ReactElement => {
  const isCallback = variant === "callback"

  // Derive effective bounds: undefined OR non-finite (NaN/±Infinity) = unbounded
  // (±Infinity sentinel for math); swap inverted finite bounds; reject a NaN/0/
  // non-finite step (preserve the documented default of 1) so a non-finite value
  // never reaches aria-valuenow and PageUp's step×10 cannot blow up (A9).
  const safeStep = Number.isFinite(step) && step !== 0 ? step : 1
  const loRaw = coerceFinite(min, -Infinity)
  const hiRaw = coerceFinite(max, Infinity)
  const lo = Math.min(loRaw, hiRaw)
  const hi = Math.max(loRaw, hiRaw)

  // Uncontrolled seed — coerced finite, then clamped to [lo, hi]
  const seed = clampFinite(defaultValue !== undefined ? coerceFinite(defaultValue, 0) : coerceFinite(min, 0), lo, hi)

  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(seed)

  // The resolved current value, coerced finite then clamped (never NaN/±Infinity)
  const resolved = isControlled ? coerceFinite(value, lo === -Infinity ? 0 : lo) : internalValue
  const current = isCallback ? seed : clampFinite(resolved, lo, hi)

  const atMin = !isCallback && current <= lo && lo !== -Infinity
  const atMax = !isCallback && current >= hi && hi !== Infinity

  // Derive accessible label string for segment buttons (the iOS a11y literal)
  const accessibleLabel = ariaLabel ?? ""

  // The ref forwarder pattern — merges forwardedRef with rootRef logic
  const setRef = (node: HTMLDivElement | null): void => {
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  // True when a controlled `value` sits outside [lo, hi] — then a press toward
  // the bound must still emit the clamped value once so the parent can reconcile,
  // even though `clamped === current` (A8).
  const valueOutOfBounds = isControlled && value !== undefined && value !== current

  const commit = (next: number): void => {
    const clamped = clampFinite(next, lo, hi)
    // No-op only when the value is genuinely unchanged AND in range.
    if (clamped === current && !valueOutOfBounds) return
    if (!isControlled) setInternalValue(clamped)
    onChange?.(clamped)
  }

  const handleIncrement = (): void => {
    if (disabled) return
    if (isCallback) {
      onIncrement?.()
      return
    }
    commit(current + safeStep)
  }

  const handleDecrement = (): void => {
    if (disabled) return
    if (isCallback) {
      onDecrement?.()
      return
    }
    commit(current - safeStep)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (disabled || isCallback) return
    let next: number | null = null
    switch (e.key) {
      case "ArrowUp":
        next = current + safeStep
        break
      case "ArrowDown":
        next = current - safeStep
        break
      case "Home":
        if (min !== undefined) next = min
        break
      case "End":
        if (max !== undefined) next = max
        break
      case "PageUp":
        next = current + safeStep * 10
        break
      case "PageDown":
        next = current - safeStep * 10
        break
      default:
        return
    }
    if (next === null) return
    e.preventDefault()
    // Only fire on a real change — except a controlled out-of-bounds value, which
    // emits the clamped value once so the parent can reconcile (A8).
    const clamped = clampFinite(next, lo, hi)
    if (clamped === current && !valueOutOfBounds) return
    if (!isControlled) setInternalValue(clamped)
    onChange?.(clamped)
  }

  // Value-mode ARIA attributes
  const valueAttrs = !isCallback
    ? {
        "aria-valuenow": current,
        "aria-valuemin": lo === -Infinity ? undefined : lo,
        "aria-valuemax": hi === Infinity ? undefined : hi,
        "aria-valuetext": ariaValueText,
      }
    : {}

  return (
    <div
      ref={setRef}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      data-state="idle"
      data-disabled={disabled || undefined}
      data-at-min={atMin || undefined}
      data-at-max={atMax || undefined}
      className={["lq-stepper", className].filter(Boolean).join(" ")}
      onKeyDown={handleKeyDown}
      {...valueAttrs}
    >
      <TextLabel className="lq-stepper-label" variant="body" color="primary" {...labelProps}>
        {children}
      </TextLabel>
      <GlassPrimitive
        as="span"
        material="regular"
        shape="pill"
        className="lq-stepper-capsule"
        // Idle interactive control → ground on the tighter "idle" elevation
        // (--lq-shadow-interactive-idle → ambient-1) instead of the engine
        // default (ambient-2). Overrides only the elevation arm; specular/rim
        // stay. var() value → ADR-0003 clean.
        style={{ "--lq-glass-elevation": "var(--lq-shadow-interactive-idle)" } as CSSProperties}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${accessibleLabel}, Decrement`}
          aria-disabled={atMin || undefined}
          data-at-min={atMin || undefined}
          disabled={disabled || undefined}
          className="lq-stepper-segment lq-stepper-dec"
          onClick={handleDecrement}
          onPointerDown={() => onEditingChanged?.(true)}
          onPointerUp={() => onEditingChanged?.(false)}
          onPointerCancel={() => onEditingChanged?.(false)}
        >
          <span aria-hidden="true" className="lq-stepper-glyph">
            −
          </span>
        </button>
        <div aria-hidden="true" className="lq-stepper-divider" />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${accessibleLabel}, Increment`}
          aria-disabled={atMax || undefined}
          data-at-max={atMax || undefined}
          disabled={disabled || undefined}
          className="lq-stepper-segment lq-stepper-inc"
          onClick={handleIncrement}
          onPointerDown={() => onEditingChanged?.(true)}
          onPointerUp={() => onEditingChanged?.(false)}
          onPointerCancel={() => onEditingChanged?.(false)}
        >
          <span aria-hidden="true" className="lq-stepper-glyph">
            +
          </span>
        </button>
      </GlassPrimitive>
    </div>
  )
}
