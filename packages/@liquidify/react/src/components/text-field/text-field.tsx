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
 * TextField is also the catalog's search field: the `icon` slot, the
 * `clearable` button, `type="search"`, and the `onSubmit` / Escape-clear
 * keyboard contract compose `.searchable(text:prompt:)` without a second
 * component. SwiftUI has no `SearchField` view — search is a modifier on a
 * container whose field is `UISearchTextField` — so one field carries the
 * search surface rather than a parallel control duplicating the value,
 * disabled, read-only, and a11y contracts. Scope bars and the outer cancel
 * button stay container-level (compose `SegmentedControl` / `Button`).
 *
 * `TextFieldProps` is a discriminated union of two branch interfaces
 * (discriminant `multiline`) so the public `ref`
 * targets the CONCRETE native element the component actually renders — the
 * `<input>` for a single-line field, the `<textarea>` for a multiline one
 * (cross-component API charter §4 "retarget" row; audit §6.6). `secure` /
 * `pattern` live on the single-line branch only; `sizing` / `minLines` / `maxLines` live
 * on the multiline branch only, so a combination that never renders is a type
 * error rather than a silently-ignored prop.
 *
 * A multiline TextField is a *growing form field* — a field that happens to
 * accept more than one line, keeping the variant family, the leading icon, the
 * clear affordance, and the field track geometry. A dedicated long-form
 * document region is `TextEditor` (SwiftUI's separate `TextEditor` view), not a
 * TextField style; both resolve their height through the same `sizing` /
 * `minLines` / `maxLines` vocabulary.
 *
 * @remarks
 * Spec: LQ-710. Geometry, colour, and state are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003). The value triad, the native form
 * passthroughs, the a11y set, and the `aria-invalid` precedence rule come from
 * the shared `useTextSurface` machine; row bounds reach CSS through
 * `useRowBounds`; supplied line counts are normalized by `normalizeRowBounds`.
 *
 * @example
 * ```tsx
 * <TextField aria-label="Email" placeholder="you@example.com" onChange={setEmail} />
 *
 * <TextField
 *   aria-label="Search components"
 *   type="search"
 *   icon={<Icon name="magnifyingglass" />}
 *   clearable
 *   clearLabel="Clear search"
 *   placeholder="Search components"
 *   value={query}
 *   onChange={setQuery}
 *   onSubmit={runSearch}
 * />
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import { type AriaAttributes, type KeyboardEvent, type ReactElement, type ReactNode, useRef } from "react"
import type { TintableControlProps } from "../../liquid-component-props"
import { normalizeRowBounds } from "../../shared/row-bounds"
import { type TextSurfaceElement, type TextSurfaceProps, useTextSurface } from "../../shared/text-surface"
import { useRowBounds } from "../../shared/use-row-bounds"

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
 * - `"fixed"` — locked to `minLines` or the native textarea height; content scrolls.
 * - `"relative"` — grows from `minLines` to `maxLines` when supplied, then
 *   scrolls. Without `maxLines`, growth is uncapped (the default).
 * - `"content"` — grows to fit ALL content, uncapped.
 */
export type TextFieldSizing = "fixed" | "relative" | "content"

/**
 * The native `type` attribute of a single-line field — the escape hatch that
 * makes a TextField a search / email / tel / url field for assistive tech and
 * platform affordances. `"search"` is what a composed search field passes;
 * {@link TextFieldSingleLineProps.secure} still wins over it (`"password"`).
 *
 * Not on the multiline branch — a `<textarea>` has no `type`.
 */
export type TextFieldType = "text" | "search" | "email" | "tel" | "url" | "password"

/**
 * The field chrome both branches carry — the presentation axes and in-shell
 * slots that make a TextField a *field* rather than a bare text surface, and
 * that `TextEditor` deliberately does not have.
 *
 * Declared once here and mixed into both branch interfaces, so the two can
 * never drift on what a variant, a distribution, or a clear affordance means.
 */
interface TextFieldChromeProps {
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
   * Optional decorative node rendered before the text — the in-field leading
   * glyph (a magnifier for a search field), following the `Label` /
   * `EmptyState` icon convention. Rendered `aria-hidden`, so it is never the
   * accessible name: still supply `aria-label` / `aria-labelledby`. On the
   * multiline branch it aligns to the first text row rather than the box's
   * vertical centre.
   */
  readonly icon?: ReactNode

  /** Fires after the value is cleared via the clear button or `Escape`. */
  readonly onClear?: () => void
}

/**
 * Props for the **single-line** branch of {@link TextFieldProps} — the SwiftUI
 * `TextField(_:text:)` / `SecureField(_:text:)` analogue. Renders a native
 * `<input>`; `ref` targets it directly (charter §4).
 *
 * @remarks
 * The value triad, the native form passthroughs, and the a11y set are inherited
 * from {@link TextSurfaceProps} — the surface TextField shares with TextEditor;
 * the field-only presentation axes come from {@link TextFieldChromeProps}.
 * {@link TintableControlProps} is named alongside so `className` and the
 * restricted system-colour `tint` stay one resolution hop from this interface.
 * As a non-sizable control TextField exposes **no** `material` / `perf` /
 * `size`, and no `asChild` — the field is a fixed shell+input structure
 * (ADR-0016; charter P0.B6 truthful-base rule).
 */
export interface TextFieldSingleLineProps
  extends TextSurfaceProps<HTMLInputElement>,
    TextFieldChromeProps,
    Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /** Discriminant: absent/`false` selects the single-line (`<input>`) branch. */
  readonly multiline?: false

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
   * Native `type` of the `<input>` — single-line only. `"search"` is the
   * search-field setting (the browser's own cancel button is suppressed in CSS
   * so {@link TextFieldChromeProps.clearable} stays the single clear
   * affordance). {@link TextFieldSingleLineProps.secure} wins when both are
   * supplied.
   *
   * @defaultValue `"text"`
   */
  readonly type?: TextFieldType

  /**
   * Fires with the current value when `Enter` is pressed — the SwiftUI
   * `.onSubmit { … }` analogue and the search field's submit affordance.
   * Native form submission is untouched (the component never calls
   * `preventDefault`). Never fires while `disabled` or `readOnly`, nor when a
   * caller's {@link TextFieldSingleLineProps.onKeyDown} prevented the event,
   * or while an IME composition is being confirmed.
   *
   * Single-line only — multiline `Enter` inserts a newline.
   */
  readonly onSubmit?: (value: string) => void

  /**
   * Low-level native passthrough; fires on `keydown` of the `<input>`, **before**
   * the component's own `Enter` / `Escape` handling — calling
   * `event.preventDefault()` here vetoes it. Never fires while
   * {@link TextSurfaceProps.disabled} is `true`.
   */
  readonly onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void

  /**
   * Not on the single-line branch — `sizing` is multiline-only. Typed `never`
   * (rather than simply absent) so a caller combining it with a single-line
   * field is a real type error, not a leniency gap in TypeScript's excess-
   * property checking against union types.
   */
  readonly sizing?: never

  /** Multiline-only minimum row count. */
  readonly minLines?: never

  /** Multiline-only maximum row count. */
  readonly maxLines?: never
}

/**
 * Props for the **multiline** branch of {@link TextFieldProps} — the SwiftUI
 * `TextField(…, axis: .vertical)` analogue: a *growing form field*, not a
 * document region (that is `TextEditor`). Renders a native `<textarea>`; `ref`
 * targets it directly (charter §4).
 *
 * @remarks
 * Shares its shape with {@link TextFieldSingleLineProps} except: `ref`,
 * `onFocus`, and `onBlur` target `HTMLTextAreaElement`; `secure` / `pattern` /
 * `type` / `onSubmit` are absent (single-line only); `sizing` / `minLines` / `maxLines` are
 * present (multiline only).
 */
export interface TextFieldMultilineProps
  extends TextSurfaceProps<HTMLTextAreaElement>,
    TextFieldChromeProps,
    Omit<TintableControlProps, "ref">,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "aria-errormessage"> {
  /** Discriminant: `true` selects the multiline (`<textarea>`) branch. */
  readonly multiline: true

  /**
   * Multiline height behaviour. `"fixed"` stays at `minLines` or the native
   * textarea height. `"relative"` grows up to `maxLines` when supplied;
   * `"content"` always grows without a cap.
   *
   * @defaultValue `"relative"`
   */
  readonly sizing?: TextFieldSizing

  /**
   * Initial multiline row count. Omit to use the native textarea height.
   */
  readonly minLines?: number

  /** Maximum row count under `sizing="relative"`. Omit for uncapped growth. */
  readonly maxLines?: number

  /**
   * Low-level native passthrough; fires on `keydown` of the `<textarea>`,
   * **before** the component's own `Escape` handling. See
   * {@link TextFieldSingleLineProps.onKeyDown}.
   */
  readonly onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void

  /**
   * Not on the multiline branch — `secure` is single-line-only (SwiftUI has
   * no `SecureField(axis: .vertical)`). Typed `never` for the same real-
   * type-error reason as {@link TextFieldSingleLineProps.sizing}.
   */
  readonly secure?: never

  /** Not on the multiline branch — `pattern` is single-line-only. See {@link TextFieldMultilineProps.secure}. */
  readonly pattern?: never

  /**
   * Not on the multiline branch — a `<textarea>` has no `type` attribute.
   * Typed `never` for the same real-type-error reason as
   * {@link TextFieldMultilineProps.secure}.
   */
  readonly type?: never

  /**
   * Not on the multiline branch — `Enter` inserts a newline in a `<textarea>`,
   * so there is no submit key to hang `onSubmit` on. See
   * {@link TextFieldMultilineProps.secure}.
   */
  readonly onSubmit?: never
}

interface TextFieldSingleLineClearProps extends TextFieldSingleLineProps {
  readonly clearable: boolean
  readonly clearLabel: string
}
interface TextFieldSingleLinePlainProps extends TextFieldSingleLineProps {
  readonly clearable?: false
  readonly clearLabel?: never
}
interface TextFieldMultilineClearProps extends TextFieldMultilineProps {
  readonly clearable: boolean
  readonly clearLabel: string
}
interface TextFieldMultilinePlainProps extends TextFieldMultilineProps {
  readonly clearable?: false
  readonly clearLabel?: never
}

/**
 * Props for the {@link TextField} component — a discriminated union on
 * `multiline` (charter §6 rule 2: a behavioural mode is a union, never a
 * `variant` value). See {@link TextFieldSingleLineProps} /
 * {@link TextFieldMultilineProps} for the per-branch surface.
 */
export type TextFieldProps =
  | TextFieldSingleLineClearProps
  | TextFieldSingleLinePlainProps
  | TextFieldMultilineClearProps
  | TextFieldMultilinePlainProps

/**
 * TextField — the glass text-input control of `@liquidify/react`.
 *
 * Renders a `<div data-component="text-field">` wrapper (not interactive) around
 * a `GlassPrimitive material="regular"` shell holding the native `<input>` or
 * `<textarea>` — whichever {@link TextFieldProps}'s `multiline` discriminant
 * selects; `ref` forwards to that native element directly (charter §4).
 * Controlled or uncontrolled per ADR-0015 (via the shared `useTextSurface`
 * machine); `:focus-visible` ring on the inner element; disabled via native
 * `disabled` attribute.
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
  variant = "rounded",
  distribution = "fill",
  icon,
  clearable = false,
  onClear,
  clearLabel,
  className,
  disabled = false,
  tint = "blue",
  readOnly,
  ...rest
}: TextFieldProps): ReactElement => {
  // The two branches instantiate the surface over different concrete elements,
  // which a single call site cannot express: `Ref<HTMLInputElement>` and
  // `Ref<HTMLTextAreaElement>` are not assignable to a `Ref` of their union.
  // One widening cast at the seam keeps the hook (and therefore the hook order)
  // shared, with the branch below narrowing back to the element it renders.
  const surface = useTextSurface<TextSurfaceElement>({
    ...(rest as TextSurfaceProps<TextSurfaceElement>),
    disabled,
    readOnly,
    componentName: "TextField",
    inputClassName: "lq-text-field-input",
  })
  const resolvedValue = surface.value

  // Expose the optional row bounds to CSS as --lq-* custom props on the
  // wrapper (internal only — no public rootRef; see charter §4 migration
  // notes). The values are runtime row counts (from props), so they cannot be
  // static tokens. Single-line fields carry no row vars.
  const rootElRef = useRef<HTMLDivElement>(null)
  const rowBounds = rest.multiline ? normalizeRowBounds(rest.minLines, rest.maxLines, "TextField") : null
  useRowBounds(rootElRef, "--lq-text-field-rows", rowBounds)

  // The clear affordance and the Escape key share one path, so the button and
  // the keyboard can never drift apart: commit "" through the controlled triad
  // (ADR-0015), then report, then hand focus back to the field the button just
  // removed itself from.
  const clear = (): void => {
    surface.setValue("")
    onClear?.()
    surface.elementRef.current?.focus()
  }

  // The clear button renders only where pressing it would be truthful: a
  // non-empty value the field is actually allowed to mutate (spec ## States).
  const validClearLabel = typeof clearLabel === "string" && clearLabel.trim() !== ""
  if (process.env.NODE_ENV !== "production" && clearable && !validClearLabel) {
    const { warn } = console
    warn("TextField: clearLabel must be a nonempty string when clearable is true.")
  }
  const clearVisible = clearable && validClearLabel && resolvedValue !== "" && !disabled && !readOnly

  const handleKeyDown = (event: KeyboardEvent<TextSurfaceElement>): void => {
    // The caller's raw passthrough runs FIRST and may veto everything below by
    // calling preventDefault (spec ## Interaction) — a low-level handler that
    // could not pre-empt the component's own keys would not be low-level.
    if (disabled) return
    if (event.key !== "Enter" && event.key !== "Escape") return
    if (event.defaultPrevented) return
    // These keys also confirm/dismiss IME candidates. Some browsers end the
    // composition before its confirming keydown and expose only keyCode 229.
    // The caller still receives the native event; leave its default untouched.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
    if (event.key === "Escape") {
      // Escape clears only where a clear is legal; otherwise it belongs to the
      // platform (an enclosing overlay's dismiss, IME cancel, …), so it is
      // neither handled nor prevented.
      if (!clearVisible) return
      event.preventDefault()
      clear()
      return
    }
    // Enter: report the submit, never prevent it — the enclosing <form>'s
    // native submission is the caller's to keep or cancel.
    if (readOnly) return
    if (rest.multiline !== true) rest.onSubmit?.(resolvedValue)
  }

  // The two in-shell slots are branch-independent: the same decorative glyph
  // and the same clear affordance flank an <input> and a <textarea> alike.
  const iconSlot =
    icon == null ? null : (
      <span aria-hidden="true" className="lq-text-field-icon">
        {icon}
      </span>
    )
  // `xmark.circle.fill`: the disc IS the glyph — filled in the field's own ink —
  // and the × is CUT OUT of it, so the shell's glass reads through the stroke
  // instead of a second colour being painted on top. A mask (not two stacked
  // paths) is what makes the cut transparent rather than knocked out in a solid
  // colour; its id is namespaced to this field so two fields on one page never
  // collide.
  const clearMaskId = `${surface.nativeProps.id}-clear-mask`
  const clearSlot = clearVisible ? (
    <button type="button" className="lq-text-field-clear" aria-label={clearLabel} onClick={clear}>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <mask id={clearMaskId}>
          <rect width="16" height="16" fill="white" />
          <path d="M5.5 5.5 10.5 10.5M10.5 5.5 5.5 10.5" stroke="black" strokeWidth="1.75" strokeLinecap="round" />
        </mask>
        <circle cx="8" cy="8" r="8" fill="currentColor" mask={`url(#${clearMaskId})`} />
      </svg>
    </button>
  ) : null

  // The caller's raw key passthrough composes ahead of the component's own
  // Enter/Escape contract; both are suppressed outright while disabled.
  const onKeyDown = disabled
    ? undefined
    : (event: KeyboardEvent<TextSurfaceElement>): void => {
        ;(rest.onKeyDown as ((e: KeyboardEvent<TextSurfaceElement>) => void) | undefined)?.(event)
        handleKeyDown(event)
      }

  if (rest.multiline) {
    const { sizing = "relative" } = rest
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
        data-has-icon={icon == null ? undefined : true}
        data-clearable={clearable || undefined}
        data-tint={tint}
        className={["lq-text-field", className].filter(Boolean).join(" ")}
      >
        <GlassPrimitive as="div" material="regular" className="lq-text-field-shell">
          {iconSlot}
          <textarea {...surface.nativeProps} rows={rowBounds?.min} onKeyDown={onKeyDown} />
          {clearSlot}
        </GlassPrimitive>
      </div>
    )
  }

  const { secure = false, pattern, type = "text" } = rest

  return (
    <div
      ref={rootElRef}
      data-component="text-field"
      data-variant={variant}
      data-distribution={distribution}
      data-state="idle"
      data-disabled={disabled || undefined}
      data-has-icon={icon == null ? undefined : true}
      data-clearable={clearable || undefined}
      data-tint={tint}
      className={["lq-text-field", className].filter(Boolean).join(" ")}
    >
      <GlassPrimitive as="div" material="regular" className="lq-text-field-shell">
        {iconSlot}
        <input
          {...surface.nativeProps}
          // `secure` is the SwiftUI-sourced prop, so it outranks the native
          // `type` escape hatch when a caller supplies both.
          type={secure ? "password" : type}
          pattern={pattern}
          onKeyDown={onKeyDown}
        />
        {clearSlot}
      </GlassPrimitive>
    </div>
  )
}
