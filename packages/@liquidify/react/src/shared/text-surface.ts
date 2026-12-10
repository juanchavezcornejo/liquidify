"use client"

/**
 * The glass text-surface foundation shared by TextField and TextEditor.
 *
 * Both controls wrap a native text element (`<input>` or `<textarea>`) in a
 * `GlassPrimitive` shell, and both carry the identical value triad, native
 * form passthroughs, a11y set, `aria-invalid` precedence rule, and
 * disabled/read-only suppression policy. Only their *chrome* differs — the
 * field has a variant family, a leading icon, and a clear button; the editor is
 * a bare document region at a larger radius.
 *
 * So this module owns the non-DOM half and nothing else: the props the two
 * share ({@link TextSurfaceProps}) and the state/attribute machine that turns
 * them into native element props ({@link useTextSurface}). Each component keeps
 * full ownership of its own JSX — its wrapper class, its `data-*` axes, its
 * shell, and its slots. A shared *component* would have had to render both DOM
 * trees from configuration, which is the leaky abstraction this shape avoids.
 *
 * @remarks
 * `onKeyDown` is deliberately NOT part of the surface: TextField's
 * Enter-submits / Escape-clears contract is specific to a single-line field,
 * and TextEditor exposes no key handling at all. Each component composes its
 * own.
 *
 * @see ADR-0015 — controlled props (the value triad)
 * @see ADR-0016 — public component API surface
 * @see ADR-0023 — the control-props hierarchy
 */
import {
  type AriaAttributes,
  type ChangeEvent,
  type FocusEvent,
  type MutableRefObject,
  type Ref,
  type RefCallback,
  useEffect,
  useId,
  useState,
} from "react"
import type { LiquidTintValue, TintableControlProps } from "../liquid-component-props"
import { useForwardedRef } from "./merge-refs"
import { useControllableState } from "./use-controllable-state"

/** Any native element a glass text surface can render. */
export type TextSurfaceElement = HTMLInputElement | HTMLTextAreaElement

/**
 * A native `inputmode` token accepted by a glass text surface — hints the
 * on-screen keyboard variant.
 */
export type TextInputMode = "none" | "text" | "search" | "tel" | "url" | "email" | "numeric" | "decimal"

/**
 * The prop axes every glass text surface carries — the single documented home
 * for the controlled value triad, the native form passthroughs, and the a11y
 * set that TextField's two branches and TextEditor all expose verbatim.
 *
 * Generic over the rendered element `E` so `ref`, `onFocus`, and `onBlur` reach
 * the CONCRETE native element the consuming component renders (charter §4
 * "retarget" row) rather than a widened union.
 *
 * @remarks
 * Extends {@link TintableControlProps} minus `ref` (redeclared here over `E`),
 * so `className` and the restricted system-colour `tint` are inherited. As
 * non-sizable controls neither consumer exposes `material` / `perf` / `size`,
 * and neither takes `asChild` — both are fixed shell+element structures
 * (ADR-0016; charter P0.B6 truthful-base rule).
 */
export interface TextSurfaceProps<E extends TextSurfaceElement>
  extends Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /**
   * Sets the native field’s validation state. An explicit value, including false, overrides the invalid shorthand.
   * @defaultValue - With invalid set to true → true
   * - Otherwise → unset
   */
  "aria-invalid"?: AriaAttributes["aria-invalid"]
  /**
   * Sets the accent color of the text control.
   * @defaultValue "blue"
   */
  readonly tint?: LiquidTintValue
  /** References the native text input or textarea. */
  readonly ref?: Ref<E>

  /**
   * Current text owned by the parent. Supply onChange to accept edit requests;
   * the displayed value continues to follow this prop until the parent updates it.
   */
  readonly value?: string

  /**
   * Seeds uncontrolled text at mount. An uncanceled native form reset restores that seed without firing onChange. Controlled fields continue to display value.
   * @defaultValue `""`
   */
  readonly defaultValue?: string

  /**
   * Receives the next string on an accepted edit in controlled or uncontrolled
   * mode. Disabled and read-only surfaces suppress it. Native form reset is silent.
   */
  readonly onChange?: (next: string) => void

  /**
   * Hint shown while the surface is empty. Provide a persistent label separately.
   */
  readonly placeholder?: string

  /**
   * Prevents editing and removes the native element from the tab order and form
   * submission. The native disabled attribute supplies the accessibility state.
   * @defaultValue false
   */
  readonly disabled?: boolean

  /**
   * Native form field name used as the key in FormData and form submission.
   */
  readonly name?: string

  /**
   * Sets the native field ID for labels and error messages.
   * @defaultValue generated field ID
   */
  readonly id?: string

  /**
   * Requires a value through native form validation and the aria-required state.
   * @defaultValue false
   */
  readonly required?: boolean

  /**
   * Marks the field invalid without validating the text. An explicit aria-invalid value overrides this setting.
   * @defaultValue false
   */
  readonly invalid?: boolean

  /** Native autocomplete hint. */
  readonly autoComplete?: string

  /** Native input mode hint for the on-screen keyboard. */
  readonly inputMode?: TextInputMode

  /**
   * Prevents editing while keeping the text focusable, selectable and included
   * in form data. Editing callbacks are suppressed.
   * @defaultValue false
   */
  readonly readOnly?: boolean

  /**
   * Maximum text length accepted by the field. Omit it to apply no maximum.
   */
  readonly maxLength?: number

  /**
   * Minimum text length for native validation. Omit it to apply no minimum.
   */
  readonly minLength?: number

  /**
   * Native focus event for the concrete input or textarea. Suppressed while disabled.
   */
  readonly onFocus?: (event: FocusEvent<E>) => void

  /**
   * Native blur event for the concrete input or textarea. Suppressed while disabled.
   */
  readonly onBlur?: (event: FocusEvent<E>) => void
}

/** Options for {@link useTextSurface} — the shared props plus the two per-component seams. */
export interface TextSurfaceOptions<E extends TextSurfaceElement> extends TextSurfaceProps<E> {
  /** Component name reported by the controlled-state mode-switch warning (e.g. `"TextField"`). */
  readonly componentName: string

  /** Class applied to the native element (e.g. `"lq-text-editor-input"`). */
  readonly inputClassName: string
}

/**
 * The native element props {@link useTextSurface} produces — spread onto the
 * `<input>` / `<textarea>` verbatim.
 *
 * @remarks
 * Deliberately excludes `onKeyDown` (component-specific) and `type` / `pattern`
 * / `rows` (element-specific): the consuming component adds those itself.
 */
export interface TextSurfaceNativeProps<E extends TextSurfaceElement> {
  /** Merged ref: the surface's internal handle plus the consumer's forwarded ref. */
  readonly ref: RefCallback<E>
  readonly id: string
  readonly name: string | undefined
  readonly required: true | undefined
  readonly "aria-label": string | undefined
  readonly "aria-labelledby": string | undefined
  readonly "aria-describedby": string | undefined
  readonly "aria-invalid": AriaAttributes["aria-invalid"]
  readonly "aria-required": true | undefined
  readonly "aria-errormessage": string | undefined
  readonly disabled: boolean
  readonly placeholder: string | undefined
  readonly autoComplete: string | undefined
  readonly inputMode: TextInputMode | undefined
  readonly readOnly: boolean | undefined
  /**
   * Maximum text length accepted by the field. Omit it to apply no maximum.
   */
  readonly maxLength: number | undefined
  /**
   * Minimum text length for native validation. Omit it to apply no minimum.
   */
  readonly minLength: number | undefined
  readonly value: string
  readonly onChange: (event: ChangeEvent<E>) => void
  readonly onFocus: ((event: FocusEvent<E>) => void) | undefined
  readonly onBlur: ((event: FocusEvent<E>) => void) | undefined
  readonly className: string
}

/** What {@link useTextSurface} hands back to the consuming component. */
export interface TextSurface<E extends TextSurfaceElement> {
  /** The resolved value — the controlled prop, or internal state when uncontrolled. */
  readonly value: string

  /**
   * Commit a value through the controlled triad (ADR-0015) — the path a
   * component's own affordances take (TextField's clear button and its
   * `Escape` key both land here).
   */
  readonly setValue: (next: string) => void

  /** Internal handle on the mounted native element, for focus management. */
  readonly elementRef: MutableRefObject<E | null>

  /** Spread onto the native element. */
  readonly nativeProps: TextSurfaceNativeProps<E>
}

/**
 * The shared state + attribute machine behind a glass text surface.
 *
 * Owns exactly the parts TextField and TextEditor cannot sensibly differ on:
 * the controlled/uncontrolled triad (via {@link useControllableState}), the
 * generated-id fallback, the `aria-invalid` precedence rule, the hard
 * suppression of `onChange` while disabled or read-only (charter §3 — a real
 * guard in the handler, not only the native attribute), the native attribute
 * bag, and the merged ref.
 *
 * @param options - See {@link TextSurfaceOptions}.
 * @returns The resolved value, a committer, the element handle, and the native props.
 *
 * @example
 * ```tsx
 * const surface = useTextSurface<HTMLTextAreaElement>({
 *   ...props,
 *   componentName: "TextEditor",
 *   inputClassName: "lq-text-editor-input",
 * })
 * return <textarea {...surface.nativeProps} rows={bounds.min} />
 * ```
 */
export const useTextSurface = <E extends TextSurfaceElement>({
  value,
  defaultValue = "",
  onChange,
  placeholder,
  disabled = false,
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
  onFocus,
  onBlur,
  ref,
  componentName,
  inputClassName,
}: TextSurfaceOptions<E>): TextSurface<E> => {
  const reactId = useId()
  const surfaceId = id ?? reactId

  // The shared controlled/uncontrolled state machine (audit §6.1): mode is
  // resolved per render from `value !== undefined`, `defaultValue` seeds once,
  // and the default no-op policy suppresses same-value requests.
  const [resolvedValue, setValue, resetToDefault] = useControllableState<string>({
    value,
    defaultValue,
    onChange,
    componentName,
    propName: "value",
  })

  // The control-root pattern: one internal handle the component reads for focus
  // management, merged with the consumer's forwarded ref (A14).
  const [elementRef, setElementRef] = useForwardedRef<E>(ref)
  const [, reconcileReset] = useState(0)

  useEffect(() => {
    const document = elementRef.current?.ownerDocument
    if (document === undefined) return
    const window = document.defaultView
    if (window === null) return
    let active = true
    const timers = new Set<number>()
    const onReset = (event: Event): void => {
      // Resolve at dispatch, since the input/textarea branch and native form
      // association can change without remounting this shared state machine.
      const element = elementRef.current
      const owner = element?.form
      if (element == null || owner == null || event.target !== owner) return
      // Browsers can drain microtasks between native listeners, before React's
      // delegated reset handler can cancel. A task waits for the whole event.
      const timer = window.setTimeout(() => {
        timers.delete(timer)
        // Ancestor React handlers may cancel reset. Wait for them and the
        // native default action; never apply old work to a new node/form.
        if (
          !active ||
          event.defaultPrevented ||
          elementRef.current !== element ||
          !element.isConnected ||
          element.form !== owner
        )
          return
        resetToDefault()
        // Reassert the latest controlled prop after the native default action.
        // Reset is silent and does not request an edit from the parent.
        reconcileReset((epoch) => epoch + 1)
      }, 0)
      timers.add(timer)
    }
    document.addEventListener("reset", onReset, true)
    return () => {
      active = false
      document.removeEventListener("reset", onReset, true)
      for (const timer of timers) window.clearTimeout(timer)
      timers.clear()
    }
  }, [elementRef, resetToDefault])

  const handleChange = (event: ChangeEvent<E>): void => {
    // Hard suppression, not a native-only guarantee (charter §3): disabled and
    // read-only both emit nothing, even if a synthetic event reaches here.
    if (disabled || readOnly) return
    setValue(event.target.value)
  }

  // Explicit aria-invalid always wins over the `invalid` shorthand — audit
  // §6.6 P2: `invalid=true` must not clobber a caller-supplied richer value
  // ("grammar" / "spelling" / explicit `false`).
  const ariaInvalid = ariaInvalidProp ?? (invalid || undefined)

  return {
    value: resolvedValue,
    setValue,
    elementRef,
    nativeProps: {
      ref: setElementRef,
      id: surfaceId,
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
      value: resolvedValue,
      onChange: handleChange,
      onFocus: disabled ? undefined : onFocus,
      onBlur: disabled ? undefined : onBlur,
      className: inputClassName,
    },
  }
}
