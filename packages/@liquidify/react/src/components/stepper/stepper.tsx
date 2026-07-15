"use client"

/**
 * Stepper — the discrete-step value control of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Stepper(value:in:step:)`. A single horizontal
 * glass capsule (`GlassPrimitive material="regular"`) hosts two equal-width
 * segments (decrement `−` / increment `+`) split by a hairline divider. The
 * root is a focusable `<div role="spinbutton">` carrying the accessible value
 * attributes and keyboard handler. The capsule is the **only** glass element;
 * the root draws no glass of its own.
 *
 * `StepperProps` is a **discriminated union** (charter `docs/api-conventions.md`
 * §6 rule 2 / §4 migration notes): {@link StepperValueProps} (the SwiftUI
 * `Stepper(value:in:step:label:)` family — a controlled-numeric triad,
 * ADR-0015) vs {@link StepperCallbackProps} (the SwiftUI
 * `Stepper(_:onIncrement:onDecrement:)` family — no value binding). There is
 * **no** `variant` prop selecting between them: per charter §6, `variant` names
 * only an Apple presentation *style*, never a behavioural mode. The active mode
 * is instead **inferred** from which props are supplied — callback mode is
 * selected when `onIncrement` / `onDecrement` is present — and each arm types
 * the opposite mode's props `never`, so a props object combining both modes is
 * a compile-time error, not a runtime ambiguity.
 *
 * @remarks
 * Spec: LQ-713. Geometry, colour, and interaction resolve entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no
 * raw units live in source (ADR-0003). The glass material is fixed to `regular`
 * (the frosted pill), not a consumer knob. No tint axis (demo renders an
 * untinted capsule).
 *
 * @example
 * ```tsx
 * <Stepper aria-label="Quantity" min={0} max={10} defaultValue={3} onChange={setQty} />
 * ```
 *
 * @example
 * ```tsx
 * // Callback-only mode — inferred from onIncrement/onDecrement, no `variant`.
 * <Stepper aria-label="Volume" onIncrement={raise} onDecrement={lower} />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import {
  type AriaAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useId,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { clampFinite, coerceFinite } from "../../shared/finite"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import "../../styles.css"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props shared by both {@link StepperValueProps} and {@link StepperCallbackProps}
 * — every axis that means the same thing regardless of mode.
 */
interface StepperCommonProps
  extends ControlProps<HTMLDivElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-valuetext"> {
  /**
   * Optional visible label content, rendered next to the capsule in a row —
   * the SwiftUI `label:` closure / `init(_ titleKey:)` analogue
   * (`<Stepper aria-label="Quantity">Quantity</Stepper>`). The accessible name
   * is **not** sourced from here; supply `aria-label` / `aria-labelledby` for
   * the screen-reader name (the segment buttons derive theirs from it).
   *
   * children role: `label`.
   */
  readonly children?: ReactNode

  /**
   * Per-instance typography override for the visible label, forwarded to the
   * internal {@link Text} (ADR-0028). Token-backed axes only (`variant`,
   * `weight`, `color`, `tint`, `tracking`, …); the HIG default is
   * `variant="body"` / `color="primary"`. Applies only when {@link StepperCommonProps.children}
   * is a string/number — a label element the consumer passes is rendered as-is.
   */
  readonly labelProps?: LabelProps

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
 * Stepper in **value mode** — the SwiftUI `Stepper(value:in:step:label:)`
 * family. The controlled-numeric triad (ADR-0015) drives the displayed value;
 * `onIncrement` / `onDecrement` are absent (typed `never`) — mixing a value
 * binding with the callback-mode props is a compile error (charter §6).
 */
export interface StepperValueProps extends StepperCommonProps {
  /**
   * Controlled value. Passing this switches Stepper to controlled mode: the
   * rendered value always reflects this (clamped) and the consumer owns it
   * via {@link StepperValueProps.onChange}.
   */
  readonly value?: number

  /**
   * Uncontrolled seed for the internal value (ignored once
   * {@link StepperValueProps.value} is supplied). Clamped into `[min, max]`.
   *
   * @defaultValue `min` (when bounded), else `0`
   */
  readonly defaultValue?: number

  /**
   * Fires with the next clamped value whenever the value changes. Called in
   * both controlled and uncontrolled modes.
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
   * Increment / decrement magnitude. A zero, `NaN`, non-finite, or negative
   * `step` coerces to the default `1` (a negative `step` no longer reverses
   * direction).
   *
   * @defaultValue `1`
   */
  readonly step?: number

  /** Not on the value branch — callback-only mode is mutually exclusive with a value binding (charter §6). */
  readonly onIncrement?: never

  /** See {@link StepperValueProps.onIncrement}. */
  readonly onDecrement?: never
}

/**
 * Stepper in **callback mode** — the SwiftUI `Stepper(_:onIncrement:onDecrement:)`
 * family. No value binding exists (typed `never`); both segments are always
 * active and pressing one fires the corresponding callback only.
 */
export interface StepperCallbackProps extends StepperCommonProps {
  /** Absent in callback mode — no value binding exists. */
  readonly value?: never
  /** Absent in callback mode — no value binding exists. */
  readonly defaultValue?: never
  /** Absent in callback mode — no value binding exists. */
  readonly onChange?: never
  /** Absent in callback mode — there is no range to bound. */
  readonly min?: never
  /** Absent in callback mode — there is no range to bound. */
  readonly max?: never
  /** Absent in callback mode — there is no value to step. */
  readonly step?: never

  /** Fires on each `+` press. */
  readonly onIncrement?: () => void

  /** Fires on each `−` press. */
  readonly onDecrement?: () => void
}

/**
 * Props for the {@link Stepper} component — a discriminated union (charter
 * `docs/api-conventions.md` §6 rule 2): {@link StepperValueProps} (value mode,
 * the default) or {@link StepperCallbackProps} (callback mode, inferred when
 * `onIncrement` / `onDecrement` is supplied). There is no `variant` prop.
 */
export type StepperProps = StepperValueProps | StepperCallbackProps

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
 * - `ref` targets the `role="spinbutton"` root (`HTMLDivElement`), not the
 *   glass capsule (charter §4).
 *
 * @example
 * ```tsx
 * <Stepper aria-label="Quantity" min={0} max={10} defaultValue={3} onChange={setQty} />
 * ```
 */
export const Stepper = ({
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
  // Callback mode is INFERRED, never a discriminant prop (charter §6): present
  // when either callback fires. The opposite arm's `never` typing keeps a
  // props object that also supplies a value binding a compile-time error, so
  // this runtime check never has to disambiguate an illegal combination.
  const isCallback = onIncrement !== undefined || onDecrement !== undefined

  // Derive effective bounds: undefined OR non-finite (NaN/±Infinity) = unbounded
  // (±Infinity sentinel for math); swap inverted finite bounds; reject a
  // non-positive/NaN/non-finite step (preserve the documented default of 1) so
  // a negative step can no longer reverse direction and a non-finite value
  // never reaches aria-valuenow (A9).
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1
  const loRaw = coerceFinite(min, -Infinity)
  const hiRaw = coerceFinite(max, Infinity)
  const lo = Math.min(loRaw, hiRaw)
  const hi = Math.max(loRaw, hiRaw)
  const loFallback = lo === -Infinity ? 0 : lo

  // Uncontrolled seed — coerced finite, then clamped to [lo, hi].
  const seed = clampFinite(defaultValue !== undefined ? coerceFinite(defaultValue, 0) : coerceFinite(min, 0), lo, hi)

  // The shared controlled/uncontrolled state machine (audit §6.1): mode is
  // `value !== undefined`, `defaultValue` seeds once, a post-mount mode switch
  // warns in dev, and StrictMode/SSR are handled for free. `shouldNotify`
  // compares the requested value against the COERCED (not clamped) previous
  // value: a NaN controlled `value` coerces to a finite fallback so it can no
  // longer defeat the no-op guard (A9), while a genuinely out-of-bounds finite
  // controlled `value` (e.g. 15 against max 10) stays unclamped here so the
  // first press still reconciles it once (A8) — `commit` below clamps the
  // *request*, not this comparison target.
  const [stepperValue, setStepperValue] = useControllableState<number>({
    value,
    defaultValue: seed,
    onChange,
    shouldNotify: (next, previous) => !Object.is(next, coerceFinite(previous, loFallback)),
    componentName: "Stepper",
    propName: "value",
  })

  const current = isCallback ? 0 : clampFinite(coerceFinite(stepperValue, loFallback), lo, hi)

  const atMin = !isCallback && current <= lo && lo !== -Infinity
  const atMax = !isCallback && current >= hi && hi !== Infinity

  // The ref forwarder pattern — merges forwardedRef with rootRef logic.
  const setRef = (node: HTMLDivElement | null): void => {
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLDivElement | null }).current = node
    }
  }

  // ONE commit path for both pointer and keyboard presses (fixes the audit §7
  // duplicate-commit-path finding): every request is clamped into [lo, hi] and
  // handed to the shared state machine, which alone decides accept/reject —
  // pointer and keyboard can no longer diverge on the no-op guard.
  const commit = (rawNext: number): void => {
    setStepperValue(clampFinite(rawNext, lo, hi))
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
        // Resolve against the COERCED-FINITE bound, not the raw prop: a no-op
        // when unbounded (undefined/NaN/±Infinity) rather than jumping to
        // ±Infinity (A9).
        if (lo !== -Infinity) next = lo
        break
      case "End":
        if (hi !== Infinity) next = hi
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
    commit(next)
  }

  // Value-mode ARIA attributes.
  const valueAttrs = !isCallback
    ? {
        "aria-valuenow": current,
        "aria-valuemin": lo === -Infinity ? undefined : lo,
        "aria-valuemax": hi === Infinity ? undefined : hi,
        "aria-valuetext": ariaValueText,
      }
    : {}

  // Segment accessible names (audit §6.10): with `aria-label` the segment name
  // is the iOS literal "<label>, Decrement" / "<label>, Increment" (unchanged).
  // With ONLY `aria-labelledby` (no `aria-label`), the segment instead chains
  // `aria-labelledby` to the root's labelled element PLUS a local
  // visually-hidden "Decrement"/"Increment" suffix node — never a malformed
  // leading-comma string built from an empty label. `aria-labelledby` always
  // wins over `aria-label` per the HTML accessible-name algorithm, so it is
  // omitted whenever `aria-label` is present.
  const reactId = useId()
  const decSuffixId = `${reactId}-dec`
  const incSuffixId = `${reactId}-inc`
  const decLabelledby =
    ariaLabel === undefined
      ? [ariaLabelledby, decSuffixId].filter((v): v is string => v !== undefined).join(" ")
      : undefined
  const incLabelledby =
    ariaLabel === undefined
      ? [ariaLabelledby, incSuffixId].filter((v): v is string => v !== undefined).join(" ")
      : undefined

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
          aria-label={ariaLabel !== undefined ? `${ariaLabel}, Decrement` : undefined}
          aria-labelledby={decLabelledby}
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
          <span id={decSuffixId} className="lq-stepper-visually-hidden">
            Decrement
          </span>
        </button>
        <div aria-hidden="true" className="lq-stepper-divider" />
        <button
          type="button"
          tabIndex={-1}
          aria-label={ariaLabel !== undefined ? `${ariaLabel}, Increment` : undefined}
          aria-labelledby={incLabelledby}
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
          <span id={incSuffixId} className="lq-stepper-visually-hidden">
            Increment
          </span>
        </button>
      </GlassPrimitive>
    </div>
  )
}
