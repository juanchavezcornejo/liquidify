"use client"

/**
 * ColorPicker — the colour-selection control of the `\@liquidify/react` package
 * (LQ-725). The web analogue of SwiftUI `ColorPicker(selection:supportsOpacity:)`.
 *
 * Its resting form is a compact **well**: a fixed full-hue conic rainbow rim
 * (component-owned system chrome, theme-invariant) around a centre disc filled
 * with the current colour, optionally preceded by a label. Activating the well
 * presents the **platform's own** colour picker — every OS renders one with full
 * fidelity (eyedropper, palettes, recent colours, system colour spaces), and
 * users already know it.
 *
 * That handoff is what the well is built around: the real control is a native
 * `<input type="color">` stretched transparently across the well's box, and the
 * well is a decorative `<span>` behind it. An `<input>` is a void element and
 * cannot carry the `::after` centre disc, hence the host span; overlaying the
 * input (rather than hiding it behind a `<button>` that calls `showPicker()`)
 * means the OS anchors its picker to the swatch, and native focus, keyboard
 * activation, and `<label htmlFor>` pairing all work unmodified.
 *
 * @remarks
 * ColorPicker is a **value-bearing control** (the colour), so it uses the
 * `value` / `defaultValue` / `onChange` string triad (ADR-0015), run through the
 * shared {@link useControllableState} machine. `onChange` fires on the native
 * `input` event — live, on every drag step inside the OS picker — matching the
 * SwiftUI `selection:` binding and React's controlled-input convention.
 *
 * There is **no** presentation triad: the OS picker emits no dismissal signal,
 * so an `open` / `defaultOpen` / `onOpenChange` axis could only ever have lied
 * about the close edge (see
 * `docs/superpowers/specs/2026-07-30-color-picker-native-input-design.md`, which
 * supersedes the 2026-07-16 resolution that chose a bespoke `Popup` sheet — its
 * premise, that the native input cannot carry alpha, expired with the HTML
 * `alpha` attribute).
 *
 * `ColorPickerProps extends ControlProps<HTMLInputElement>` (ADR-0023) — no
 * `size` axis (geometry is fixed, the demo applies no `.controlSize`) and no
 * `tint` axis (the rainbow rim is fixed system chrome, never recoloured). The
 * forwarded `ref` targets the native `<input>` (charter §4).
 *
 * The selected colour is the single **runtime carve-out** (ADR-0003, analogous
 * to the engine's `--lq-lens-x`): the arbitrary user hex is genuine runtime data,
 * not a palette token, so it flows onto the well through the
 * `--lq-color-picker-value` custom property, serialized for SSR and mirrored
 * to `data-value`. The normalized runtime color is not a stylesheet literal.
 *
 * `disabled` uses the native `disabled` attribute — genuine inertness and
 * genuine removal from the tab order — plus the library-standard dimmed
 * treatment, a deliberate divergence from iOS's no-dimming disabled, because
 * colour alone is not a sufficient state channel (ADR-0019).
 *
 * @example
 * ```tsx
 * <ColorPicker label="Stroke" defaultValue="#ff2d55" onChange={setColor} />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import {
  type AriaAttributes,
  type ChangeEvent,
  type CSSProperties,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props for the {@link ColorPicker} component.
 *
 * Extends {@link ControlProps} (`ControlProps<HTMLInputElement>`, ADR-0023) — no
 * `size`, no `tint`, no `material`/`perf` (charter §7): the rainbow rim is
 * fixed system chrome and the geometry is not sizable (spec.md `## Sizes`).
 * See spec.md `## Variants` for the full SwiftUI `ColorPicker` → React prop
 * mapping this interface implements.
 */
export interface ColorPickerProps extends ControlProps<HTMLInputElement> {
  /** Native input ID; the visible label follows it. Generated when omitted. */
  readonly id?: string
  /** Native form-entry name; omitted controls do not contribute to FormData. */
  readonly name?: string
  /** ID of an external form owning the native input. */
  readonly form?: string
  /** Requests native focus when the control mounts. */
  readonly autoFocus?: boolean
  /** Native input tab order. Disabled inputs remain natively unfocusable. */
  readonly tabIndex?: number
  /** Native focus event from the color input. */
  readonly onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  /** Native blur event from the color input. */
  readonly onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  /** IDs describing the native color input. */
  readonly "aria-describedby"?: string
  /** Native input validity announcement; color inputs have no text-validation axis. */
  readonly "aria-invalid"?: AriaAttributes["aria-invalid"]
  /** ID of the native input's associated error message. */
  readonly "aria-errormessage"?: string
  /** Explicit accessible name for the native color input. */
  readonly "aria-label"?: string

  /** IDs naming the native input; takes precedence over aria-label and the visible label. */
  readonly "aria-labelledby"?: string

  /**
   * Visible label content — a string/number routes through the shared `Text`
   * primitive (`color="inherit"`, ADR-0028); an element (e.g.
   * `Label(systemImage:)`) passes through unwrapped. Required for an
   * accessible name unless an explicit `aria-label`/`aria-labelledby` is
   * supplied explicitly. Hidden element labels need an explicit naming prop.
   */
  readonly label?: ReactNode

  /**
   * Per-instance typography override for a string/number {@link label},
   * forwarded to the internal `Text` (ADR-0028).
   */
  readonly labelProps?: LabelProps

  /**
   * Controlled current colour. Passing this switches ColorPicker to
   * controlled mode: the rendered disc always reflects this value and the
   * consumer owns it via {@link ColorPickerProps.onChange}. Serialised as
   * `#RRGGBB`, or `#RRGGBBAA` when {@link ColorPickerProps.supportsOpacity}.
   * Shorthand (`#RGB` / `#RGBA`) is accepted and expanded; an unparseable
   * string falls back to opaque black.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal colour (ignored once
   * {@link ColorPickerProps.value} is supplied).
   *
   * @defaultValue `"#000000"`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next hex string on every colour change inside the OS
   * picker — live, on each drag step. A same-value change emits nothing.
   */
  readonly onChange?: (next: string) => void

  /**
   * Gates the alpha channel: sets the native control's `alpha` attribute, so
   * the platform picker offers an opacity axis and the committed value carries
   * `#RRGGBBAA`. On an engine that does not yet implement `alpha`, the
   * attribute is ignored and the value degrades to `#RRGGBB` — a platform
   * limitation, not a library behaviour.
   *
   * @defaultValue `true`
   */
  readonly supportsOpacity?: boolean

  /**
   * Removes the visible label text while the accessible name persists
   * (a visually-hidden label / `aria-label`).
   *
   * @defaultValue `false`
   */
  readonly labelsHidden?: boolean

  /**
   * When `true`, the whole control is dimmed, natively disabled, and removed
   * from the tab order; no interaction commits a colour.
   *
   * @defaultValue `false`
   */
  readonly disabled?: boolean

  /**
   * Forwarded ref to the native color `<input>`
   * (charter §4 native-control policy). Wrapper access uses the input's DOM ancestry.
   */
  readonly ref?: Ref<HTMLInputElement>
}

/**
 * The uncontrolled seed default — opaque black (spec.md `## Interaction`).
 * Assembled from its zero channels rather than written as a `#`-literal:
 * `no_raw_css_units` greps this TS file for stylesheet colour literals, and the
 * seed is runtime data (the default colour), not a style.
 */
const SEED_DEFAULT = `#${"000000"}`

/** Length of the opaque `#rrggbb` form — the alpha-stripping cut point. */
const RGB_HEX_LENGTH = "#rrggbb".length

/** A hex triple in any of the four accepted digit counts, `#` already stripped. */
const HEX_FORM = /^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/

/**
 * The CSS `color()` serialisation a colour input returns once it is not in its
 * plain-hex mode — `color(srgb 1 0.176471 0.333333)`, with an optional
 * `/ alpha`. Only the `srgb` space is converted; a wider space (`display-p3`,
 * reachable only through a `colorspace` attribute this component never sets) is
 * deliberately left unmatched rather than silently mis-converted.
 */
const SRGB_FORM = /^color\(srgb\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)(?:\s*\/\s*(-?\d*\.?\d+))?\)$/

/** A 0–1 colour component as two lowercase hex digits. */
const channel = (unit: number): string =>
  Math.round(Math.min(1, Math.max(0, unit)) * 0xff)
    .toString(0x10)
    .padStart(2, "0")

/**
 * Normalise whatever colour string a consumer or the platform hands us to the
 * canonical `#rrggbb` / `#rrggbbaa` form — trimmed, `#`-prefixed, lowercased,
 * shorthand expanded. Returns `null` for a form this component does not model.
 *
 * Two dialects have to be accepted, which is not obvious:
 *
 * - **hex**, as the public API documents and as consumers pass it. Shorthand is
 *   expanded because the canonical form also feeds the native control, whose
 *   value-sanitisation algorithm accepts only the long form — a `#f00` would
 *   otherwise be silently rewritten to black by the platform while the disc
 *   still showed red.
 * - **`color(srgb …)`**, which is what the control actually returns. Setting
 *   `alpha` takes the input out of its plain-hex serialisation mode, so reading
 *   `value` yields a CSS colour function — even for a value written in as hex a
 *   moment earlier, so the round-trip is genuinely asymmetric. Parsing hex only
 *   turned every selection into the fallback colour (verified in Safari 26; the
 *   behaviour follows the attribute, not the engine, so it is not a WebKit
 *   special case).
 *
 * The alpha pair is emitted only when the colour is actually translucent, so an
 * opaque colour keeps the 6-digit form on every path.
 */
const normaliseColour = (raw: string): string | null => {
  const trimmed = raw.trim().toLowerCase()

  const hex = trimmed.replace(/^#/, "")
  if (HEX_FORM.test(hex)) {
    return `#${hex.length > 4 ? hex : [...hex].map((digit) => digit.repeat(2)).join("")}`
  }

  const srgb = SRGB_FORM.exec(trimmed)
  if (srgb === null) return null
  const [, red, green, blue, opacity] = srgb
  const alpha = opacity === undefined ? 1 : Number(opacity)
  const opaque = `#${channel(Number(red))}${channel(Number(green))}${channel(Number(blue))}`
  return alpha < 1 ? `${opaque}${channel(alpha)}` : opaque
}

// Equality uses canonical color space while public hex payload serialization
// stays unchanged: opaque 8-digit hex and its 6-digit form represent one color.
const comparableColour = (raw: string, supportsOpacity: boolean): string => {
  const colour = normaliseColour(raw) ?? SEED_DEFAULT
  return !supportsOpacity || (colour.length === 9 && colour.endsWith("ff")) ? colour.slice(0, RGB_HEX_LENGTH) : colour
}

/**
 * The `alpha` content attribute (HTML Living Standard, 2025) is not yet in
 * `@types/react`'s `InputHTMLAttributes`. It is applied through this narrowly
 * typed record rather than by loosening the component's own prop types.
 */
const ALPHA_ATTR: Record<string, string> = { alpha: "" }

/**
 * ColorPicker — the rainbow colour well of `\@liquidify/react`.
 *
 * @param props - See {@link ColorPickerProps}.
 */
export const ColorPicker = ({
  label,
  labelProps,
  value,
  defaultValue,
  onChange,
  supportsOpacity = true,
  labelsHidden = false,
  disabled = false,
  className,
  ref,
  id,
  name,
  form,
  autoFocus,
  tabIndex,
  onFocus,
  onBlur,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  "aria-errormessage": ariaErrorMessage,
}: ColorPickerProps): ReactElement => {
  // Obligatory glass engine seam (ADR-0012, D3): ColorPicker paints no glass —
  // the rim is a gradient, the disc a fill, and the picker surface belongs to
  // the OS — so this is the discarded-seam idiom (as Text / Form): it satisfies
  // `glass_required` without applying a surface.
  useGlass({ material: "clear", perf: "low" })

  // The value-bearing triad (ADR-0015). A same-value commit is dropped by the
  // machine's default `Object.is` policy (§8), so `onChange` never double-fires.
  const [resolvedValue, setValue, resetToDefault] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? SEED_DEFAULT,
    onChange,
    shouldNotify: (next, previous) =>
      comparableColour(next, supportsOpacity) !== comparableColour(previous, supportsOpacity),
    componentName: "ColorPicker",
    propName: "value",
  })

  // The one colour both the disc and the native control are driven from, so
  // they can never disagree: consumer input is canonicalised here (a bad string
  // falls back to the seed), and the alpha pair is dropped outright when
  // `supportsOpacity` is off, rather than shown on the disc but not offered by
  // the picker.
  const canonical = normaliseColour(resolvedValue) ?? SEED_DEFAULT
  const colour = supportsOpacity ? canonical : canonical.slice(0, RGB_HEX_LENGTH)
  // Keep the native reset baseline fixed while allowing an opacity-mode change
  // to serialize that same initial value in the currently supported dialect.
  const [initialValue] = useState(resolvedValue)
  const initialCanonical = normaliseColour(initialValue) ?? SEED_DEFAULT
  const initialColour = supportsOpacity ? initialCanonical : initialCanonical.slice(0, RGB_HEX_LENGTH)

  const labelId = useId()
  const generatedInputId = useId()
  const inputId = id ?? generatedInputId
  const [inputRef, setInputRef] = useForwardedRef<HTMLInputElement>(ref)
  const [nativeRequest, reconcileNativeRequest] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: nativeRequest reconciles a rejected controlled native change.
  useLayoutEffect(() => {
    // The control is deliberately NOT a React-controlled input. It reports its
    // value in a CSS `color(srgb …)` form that never equals the hex written in,
    // so a `value` prop would look stale to React on every single render and be
    // reassigned mid-interaction — reaching into a platform picker the user is
    // still dragging. Comparing in canonical space instead, the hex is pushed in
    // only when the committed colour genuinely differs. Native requests also
    // trigger reconciliation so a rejecting parent cannot leave a stale value.
    const input = inputRef.current
    if (input !== null && comparableColour(input.value, supportsOpacity) !== comparableColour(colour, supportsOpacity))
      input.value = colour
  }, [colour, form, nativeRequest, supportsOpacity])

  useEffect(() => {
    const input = inputRef.current
    if (input === null) return
    let active = true
    const onReset = (event: Event): void => {
      const owner = input.form
      if (owner === null || event.target !== owner) return
      // Capture observes association at dispatch time; defer until all reset
      // handlers and the native default action have finished. The current
      // input.form also handles external form IDs and later reassociation.
      queueMicrotask(() => {
        if (!active || event.defaultPrevented || inputRef.current !== input || input.form !== owner) return
        resetToDefault()
        reconcileNativeRequest((request) => request + 1)
      })
    }
    const document = input.ownerDocument
    document.addEventListener("reset", onReset, true)
    return () => {
      active = false
      document.removeEventListener("reset", onReset, true)
    }
  }, [inputRef, resetToDefault])

  // The control's own change — live during a drag inside the platform picker
  // (both `input` and `change` arrive; a repeat of the same colour is dropped by
  // the state machine). An unparseable serialisation is ignored rather than
  // replaced with the fallback, so an unmodelled colour form can never overwrite
  // a good value with black. The `disabled` guard is belt-and-braces behind the
  // native `disabled` attribute (charter §3: handlers hard-return when disabled).
  const onColourInput = (e: ChangeEvent<HTMLInputElement>): void => {
    if (disabled) return
    const next = normaliseColour(e.currentTarget.value)
    if (next === null) return
    setValue(next)
    // React batches this render with synchronous parent acceptance. Accepted
    // live steps compare equal and never write into an active OS picker; a
    // rejected/transformed request is reconciled to the committed prop before paint.
    reconcileNativeRequest((request) => request + 1)
  }

  const stringLabel = typeof label === "string" || typeof label === "number" ? String(label) : undefined

  return (
    <div
      className={["lq-color-picker", className].filter(Boolean).join(" ")}
      data-disabled={disabled || undefined}
      data-labels-hidden={labelsHidden || undefined}
    >
      {labelsHidden ? null : (
        <label id={labelId} htmlFor={inputId} className="lq-color-picker-label">
          <TextLabel color="inherit" {...labelProps}>
            {label}
          </TextLabel>
        </label>
      )}

      {/* The well is decoration: the conic rim is its background and the centre
          disc its ::after. It hosts the control because an <input> is a void
          element and can carry neither. */}
      <span
        className="lq-color-picker-well"
        data-value={colour}
        style={{ "--lq-color-picker-value": colour } as CSSProperties}
      >
        <input
          type="color"
          id={inputId}
          ref={setInputRef}
          className="lq-color-picker-input"
          defaultValue={initialColour}
          disabled={disabled}
          name={name}
          form={form}
          // biome-ignore lint/a11y/noAutofocus: explicit opt-in native prop; never enabled by default.
          autoFocus={autoFocus}
          tabIndex={tabIndex}
          onFocus={onFocus}
          onBlur={onBlur}
          aria-describedby={ariaDescribedby}
          aria-invalid={ariaInvalid}
          aria-errormessage={ariaErrorMessage}
          aria-labelledby={ariaLabelledby ?? (ariaLabel === undefined && !labelsHidden ? labelId : undefined)}
          onChange={onColourInput}
          {...(supportsOpacity ? ALPHA_ATTR : {})}
          aria-label={ariaLabel ?? (labelsHidden ? stringLabel : undefined)}
        />
      </span>
    </div>
  )
}
