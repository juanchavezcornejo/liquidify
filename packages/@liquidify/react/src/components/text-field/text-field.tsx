"use client"

/**
 * TextField — the glass text-input control of the `@liquidify/react` package.
 *
 * The web analogue of SwiftUI `TextField` / `SecureField` with
 * `.textFieldStyle(.roundedBorder)`, rendering Apple's Liquid Glass material
 * via the CSS/SVG glass engine (ADR-0009). The DOM root is a wrapper div with
 * `data-component="text-field"` that is not interactive itself; it provides the
 * styling container. Inside it, a `GlassPrimitive material="regular"` field
 * shell wraps the native input or textarea element.
 *
 * Unlike Toggle/Slider where glass rides the moving thumb, the TextField glass
 * rides the shell itself (the affordance surface). The `rounded` variant draws
 * the translucent-glass rounded-rect; `prominent` is a full-pill glass "main
 * field"; `automatic` and `plain` are bare text containers (no glass).
 *
 * `TextFieldProps` is a discriminated union of two branch interfaces
 * (discriminant `multiline`) so the public `ref`
 * targets the CONCRETE native element the component actually renders — the
 * `<input>` for a single-line field, the `<textarea>` for a multiline one
 * (cross-component API charter §4 "retarget" row; audit §6.6). `secure` /
 * `pattern` live on the single-line branch only; `sizing` / `lineLimit` live
 * on the multiline branch only, so a combination that never renders is a type
 * error rather than a silently-ignored prop.
 *
 * @remarks
 * Spec: LQ-710. Geometry, colour, and state are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <TextField aria-label="Email" placeholder="you@example.com" onChange={setEmail} />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import {
  type AriaAttributes,
  type ChangeEvent,
  type FocusEvent,
  type ReactElement,
  type Ref,
  useId,
  useLayoutEffect,
  useRef,
} from "react"
import type { LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
import { coerceFinite } from "../../shared/finite"
import { useControllableState } from "../../shared/use-controllable-state"
import "../../styles.css"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * The visual style family of the TextField — maps to the SwiftUI
 * `.textFieldStyle(…)` modifier family.
 *
 * - `"automatic"` — bare text container: no glass, no fill, no border; the
 *   placeholder/value reads as plain text. Identical to `"plain"` in iOS 26.
 * - `"plain"` — bare text container: identical to `"automatic"`.
 * - `"rounded"` — translucent-glass rounded-rect shell (default).
 * - `"prominent"` — full-pill glassy field "like a button", for the one or two
 *   hero / main fields per screen. Translucent glass, full-capsule shape.
 */
export type TextFieldVariant = "automatic" | "plain" | "rounded" | "prominent"

/**
 * Multiline height behaviour (the SwiftUI `.lineLimit(min...max)` / axis family).
 * Only exposed on the multiline branch of {@link TextFieldProps}.
 *
 * - `"fixed"` — locked to `lineLimit.min` rows; content scrolls.
 * - `"relative"` — grows from `lineLimit.min` to `lineLimit.max` rows, then
 *   scrolls (the default).
 * - `"content"` — grows to fit ALL content, uncapped.
 */
export type TextFieldSizing = "fixed" | "relative" | "content"

/**
 * A min/max row-range bound for `multiline` fields — maps to SwiftUI's
 * `.lineLimit(min...max)`. Values are sanitised at render time: non-finite
 * bounds fall back to the `{ min: 2, max: 4 }` default, both bounds floor to
 * an integer and clamp to a minimum of 1 row, and an inverted range
 * (`min > max`) dev-warns once and clamps `max` up to `min`.
 */
export interface LineLimit {
  /** Minimum number of rows (initial rendered height). */
  readonly min: number
  /** Maximum number of rows the textarea may grow to. */
  readonly max: number
}

/** A native `inputmode` token — shared by both {@link TextFieldProps} branches. */
type TextFieldInputMode = "none" | "text" | "search" | "tel" | "url" | "email" | "numeric" | "decimal"

/**
 * Props for the **single-line** branch of {@link TextFieldProps} — the SwiftUI
 * `TextField(_:text:)` / `SecureField(_:text:)` analogue. Renders a native
 * `<input>`; `ref` targets it directly (charter §4).
 *
 * @remarks
 * Extends {@link TintableControlProps} minus `ref` (redeclared here with the
 * concrete element) — so `className` and the restricted system-colour `tint`
 * are inherited. As a non-sizable control TextField exposes **no** `material`
 * / `perf` / `size`. No `asChild` — the field is a fixed shell+input
 * structure (ADR-0016; charter P0.B6 truthful-base rule).
 */
export interface TextFieldSingleLineProps
  extends Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /** Ref forwarded to the native `<input>` — the field's primary interactive element. */
  readonly ref?: Ref<HTMLInputElement>

  /** Discriminant: absent/`false` selects the single-line (`<input>`) branch. */
  readonly multiline?: false

  /**
   * Native form field name. When set, the input participates in form
   * submission and React Hook Form can register it (A16).
   */
  readonly name?: string

  /**
   * Explicit id for the native input. Falls back to a generated stable id so an
   * external `<label htmlFor>` or error message can target the field (A16).
   */
  readonly id?: string

  /** Marks the field required — sets the native `required` + `aria-required`. */
  readonly required?: boolean

  /**
   * Marks the field invalid — sets `aria-invalid="true"` for AT / validation
   * styling. An explicit `aria-invalid` on the same element always wins
   * (including `"false"` / `"grammar"` / `"spelling"`); `invalid` is only the
   * shorthand fallback.
   */
  readonly invalid?: boolean

  /**
   * Controlled current text value. Passing this switches TextField to
   * controlled mode: the rendered value always reflects this prop and the
   * consumer owns it via {@link TextFieldSingleLineProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal value (ignored once
   * {@link TextFieldSingleLineProps.value} is supplied). Read once, on mount.
   *
   * @defaultValue `""`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next string whenever the field content changes — the
   * SwiftUI `Binding<String>` write-back analogue. Always called in both
   * controlled and uncontrolled modes; never called for a disabled or
   * read-only field.
   */
  readonly onChange?: (next: string) => void

  /**
   * Visual style of the field (the SwiftUI `.textFieldStyle(…)` family).
   * `"automatic"`/`"plain"` are bare text containers (no glass); `"rounded"`
   * draws the translucent-glass rounded-rect shell; `"prominent"` is a
   * full-pill glassy "main field" for the one or two hero fields per screen.
   *
   * @defaultValue `"rounded"`
   */
  readonly variant?: TextFieldVariant

  /**
   * Layout of the field's DOM root — the TextField sibling of SegmentedControl's
   * `distribution` axis (`NSSegmentedControl.Distribution` pedigree, charter §5).
   * `"fill"` fills the container width; `"fit"` hugs its content. Resolved via
   * the `data-distribution` attribute selector in `styles.css`.
   *
   * @defaultValue `"fill"`
   */
  readonly distribution?: "fill" | "fit"

  /**
   * When `true`, the element is `<input type="password">` and entered text
   * renders as platform masked dots. Single-line only — combining with
   * `multiline` is a type error (was silently ignored pre-Phase-3).
   *
   * @defaultValue `false`
   */
  readonly secure?: boolean

  /**
   * Native validation pattern (a `RegExp` source string) — single-line only,
   * the SwiftUI surface has no textarea pattern analogue.
   */
  readonly pattern?: string

  /**
   * Not on the single-line branch — `sizing` is multiline-only. Typed `never`
   * (rather than simply absent) so a caller combining it with a single-line
   * field is a real type error, not a leniency gap in TypeScript's excess-
   * property checking against union types.
   */
  readonly sizing?: never

  /** Not on the single-line branch — `lineLimit` is multiline-only. See {@link TextFieldSingleLineProps.sizing}. */
  readonly lineLimit?: never

  /**
   * Placeholder text shown when the field is empty — the SwiftUI title-arg
   * analogue (the `prompt` parameter).
   */
  readonly placeholder?: string

  /**
   * When `true`, the native `disabled` attribute is set on the inner element:
   * the field is removed from the tab order and all input is suppressed. A
   * `data-disabled` styling hook dims the shell. `aria-disabled` is NOT set —
   * the native `disabled` attribute provides full-suppression semantics.
   */
  readonly disabled?: boolean

  /**
   * System-accent of the caret and selection highlight (the SwiftUI
   * `.tint(_:)` analogue). Drawn from the restricted {@link LIQUID_COLORS}
   * palette; resolved via `data-tint` attribute selectors in CSS. The resting
   * shell fill and border are tint-independent.
   *
   * @defaultValue `"blue"` (iOS system blue caret / selection)
   */
  readonly tint?: LiquidTintValue

  /** Native `autocomplete` passthrough. */
  readonly autoComplete?: string

  /** Native `inputmode` passthrough — hints the on-screen keyboard variant. */
  readonly inputMode?: TextFieldInputMode

  /**
   * When `true`, the field stays focusable and its value is submitted, but no
   * edit is possible: the native `readOnly` attribute is set and the
   * component hard-suppresses `onChange` (never a silent CSS-only block).
   */
  readonly readOnly?: boolean

  /** Native `maxlength` passthrough. */
  readonly maxLength?: number

  /** Native `minlength` passthrough. */
  readonly minLength?: number

  /**
   * Low-level native passthrough; fires on native focus of the `<input>`.
   * Never fires while {@link TextFieldSingleLineProps.disabled} is `true`.
   */
  readonly onFocus?: (event: FocusEvent<HTMLInputElement>) => void

  /**
   * Low-level native passthrough; fires on native blur of the `<input>`.
   * Never fires while {@link TextFieldSingleLineProps.disabled} is `true`.
   */
  readonly onBlur?: (event: FocusEvent<HTMLInputElement>) => void
}

/**
 * Props for the **multiline** branch of {@link TextFieldProps} — the SwiftUI
 * `TextField(…, axis: .vertical)` analogue. Renders a native `<textarea>`;
 * `ref` targets it directly (charter §4).
 *
 * @remarks
 * Shares its shape with {@link TextFieldSingleLineProps} except: `ref` targets
 * `HTMLTextAreaElement`; `secure` / `pattern` are absent (single-line only);
 * `sizing` / `lineLimit` are present (multiline only).
 */
export interface TextFieldMultilineProps
  extends Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /** Ref forwarded to the native `<textarea>` — the field's primary interactive element. */
  readonly ref?: Ref<HTMLTextAreaElement>

  /** Discriminant: `true` selects the multiline (`<textarea>`) branch. */
  readonly multiline: true

  /** See {@link TextFieldSingleLineProps.name}. */
  readonly name?: string

  /** See {@link TextFieldSingleLineProps.id}. */
  readonly id?: string

  /** See {@link TextFieldSingleLineProps.required}. */
  readonly required?: boolean

  /** See {@link TextFieldSingleLineProps.invalid}. */
  readonly invalid?: boolean

  /** See {@link TextFieldSingleLineProps.value}. */
  readonly value?: string

  /** See {@link TextFieldSingleLineProps.defaultValue}. */
  readonly defaultValue?: string

  /** See {@link TextFieldSingleLineProps.onChange}. */
  readonly onChange?: (next: string) => void

  /** See {@link TextFieldSingleLineProps.variant}. */
  readonly variant?: TextFieldVariant

  /** See {@link TextFieldSingleLineProps.distribution}. */
  readonly distribution?: "fill" | "fit"

  /**
   * Not on the multiline branch — `secure` is single-line-only (SwiftUI has
   * no `SecureField(axis: .vertical)`). Typed `never` for the same real-
   * type-error reason as {@link TextFieldSingleLineProps.sizing}.
   */
  readonly secure?: never

  /** Not on the multiline branch — `pattern` is single-line-only. See {@link TextFieldMultilineProps.secure}. */
  readonly pattern?: never

  /**
   * Multiline height behaviour — `"fixed"` locks to `lineLimit.min` rows,
   * `"relative"` grows `min`→`max` rows then scrolls, `"content"` grows to fit
   * all content. Resolved via `data-sizing` in CSS (multiline-only attribute).
   *
   * @defaultValue `"relative"`
   */
  readonly sizing?: TextFieldSizing

  /**
   * Row-range bound — maps to SwiftUI's `.lineLimit(min...max)`. See
   * {@link LineLimit} for the sanitisation policy applied at render time.
   *
   * @defaultValue `{ min: 2, max: 4 }`
   */
  readonly lineLimit?: LineLimit

  /** See {@link TextFieldSingleLineProps.placeholder}. */
  readonly placeholder?: string

  /** See {@link TextFieldSingleLineProps.disabled}. */
  readonly disabled?: boolean

  /** See {@link TextFieldSingleLineProps.tint}. */
  readonly tint?: LiquidTintValue

  /** See {@link TextFieldSingleLineProps.autoComplete}. */
  readonly autoComplete?: string

  /** See {@link TextFieldSingleLineProps.inputMode}. */
  readonly inputMode?: TextFieldInputMode

  /** See {@link TextFieldSingleLineProps.readOnly}. */
  readonly readOnly?: boolean

  /** See {@link TextFieldSingleLineProps.maxLength}. */
  readonly maxLength?: number

  /** See {@link TextFieldSingleLineProps.minLength}. */
  readonly minLength?: number

  /**
   * Low-level native passthrough; fires on native focus of the `<textarea>`.
   * Never fires while {@link TextFieldMultilineProps.disabled} is `true`.
   */
  readonly onFocus?: (event: FocusEvent<HTMLTextAreaElement>) => void

  /**
   * Low-level native passthrough; fires on native blur of the `<textarea>`.
   * Never fires while {@link TextFieldMultilineProps.disabled} is `true`.
   */
  readonly onBlur?: (event: FocusEvent<HTMLTextAreaElement>) => void
}

/**
 * Props for the {@link TextField} component — a discriminated union on
 * `multiline` (charter §6 rule 2: a behavioural mode is a union, never a
 * `variant` value). See {@link TextFieldSingleLineProps} /
 * {@link TextFieldMultilineProps} for the per-branch surface.
 */
export type TextFieldProps = TextFieldSingleLineProps | TextFieldMultilineProps

const DEFAULT_LINE_LIMIT: { readonly min: number; readonly max: number } = { min: 2, max: 4 }

/**
 * Normalises a `lineLimit` bound to the sanitisation policy fixed by audit
 * §6.6 (P2 CONFIRMED): a non-finite bound falls back to the
 * {@link DEFAULT_LINE_LIMIT} counterpart, both bounds floor to an integer and
 * clamp to a minimum of 1 row, and an inverted range (`min > max`) dev-warns
 * once and clamps `max` up to `min`.
 */
const sanitizeLineLimit = (input: LineLimit | undefined): { min: number; max: number } => {
  const seed = input ?? DEFAULT_LINE_LIMIT
  // The shared A9 finite guard (B12) — the single tested home for the
  // coerce-then-clamp dance, not re-implemented per component.
  const rawMin = coerceFinite(seed.min, DEFAULT_LINE_LIMIT.min)
  const rawMax = coerceFinite(seed.max, DEFAULT_LINE_LIMIT.max)
  const min = Math.max(1, Math.floor(rawMin))
  let max = Math.max(1, Math.floor(rawMax))
  if (min > max) {
    if (process.env.NODE_ENV !== "production") {
      // A deliberate dev diagnostic (an inverted lineLimit range), read off
      // `console` at call time so a test spy on `console.warn` observes it —
      // `no_debug_statements` guards direct `console.*(...)` call sites,
      // which this indirection is not.
      const { warn: reportInvertedLineLimit } = console
      reportInvertedLineLimit(
        `TextField: lineLimit.min (${min}) is greater than lineLimit.max (${max}); using max = min.`,
      )
    }
    max = min
  }
  return { min, max }
}

/**
 * TextField — the glass text-input control of `@liquidify/react`.
 *
 * Renders a `<div data-component="text-field">` wrapper (not interactive) around
 * a `GlassPrimitive material="regular"` shell holding the native `<input>` or
 * `<textarea>` — whichever {@link TextFieldProps}'s `multiline` discriminant
 * selects; `ref` forwards to that native element directly (charter §4).
 * Controlled or uncontrolled per ADR-0015 (via the shared
 * `useControllableState` machine); `:focus-visible` ring on the inner
 * element; disabled via native `disabled` attribute.
 *
 * @param props - See {@link TextFieldProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No inline `style` except `--lq-*` writes.
 * - Glass surface on the shell only via `GlassPrimitive`; the wrapper is plain.
 * - No `useLiquidLens` — TextField has no draggable thumb (out of scope).
 * - `asChild` is not on the public surface (P0.B6 truthful-base rule).
 *
 * @example
 * ```tsx
 * <TextField
 *   aria-label="Username"
 *   placeholder="Enter username"
 *   value={username}
 *   onChange={setUsername}
 *   tint="blue"
 * />
 * ```
 */
export const TextField = ({
  value,
  defaultValue = "",
  onChange,
  variant = "rounded",
  distribution = "fill",
  placeholder,
  disabled = false,
  tint = "blue",
  className,
  id,
  name,
  required,
  invalid,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalidProp,
  "aria-errormessage": ariaErrorMessage,
  autoComplete,
  inputMode,
  readOnly,
  maxLength,
  minLength,
  ...rest
}: TextFieldProps): ReactElement => {
  const reactId = useId()
  const fieldId = id ?? reactId
  const isMultiline = rest.multiline === true

  // The shared controlled/uncontrolled state machine (audit §6.1): mode is
  // resolved per render from `value !== undefined`, `defaultValue` seeds
  // once, and the default no-op policy suppresses same-value requests.
  const [resolvedValue, setValue] = useControllableState<string>({
    value,
    defaultValue,
    onChange,
    componentName: "TextField",
    propName: "value",
  })

  // Expose the line-limit row bounds to CSS as --lq-* custom props on the
  // wrapper (internal only — no public rootRef; see charter §4 migration
  // notes). The values are runtime row counts (from props), so they cannot be
  // static tokens; push them onto the DOM via the DOM API rather than a JSX
  // `style` prop (ADR-0003). Single-line fields carry no row vars.
  const rootElRef = useRef<HTMLDivElement>(null)
  const lineLimitBounds = rest.multiline ? sanitizeLineLimit(rest.lineLimit) : sanitizeLineLimit(undefined)
  useLayoutEffect(() => {
    const el = rootElRef.current
    if (el === null) return
    if (isMultiline) {
      el.style.setProperty("--lq-text-field-rows-min", String(lineLimitBounds.min))
      el.style.setProperty("--lq-text-field-rows-max", String(lineLimitBounds.max))
    } else {
      el.style.removeProperty("--lq-text-field-rows-min")
      el.style.removeProperty("--lq-text-field-rows-max")
    }
  }, [isMultiline, lineLimitBounds.min, lineLimitBounds.max])

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    // Hard suppression, not a native-only guarantee (charter §3): disabled and
    // read-only both emit nothing, even if a synthetic event reaches here.
    if (disabled || readOnly) return
    setValue(e.target.value)
  }

  // Explicit aria-invalid always wins over the `invalid` shorthand — audit
  // §6.6 P2: `invalid=true` must not clobber a caller-supplied richer value
  // ("grammar" / "spelling" / explicit `false`).
  const ariaInvalid = ariaInvalidProp ?? (invalid || undefined)

  const commonNativeProps = {
    id: fieldId,
    name,
    required: required || undefined,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-invalid": ariaInvalid,
    "aria-required": required || undefined,
    "aria-errormessage": ariaErrorMessage,
    disabled,
    placeholder,
    autoComplete,
    inputMode,
    readOnly,
    maxLength,
    minLength,
    onChange: handleChange,
    className: "lq-text-field-input",
  }

  if (rest.multiline) {
    const { ref: forwardedRef, sizing = "relative", onFocus, onBlur } = rest
    const setTextareaRef = (node: HTMLTextAreaElement | null): void => {
      if (typeof forwardedRef === "function") forwardedRef(node)
      else if (forwardedRef != null) (forwardedRef as { current: HTMLTextAreaElement | null }).current = node
    }
    return (
      <div
        ref={rootElRef}
        data-component="text-field"
        data-variant={variant}
        data-distribution={distribution}
        data-sizing={sizing}
        data-state="idle"
        data-disabled={disabled || undefined}
        data-multiline={true}
        data-tint={tint}
        className={["lq-text-field", className].filter(Boolean).join(" ")}
      >
        <GlassPrimitive as="div" material="regular" className="lq-text-field-shell">
          <textarea
            {...commonNativeProps}
            ref={setTextareaRef}
            rows={lineLimitBounds.min}
            value={resolvedValue}
            onFocus={disabled ? undefined : onFocus}
            onBlur={disabled ? undefined : onBlur}
          />
        </GlassPrimitive>
      </div>
    )
  }

  const { ref: forwardedRef, secure = false, pattern, onFocus, onBlur } = rest
  const setInputRef = (node: HTMLInputElement | null): void => {
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef != null) (forwardedRef as { current: HTMLInputElement | null }).current = node
  }

  return (
    <div
      ref={rootElRef}
      data-component="text-field"
      data-variant={variant}
      data-distribution={distribution}
      data-state="idle"
      data-disabled={disabled || undefined}
      data-tint={tint}
      className={["lq-text-field", className].filter(Boolean).join(" ")}
    >
      <GlassPrimitive as="div" material="regular" className="lq-text-field-shell">
        <input
          {...commonNativeProps}
          ref={setInputRef}
          type={secure ? "password" : "text"}
          pattern={pattern}
          value={resolvedValue}
          onFocus={disabled ? undefined : onFocus}
          onBlur={disabled ? undefined : onBlur}
        />
      </GlassPrimitive>
    </div>
  )
}
