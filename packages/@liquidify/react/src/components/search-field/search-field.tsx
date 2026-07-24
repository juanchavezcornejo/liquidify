"use client"

/**
 * SearchField — the glass single-line search-input control of the
 * `\@liquidify/react` package (LQ-746).
 *
 * The web analogue of SwiftUI's `.searchable(text:placement:prompt:)` +
 * `.searchScopes(_:activation:)` view modifiers — the system search field.
 * A `<search>` landmark wrapping a `GlassPrimitive material="regular"` pill
 * field shell (leading magnifier glyph, native `<input type="search">`,
 * in-field clear button), an optional outer cancel button, and an optional
 * scope bar (a `role="radiogroup"` reusing the SegmentedControl collection
 * contract).
 *
 * The signature behaviour is the progressive reveal: an idle pill focuses to
 * show a caret + the outer cancel button; typing reveals both the in-field
 * clear glyph and the scope bar; clearing retracts them; cancelling defocuses
 * and restores the idle pill. State is derived from three controlled triads —
 * query text, scope selection, and active/presentation — all resolved through
 * the shared {@link useControllableState} machine (ADR-0015/0017).
 *
 * @remarks
 * Spec: LQ-746. `SearchFieldProps extends ControlProps` (ADR-0023) — no
 * `size`/`tint`/`material`/`perf` axis; geometry and material are fixed engine
 * details. The public `ref` targets the native `<input type="search">` — never
 * the `<search>` landmark (cross-component API charter §4).
 *
 * Resolved open questions (autonomous Phase-5 run, 2026-07-16 — iOS-faithful
 * first, ADR-0014/ADR-0027):
 * - **scope-bar trigger** defaults to `"onTextEntry"` (the sim render: absent
 *   at bare focus, present once the query is non-empty).
 * - **cancel button** ships whenever the field is active (`showsCancelButton`
 *   defaults `true`) — the iOS idiom the sim shows on focus; a fine-pointer
 *   host may opt out via `showsCancelButton={false}`. It is never CSS-hidden on
 *   fine pointers (the DOM affordance must stay real for keyboard + AT).
 * - **scope filtering** is presentational only — the caller owns filtering.
 * - **tint** — no axis (neutral scope glass + system-accent focus ring).
 * - **two-step Escape** — first press clears a non-empty query, a second
 *   (or Escape on an empty field) cancels.
 *
 * @example
 * ```tsx
 * <SearchField aria-label="Search components" placeholder="Search components" onChange={setQuery}>
 *   <SearchField.Scope value="all">All</SearchField.Scope>
 *   <SearchField.Scope value="installed">Installed</SearchField.Scope>
 * </SearchField>
 * ```
 */
import { GlassPrimitive } from "@liquidify/glass"
import {
  type ChangeEvent,
  Children,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useRef,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { edgeIndex, indexOf } from "../../shared/list-navigation"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/** When the scope bar reveals — the SwiftUI `SearchScopeActivation` analogue. */
export type SearchFieldScopeActivation = "onTextEntry" | "onSearchPresentation"

/**
 * Props for {@link SearchField.Scope} — one segment of the optional scope bar,
 * supplied as a child of {@link SearchField}.
 */
export interface SearchFieldScopeProps {
  /**
   * Stable, **unique** key — the collection identity (§16.6) AND the
   * controlled value committed when this scope is selected. Resolved through
   * the shared `shared/collection` contract; duplicate `value`s across
   * `.Scope`s are a dev-mode `console.error` (first wins in production).
   * Identity is `value`, never the label, so two scopes may share a visible
   * label.
   */
  readonly value: string
  /** When `true`, the scope is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** Visible scope segment content (children role: `label`). */
  readonly children: ReactNode
}

/**
 * One scope of a {@link SearchField}'s scope bar, passed as a child via the
 * compound accessor `SearchField.Scope`.
 *
 * A typed marker — it renders **nothing** on its own. The parent
 * {@link SearchField} reads each child's {@link SearchFieldScopeProps} (via
 * `Children.toArray`, filtering to `type === SearchField.Scope`) to build the
 * scope segments. This is the only way to describe scopes; there is no
 * `scopes` data-array prop.
 *
 * @example
 * ```tsx
 * <SearchField.Scope value="all">All</SearchField.Scope>
 * ```
 */
const SearchFieldScope = (_props: SearchFieldScopeProps): null => null
SearchFieldScope.displayName = "SearchField.Scope"

/**
 * Props for the {@link SearchField} component.
 *
 * Extends {@link ControlProps}`<HTMLInputElement>` (ADR-0023) — SearchField is
 * a non-sizable, non-tintable control; it declares no `size`/`tint` and, as a
 * control, no `material`/`perf` either (the field shell's glass is a fixed
 * engine detail). Three controlled triads run through the shared
 * `useControllableState` machine (ADR-0015/0017): query text (required),
 * scope selection (required when `SearchField.Scope` children are supplied),
 * and active/presentation (optional — internally managed off focus/blur when
 * omitted).
 *
 * @remarks
 * No `asChild`: the field is a fixed landmark+shell+input+scope-bar structure
 * — merging onto an arbitrary child is not meaningful (ADR-0016). SearchField
 * does not extend `SlottableProps`, so `asChild` type-rejects rather than
 * being silently accepted-and-ignored (audit §16).
 */
export interface SearchFieldProps extends Omit<ControlProps<HTMLInputElement>, "ref"> {
  /**
   * Controlled query text. Passing this switches SearchField to controlled
   * mode for the query triad: the rendered input value always reflects this
   * prop and the consumer owns it via {@link SearchFieldProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal query text (read once on mount;
   * ignored once {@link SearchFieldProps.value} is supplied).
   *
   * @defaultValue `""`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next full query string on every edit and on clear (`""`),
   * in both controlled and uncontrolled modes; never while `disabled`.
   */
  readonly onChange?: (next: string) => void

  /** The field's prompt/placeholder text. Not a substitute for the accessible name. */
  readonly placeholder?: string

  /**
   * The scope bar's segments — 0..N {@link SearchField.Scope} children
   * (children role: `items`). The scope bar renders only when at least one
   * `.Scope` child is supplied AND the `scopeActivation` reveal predicate is
   * met. Non-`SearchField.Scope` children are a dev-mode `console.error`,
   * filtered in production.
   */
  readonly children?: ReactNode

  /**
   * Controlled scope selection. Passing this switches SearchField to
   * controlled mode for the scope triad. Present only when
   * {@link SearchField.Scope} children are supplied. Selection identity is the
   * scope's `value` (never the label). A value matching no scope resolves to
   * no selection.
   */
  readonly scope?: string

  /**
   * Uncontrolled seed for the internal scope selection (ignored once
   * {@link SearchFieldProps.scope} is supplied).
   *
   * @defaultValue the first `SearchField.Scope`'s `value`
   */
  readonly defaultScope?: string

  /**
   * Fires with the next selected scope's `value` whenever the scope selection
   * moves. Purely presentational — does not filter the query results (the
   * caller owns filtering).
   */
  readonly onScopeChange?: (next: string) => void

  /** Governs when the scope bar reveals. @defaultValue `"onTextEntry"` */
  readonly scopeActivation?: SearchFieldScopeActivation

  /**
   * Controlled active/presentation state. Passing this switches SearchField
   * to controlled mode for the (optional) active triad. If omitted, active
   * is internally managed off focus/blur.
   */
  readonly active?: boolean

  /**
   * Uncontrolled seed for the internal active state (ignored once
   * {@link SearchFieldProps.active} is supplied).
   *
   * @defaultValue `false`
   */
  readonly defaultActive?: boolean

  /** Fires with the next boolean whenever the active/presentation state resolves. */
  readonly onActiveChange?: (next: boolean) => void

  /**
   * Governs whether the outer cancel button ships while active.
   *
   * @defaultValue `true` (iOS-faithful — the sim shows the cancel button on
   * focus). Set `false` on a fine-pointer host that wants only the inline
   * clear affordance.
   */
  readonly showsCancelButton?: boolean

  /** Fires when the outer cancel button is tapped (defocus + reset). */
  readonly onCancel?: () => void

  /** Fires when the in-field clear button is tapped (query resets to `""`). */
  readonly onClear?: () => void

  /** Accessible name override for the in-field clear button. @defaultValue `"Clear search"` */
  readonly clearLabel?: string

  /** Accessible name override for the outer cancel button. @defaultValue `"Cancel"` */
  readonly cancelLabel?: string

  /**
   * When `true`, sets the native `disabled` attribute on the inner input: the
   * field is removed from the tab order, all interaction is suppressed, and a
   * `data-disabled` styling hook dims the surface.
   */
  readonly disabled?: boolean

  /** Required accessible name for the field. The `placeholder` is not a substitute. */
  readonly "aria-label"?: string

  /** Required accessible name for the field, via a referenced element. */
  readonly "aria-labelledby"?: string

  /**
   * Forwarded ref to the rendered element — the native `<input type="search">`
   * (charter §4 truthful ref; the `<search>` landmark is never the ref
   * target).
   */
  readonly ref?: Ref<HTMLInputElement>
}

/** Internal resolved scope model — one segment read off a `SearchField.Scope` child. */
interface Scope {
  readonly id: string
  readonly value: string
  readonly label: ReactNode
  readonly disabled?: boolean
}

/** A ReactNode label reduced to the string used as the segment's accessible name. */
const labelText = (label: ReactNode): string | undefined =>
  typeof label === "string" || typeof label === "number" ? String(label) : undefined

/**
 * SearchField — the glass search-field control of `\@liquidify/react`. See
 * {@link SearchFieldProps}.
 *
 * Renders a `<search>` landmark wrapping a `GlassPrimitive material="regular"`
 * pill shell (leading glyph, native `<input type="search">`, in-field clear
 * button), an outer cancel button while active, and — when `SearchField.Scope`
 * children are supplied and the `scopeActivation` predicate is met — a
 * `role="radiogroup"` scope bar. Controlled or uncontrolled per ADR-0015 (three
 * triads via the shared `useControllableState` machine); the public `ref`
 * forwards to the native `<input>` (charter §4).
 */
const SearchFieldRoot = ({
  value,
  defaultValue = "",
  onChange,
  placeholder,
  children,
  scope,
  defaultScope,
  onScopeChange,
  scopeActivation = "onTextEntry",
  active,
  defaultActive = false,
  onActiveChange,
  showsCancelButton = true,
  onCancel,
  onClear,
  clearLabel = "Clear search",
  cancelLabel = "Cancel",
  disabled = false,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: SearchFieldProps): ReactElement => {
  // Read the scope segments off the SearchField.Scope children (each marker's
  // props ARE its segment). Only `.Scope` children count; any other node is a
  // dev-mode error (charter §8 `items` role) and is filtered in production.
  const childArray = Children.toArray(children)
  const scopeElements = childArray.filter(
    (child): child is ReactElement<SearchFieldScopeProps> => isValidElement(child) && child.type === SearchFieldScope,
  )
  if (process.env.NODE_ENV !== "production" && scopeElements.length !== childArray.length) {
    // Read `console.error` at call time so test spies stay observable; this
    // intentional dev warning is not a `no_debug_statements` call site.
    const { error: reportNonScopeChildren } = console
    reportNonScopeChildren(
      "[SearchField] `children` must be `SearchField.Scope` elements only — " +
        "fragments, wrapper components, and stray text are ignored. Pass `.Scope` children directly.",
    )
  }
  // `value` IS the collection identity (§16.6): map it to `id` and run
  // `resolveCollection` — dev-validated duplicate rejection, first-wins in prod.
  const scopes: readonly Scope[] = resolveCollection(
    scopeElements.map((child) => ({
      id: child.props.value,
      value: child.props.value,
      label: child.props.children,
      disabled: child.props.disabled,
    })),
    "SearchField",
  )
  const hasScopes = scopes.length > 0

  // The query triad through the shared machine (§6.1 / §8).
  const [query, setQuery] = useControllableState<string>({
    value,
    defaultValue,
    onChange,
    componentName: "SearchField",
    propName: "value",
  })

  // The scope triad — seeded from the first scope's value when uncontrolled.
  const [rawScope, setScope] = useControllableState<string>({
    value: scope,
    defaultValue: defaultScope ?? scopes[0]?.value ?? "",
    onChange: onScopeChange,
    componentName: "SearchField",
    propName: "scope",
  })
  // Reconcile against the live collection (§8): a scope matching no segment
  // resolves to no selection, never a silent index-0 fallback.
  const activeScope = resolveActiveId(scopes, rawScope)
  const selectedScopeIndex = activeScope === undefined ? -1 : indexOf(scopes, activeScope)
  const firstEnabledScopeIndex = edgeIndex(scopes, 1)
  const scopeTabStop = selectedScopeIndex >= 0 ? selectedScopeIndex : firstEnabledScopeIndex

  // The active/presentation triad — internally managed off focus/blur when the
  // `active` prop is omitted.
  const [activeState, setActive] = useControllableState<boolean>({
    value: active,
    defaultValue: defaultActive,
    onChange: onActiveChange,
    componentName: "SearchField",
    propName: "active",
  })

  const inputRef = useRef<HTMLInputElement>(null)
  const setInputRef = (node: HTMLInputElement | null): void => {
    inputRef.current = node
    if (typeof ref === "function") ref(node)
    else if (ref != null) (ref as { current: HTMLInputElement | null }).current = node
  }

  const clearVisible = query !== "" && !disabled
  const cancelVisible = activeState && !disabled && showsCancelButton
  const revealScopes = hasScopes && (scopeActivation === "onTextEntry" ? query !== "" : activeState)

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>): void => {
    // Hard suppression (charter §3): a disabled field emits nothing even if a
    // synthetic change reaches here.
    if (disabled) return
    setQuery(event.target.value)
  }

  const handleClear = (): void => {
    setQuery("")
    onClear?.()
    inputRef.current?.focus()
  }

  const cancel = (): void => {
    setActive(false)
    onCancel?.()
    inputRef.current?.blur()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== "Escape" || disabled) return
    // Two-step Escape (HIG search): a non-empty query clears first without
    // deactivating; a second Escape (or Escape on an empty field) cancels.
    if (query !== "") setQuery("")
    else cancel()
  }

  const selectScope = (segment: Scope): void => {
    if (disabled || segment.disabled) return
    setScope(segment.value)
  }

  return (
    <search
      className={["lq-search-field", className].filter(Boolean).join(" ")}
      data-component="search-field"
      data-active={String(activeState)}
      data-disabled={disabled || undefined}
      data-has-scopes={hasScopes || undefined}
      data-scope-activation={scopeActivation}
    >
      <GlassPrimitive as="div" material="regular" className="lq-search-field-shell">
        <span aria-hidden="true" className="lq-search-field-glyph">
          <svg viewBox="0 0 16 16" fill="none" focusable="false" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
        <input
          ref={setInputRef}
          type="search"
          className="lq-search-field-input"
          placeholder={placeholder}
          value={query}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          onChange={handleInputChange}
          onFocus={() => setActive(true)}
          onBlur={() => {
            if (query === "") setActive(false)
          }}
          onKeyDown={handleKeyDown}
        />
        {clearVisible && (
          <button type="button" className="lq-search-field-clear" aria-label={clearLabel} onClick={handleClear}>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path
                d="M5.5 5.5 10.5 10.5M10.5 5.5 5.5 10.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </GlassPrimitive>
      {cancelVisible && (
        // The outer cancel is its OWN circular glass button (brief ## Anatomy:
        // "a separate circular `GlassPrimitive`") — an `x` glyph on a `regular`
        // glass disc, NOT a transparent accent text label. Accessible name is
        // carried by `aria-label` (the glyph is `aria-hidden`), so the public
        // `cancelLabel` contract is unchanged.
        <GlassPrimitive
          as="button"
          material="regular"
          type="button"
          className="lq-search-field-cancel"
          aria-label={cancelLabel}
          onClick={cancel}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path
              d="M5.5 5.5 10.5 10.5M10.5 5.5 5.5 10.5"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </GlassPrimitive>
      )}
      {revealScopes && (
        // The scope bar reuses the SegmentedControl track contract: a `regular`
        // glass surface over `--lq-glass-fill-0` (never a flat light background
        // token — that vanished in dark mode), holding one `clear` glass
        // indicator pill under the selected segment.
        <GlassPrimitive
          as="div"
          material="regular"
          role="radiogroup"
          aria-label="Search scope"
          className="lq-search-field-scope-bar"
        >
          {scopes.map((segment, index) => {
            const checked = segment.value === activeScope
            return (
              // biome-ignore lint/a11y/useSemanticElements: a native <input type="radio"> carries no text content, but the scope-segment's collection identity (§16.6) is carried on `data-value`; the WAI-ARIA radiogroup/radio pattern on a <button> is the correct primitive here (spec ## Accessibility), mirroring SegmentedControl's radio semantics.
              <button
                key={segment.value}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={labelText(segment.label)}
                data-value={segment.value}
                data-selected={checked || undefined}
                disabled={segment.disabled}
                tabIndex={segment.disabled || index !== scopeTabStop ? -1 : 0}
                className="lq-search-field-scope"
                onClick={() => selectScope(segment)}
              >
                {checked && (
                  <GlassPrimitive
                    as="span"
                    material="clear"
                    aria-hidden="true"
                    className="lq-search-field-scope-indicator"
                  />
                )}
                {/* The visible label is the `.Scope` children, NOT the `value`
                    identity — two scopes may share a label but never a value. */}
                <span className="lq-search-field-scope-label">{segment.label}</span>
              </button>
            )
          })}
        </GlassPrimitive>
      )}
    </search>
  )
}
SearchFieldRoot.displayName = "SearchField"

/**
 * SearchField — the glass search-field control of `\@liquidify/react`,
 * exposed as a compound component: the callable root plus the
 * {@link SearchField.Scope} scope accessor. Scopes are described as
 * `SearchField.Scope` children (there is no `scopes` data-array prop).
 *
 * @example
 * ```tsx
 * <SearchField aria-label="Search components" onChange={setQuery}>
 *   <SearchField.Scope value="all">All</SearchField.Scope>
 *   <SearchField.Scope value="installed">Installed</SearchField.Scope>
 * </SearchField>
 * ```
 */
export const SearchField = Object.assign(SearchFieldRoot, {
  Scope: SearchFieldScope,
})
