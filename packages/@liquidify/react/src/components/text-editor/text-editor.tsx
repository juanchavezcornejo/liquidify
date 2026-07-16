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
 * Spec: LQ-736. **Scaffold stub (phase-5 test commit):** this file wires only
 * the obligatory glass engine seam (ADR-0012 D3) — no wrapper, no shell, no
 * native `<textarea>`, no controlled-state wiring, no ARIA. It exists so
 * `text-editor.test.tsx` / `text-editor.e2e.spec.ts` typecheck against the
 * real `TextEditorProps` surface while failing red; the `/implement` phase
 * builds the described behaviour to green.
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
import { useGlass } from "@liquidify/glass"
import type { AriaAttributes, FocusEvent, ReactElement, Ref } from "react"
import type { LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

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
 * **Scaffold stub (LQ-736):** renders nothing yet — no wrapper
 * `data-component="text-editor"`, no glass shell, no native `<textarea>`. See
 * the module remarks above.
 *
 * @param props - See {@link TextEditorProps}.
 */
export const TextEditor = ({ className, tint, ref }: TextEditorProps): ReactElement | null => {
  // Obligatory glass engine seam (ADR-0012 D3) — wired to the inherited axes
  // from the first commit, discarded until `/implement` builds the real
  // GlassPrimitive shell these feed.
  useGlass({ className })
  // The public ref targets the not-yet-rendered native `<textarea>`; nothing
  // to attach it to in the scaffold. `tint` likewise has no `data-tint`
  // surface to drive yet.
  void ref
  void tint
  return null
}
