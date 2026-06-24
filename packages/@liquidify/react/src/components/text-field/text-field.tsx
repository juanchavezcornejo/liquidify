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
  type ReactElement,
  type Ref,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import type { LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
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
 * Only affects `multiline` fields; ignored for single-line.
 *
 * - `"fixed"` — locked to `lineLimit.min` rows; content scrolls.
 * - `"relative"` — grows from `lineLimit.min` to `lineLimit.max` rows, then
 *   scrolls (the default).
 * - `"content"` — grows to fit ALL content, uncapped.
 */
export type TextFieldSizing = "fixed" | "relative" | "content"

/**
 * A min/max row-range bound for `multiline` fields — maps to SwiftUI's
 * `.lineLimit(min...max)`.
 */
export interface LineLimit {
  /** Minimum number of rows (initial rendered height). */
  readonly min: number
  /** Maximum number of rows the textarea may grow to. */
  readonly max: number
}

/**
 * Props for the {@link TextField} component.
 *
 * Extends {@link TintableControlProps} — the tintable interactive-control base —
 * so the surface (`className`), the forwarded `ref`, `asChild`, and the
 * restricted system-colour `tint` are inherited. As a non-sizable control
 * TextField exposes **no** `material` / `perf` / `size`. It adds the string-
 * bearing controlled triad (ADR-0015), the `variant`, `secure`, `multiline`,
 * `lineLimit`, `placeholder`, and `disabled` props.
 *
 * @remarks
 * No `size` axis — Apple ships a single text field geometry. Extends
 * `ControlProps` (via `TintableControlProps`), satisfying `size_sized_controls_only`.
 * The `tint` prop recolours the caret and selection highlight only; the resting
 * shell is tint-independent. `asChild` is inherited but unused (ADR-0016).
 */
export interface TextFieldProps
  extends TintableControlProps,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /**
   * Ref forwarded to the wrapper `<div>` — the component's DOM root.
   * (Narrows the `LiquidBaseProps.ref` from `HTMLElement` to `HTMLDivElement`.)
   */
  readonly ref?: Ref<HTMLDivElement>

  /**
   * Native form field name. When set, the input participates in form submission
   * and React Hook Form can register it (A16).
   */
  readonly name?: string

  /**
   * Explicit id for the native input. Falls back to a generated stable id so an
   * external `<label htmlFor>` or error message can target the field (A16).
   */
  readonly id?: string

  /** Marks the field required — sets the native `required` + `aria-required`. */
  readonly required?: boolean

  /** Marks the field invalid — sets `aria-invalid` for AT / validation styling. */
  readonly invalid?: boolean

  /**
   * Controlled current text value. Passing this switches TextField to
   * controlled mode: the rendered value always reflects this prop and the
   * consumer owns it via {@link TextFieldProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal value (ignored once
   * {@link TextFieldProps.value} is supplied).
   *
   * @defaultValue `""`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next string whenever the field content changes — the
   * SwiftUI `Binding<String>` write-back analogue. Always called in both
   * controlled and uncontrolled modes.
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
   * `distribution` axis. `"fill"` fills the container width; `"fit"` hugs its
   * content. Resolved via the `data-display` attribute selector in `styles.css`.
   *
   * @defaultValue `"fill"`
   */
  readonly display?: "fill" | "fit"

  /**
   * Multiline height behaviour — `"fixed"` locks to `lineLimit.min` rows,
   * `"relative"` grows `min`→`max` rows then scrolls, `"content"` grows to fit
   * all content. Only affects `multiline` fields. See {@link TextFieldSizing}.
   *
   * @defaultValue `"relative"`
   */
  readonly sizing?: TextFieldSizing

  /**
   * When `true`, the inner element becomes `<input type="password">` and
   * entered text renders as platform masked dots.
   *
   * @defaultValue `false`
   */
  readonly secure?: boolean

  /**
   * When `true`, the inner element is a `<textarea>` (the SwiftUI
   * `TextField(…, axis: .vertical)` analogue) that grows between
   * `lineLimit.min` and `lineLimit.max` rows.
   *
   * @defaultValue `false`
   */
  readonly multiline?: boolean

  /**
   * Row-range bound for `multiline` fields — maps to SwiftUI's
   * `.lineLimit(min...max)`. `min` sets the initial `rows` attribute;
   * `max` caps vertical growth (JS-driven via `auto` resize in v1).
   *
   * @defaultValue `{ min: 2, max: 4 }` when `multiline` is `true`
   */
  readonly lineLimit?: LineLimit

  /**
   * Placeholder text shown when the field is empty — the SwiftUI title-arg
   * analogue (the `prompt` parameter). Demo values: `"Placeholder"`,
   * `"Editable"`, `"Multiline"`.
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
}

/**
 * TextField — the glass text-input control of `@liquidify/react`.
 *
 * Renders a `<div data-component="text-field">` wrapper (not interactive) around
 * a `GlassPrimitive material="regular"` shell holding the native `<input>` or
 * `<textarea>`. The glass lives on the shell (the affordance surface), unlike
 * Toggle/Slider where glass rides the moving thumb. Controlled or uncontrolled
 * per ADR-0015; `:focus-visible` ring on the inner element; disabled via native
 * `disabled` attribute.
 *
 * @param props - See {@link TextFieldProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No inline `style` except `--lq-*` writes.
 * - Glass surface on the shell only via `GlassPrimitive`; the wrapper is plain.
 * - No `useLiquidLens` — TextField has no draggable thumb (out of scope).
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
  display = "fill",
  sizing = "relative",
  secure = false,
  multiline = false,
  lineLimit = { min: 2, max: 4 },
  placeholder,
  disabled = false,
  tint = "blue",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  "aria-errormessage": ariaErrorMessage,
  id,
  name,
  required,
  invalid,
}: TextFieldProps): ReactElement => {
  const reactId = useId()
  const fieldId = id ?? reactId
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(defaultValue)
  const currentValue = isControlled ? value : internalValue

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = e.target.value
    if (!isControlled) setInternalValue(next)
    onChange?.(next)
  }

  const inputType = secure ? "password" : "text"

  // Expose the line-limit row bounds to CSS as --lq-* custom props. The values
  // are runtime row counts (from props), so they cannot be static tokens; push
  // them onto the root via the DOM API rather than a JSX `style` prop (ADR-0003).
  // The `relative` / `content` sizing rules read them for the textarea's
  // min/max-height. Single-line fields carry no row vars.
  const rootElRef = useRef<HTMLDivElement>(null)
  const setRootRef = (node: HTMLDivElement | null): void => {
    rootElRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef != null) (forwardedRef as { current: HTMLDivElement | null }).current = node
  }
  useLayoutEffect(() => {
    const el = rootElRef.current
    if (el === null) return
    if (multiline) {
      el.style.setProperty("--lq-text-field-rows-min", String(lineLimit.min))
      el.style.setProperty("--lq-text-field-rows-max", String(lineLimit.max))
    } else {
      el.style.removeProperty("--lq-text-field-rows-min")
      el.style.removeProperty("--lq-text-field-rows-max")
    }
  }, [multiline, lineLimit.min, lineLimit.max])

  const nativeProps = {
    id: fieldId,
    name,
    required: required || undefined,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-invalid": invalid || ariaInvalid || undefined,
    "aria-required": required || undefined,
    "aria-errormessage": ariaErrorMessage,
    disabled,
    placeholder,
    onChange: handleChange,
    className: "lq-text-field-input",
  }

  return (
    <div
      ref={setRootRef}
      data-component="text-field"
      data-variant={variant}
      data-display={display}
      data-sizing={sizing}
      data-state="idle"
      data-disabled={disabled || undefined}
      data-multiline={multiline || undefined}
      data-tint={tint}
      className={["lq-text-field", className].filter(Boolean).join(" ")}
    >
      <GlassPrimitive as="div" material="regular" className="lq-text-field-shell">
        {multiline ? (
          <textarea {...nativeProps} rows={lineLimit.min} value={currentValue} className="lq-text-field-input" />
        ) : (
          <input {...nativeProps} type={inputType} value={currentValue} className="lq-text-field-input" />
        )}
      </GlassPrimitive>
    </div>
  )
}
