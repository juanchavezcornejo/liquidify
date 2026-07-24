"use client"

/**
 * TextEditor — the glass long-form text-editing region of `@liquidify/react`.
 *
 * The web analogue of SwiftUI `TextEditor(text:)` with
 * `.glassEffect(in: .rect(cornerRadius: 18))`, rendering Apple's Liquid Glass
 * material via the CSS/SVG glass engine (ADR-0009). Unlike `TextField`,
 * TextEditor is **always** multiline, carries no style-variant family, and
 * has no `secure` / `pattern` masking — see spec.md for the full anatomy.
 *
 * @remarks
 * Spec: LQ-736. The DOM root is a wrapper `<div data-component="text-editor">`
 * that is not interactive itself; inside it a `GlassPrimitive material="regular"`
 * shell wraps the native `<textarea>` — always a `<textarea>`, there is no
 * `<input>` path and no `multiline` discriminant. Geometry, colour, and state
 * resolve entirely through `var(--lq-*)` tokens via `data-*` attribute selectors
 * in `styles.css` (ADR-0003); the panel corner radius is the new `--lq-radius-18`
 * token. Controlled/uncontrolled per ADR-0015 via the shared
 * `useControllableState` machine; `:focus-visible` ring on the inner element;
 * disabled via the native `disabled` attribute.
 *
 * Six open spec design questions were resolved by orchestrator autonomous
 * sign-off (2026-07-16, iOS-faithful-first / library-consistency-second —
 * see spec.md "Resolved design questions"): `placeholder` is adopted, height
 * is a fixed `rows` prop (no auto-grow), a new `--lq-radius-18` token closes
 * the corner-radius gap, `tint` is inherited from the TextField surface
 * (`TintableControlProps`), no disabled-dim step is applied, and TextEditor
 * stands as a standalone component that may share TextField's shell internals
 * via `src/shared/` if implementation finds material duplication.
 *
 * @example
 * ```tsx
 * <TextEditor aria-label="Notes" defaultValue="Draft…" onChange={setNotes} />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import { type AriaAttributes, type ChangeEvent, type FocusEvent, type ReactElement, type Ref, useId } from "react"
import type { LiquidTintValue, TintableControlProps } from "../../liquid-component-props"
import { useControllableState } from "../../shared/use-controllable-state"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/** A native `inputmode` token accepted by the underlying `<textarea>`. */
export type TextEditorInputMode = "none" | "text" | "search" | "tel" | "url" | "email" | "numeric" | "decimal"

/**
 * Props for {@link TextEditor} — a single flat interface (no discriminated
 * union: there is no single-line branch to narrow against). Extends
 * {@link TintableControlProps} (**Resolved Q4** — TextEditor inherits
 * TextField's caret/selection `tint` axis). Never `SizedControlProps` — see
 * spec.md ## Sizes.
 */
export interface TextEditorProps
  extends Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /** Ref forwarded to the native `<textarea>` — the editor's only interactive element. */
  readonly ref?: Ref<HTMLTextAreaElement>

  /**
   * Controlled current text value. Passing this switches TextEditor to
   * controlled mode: the rendered value always reflects this prop and the
   * consumer owns it via {@link TextEditorProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal value (ignored once
   * {@link TextEditorProps.value} is supplied). Read once, on mount.
   *
   * @defaultValue `""`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next string whenever the editor content changes — the
   * SwiftUI `Binding<String>` write-back analogue. Never called while
   * {@link TextEditorProps.disabled} or {@link TextEditorProps.readOnly}.
   */
  readonly onChange?: (next: string) => void

  /**
   * Empty-state prompt text (**Resolved Q1** — adopted for library
   * consistency with TextField; SwiftUI `TextEditor` has no native
   * placeholder).
   */
  readonly placeholder?: string

  /**
   * Fixed native row count (**Resolved Q2** — no auto-grow, a separate axis
   * from TextField's `lineLimit`/`sizing`).
   *
   * @defaultValue `6`
   */
  readonly rows?: number

  /**
   * When `true`, the native `disabled` attribute is set: the editor is
   * removed from the tab order and all input is suppressed. No visible dim
   * step is applied (**Resolved Q5**).
   */
  readonly disabled?: boolean

  /**
   * System-accent of the caret and selection highlight (**Resolved Q4**).
   *
   * @defaultValue `"blue"`
   */
  readonly tint?: LiquidTintValue

  /** Native form field name. */
  readonly name?: string

  /** Explicit id for the native textarea; falls back to a generated stable id. */
  readonly id?: string

  /** Marks the editor required — sets the native `required` + `aria-required`. */
  readonly required?: boolean

  /**
   * Marks the editor invalid — sets `aria-invalid="true"`. An explicit
   * `aria-invalid` on the same element always wins.
   */
  readonly invalid?: boolean

  /** Native `autocomplete` passthrough. */
  readonly autoComplete?: string

  /** Native `inputmode` passthrough. */
  readonly inputMode?: TextEditorInputMode

  /**
   * When `true`, the editor stays focusable and its value submits with the
   * enclosing form, but no edit is possible; `onChange` is hard-suppressed.
   */
  readonly readOnly?: boolean

  /** Native `maxlength` passthrough. */
  readonly maxLength?: number

  /** Native `minlength` passthrough. */
  readonly minLength?: number

  /** Low-level native passthrough; never fires while {@link TextEditorProps.disabled}. */
  readonly onFocus?: (event: FocusEvent<HTMLTextAreaElement>) => void

  /** Low-level native passthrough; never fires while {@link TextEditorProps.disabled}. */
  readonly onBlur?: (event: FocusEvent<HTMLTextAreaElement>) => void
}

/**
 * TextEditor — the glass long-form text-editing region of `@liquidify/react`.
 *
 * Renders a `<div data-component="text-editor">` wrapper (not interactive)
 * around a `GlassPrimitive material="regular"` shell holding the native
 * `<textarea>` — always a `<textarea>`, no `<input>` path. `ref` forwards to
 * that native element directly (charter §4). Controlled or uncontrolled per
 * ADR-0015 (via the shared `useControllableState` machine); `:focus-visible`
 * ring on the inner element; disabled via the native `disabled` attribute.
 *
 * @param props - See {@link TextEditorProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No inline `style` — the glass surface is
 *   owned by `GlassPrimitive`; the wrapper is plain.
 * - No `useLiquidLens` — TextEditor has no draggable thumb (out of scope).
 * - `asChild` is not on the public surface (P0.B6 truthful-base rule).
 *
 * @example
 * ```tsx
 * <TextEditor
 *   aria-label="Notes"
 *   placeholder="Start writing…"
 *   value={notes}
 *   onChange={setNotes}
 *   tint="blue"
 * />
 * ```
 */
export const TextEditor = ({
  value,
  defaultValue = "",
  onChange,
  placeholder,
  rows = 6,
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
  onFocus,
  onBlur,
  ref,
}: TextEditorProps): ReactElement => {
  const reactId = useId()
  const editorId = id ?? reactId

  // The shared controlled/uncontrolled state machine (audit §6.1): mode is
  // resolved per render from `value !== undefined`, `defaultValue` seeds once,
  // and the default no-op policy suppresses same-value requests.
  const [resolvedValue, setValue] = useControllableState<string>({
    value,
    defaultValue,
    onChange,
    componentName: "TextEditor",
    propName: "value",
  })

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>): void => {
    // Hard suppression, not a native-only guarantee (charter §3): disabled and
    // read-only both emit nothing, even if a synthetic event reaches here.
    if (disabled || readOnly) return
    setValue(e.target.value)
  }

  // Explicit aria-invalid always wins over the `invalid` shorthand — audit
  // §6.6 P2: `invalid=true` must not clobber a caller-supplied richer value
  // ("grammar" / "spelling" / explicit `false`).
  const ariaInvalid = ariaInvalidProp ?? (invalid || undefined)

  const setTextareaRef = (node: HTMLTextAreaElement | null): void => {
    if (typeof ref === "function") ref(node)
    else if (ref != null) (ref as { current: HTMLTextAreaElement | null }).current = node
  }

  return (
    <div
      data-component="text-editor"
      data-state="idle"
      data-disabled={disabled || undefined}
      data-tint={tint}
      className={["lq-text-editor", className].filter(Boolean).join(" ")}
    >
      <GlassPrimitive as="div" material="regular" className="lq-text-editor-shell">
        <textarea
          ref={setTextareaRef}
          id={editorId}
          name={name}
          rows={rows}
          required={required || undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={ariaDescribedby}
          aria-invalid={ariaInvalid}
          aria-required={required || undefined}
          aria-errormessage={ariaErrorMessage}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          readOnly={readOnly}
          maxLength={maxLength}
          minLength={minLength}
          value={resolvedValue}
          onChange={handleChange}
          onFocus={disabled ? undefined : onFocus}
          onBlur={disabled ? undefined : onBlur}
          className="lq-text-editor-input"
        />
      </GlassPrimitive>
    </div>
  )
}
