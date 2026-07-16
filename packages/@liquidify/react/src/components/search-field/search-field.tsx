"use client"

/**
 * SearchField — the glass single-line search-input control of the
 * `\@liquidify/react` package (LQ-746).
 *
 * The web analogue of SwiftUI's `.searchable(text:placement:prompt:)` +
 * `.searchScopes(_:activation:)` view modifiers — the system search field.
 * A `<search>` landmark wrapping a `GlassPrimitive material="regular"` pill
 * field shell (leading magnifier glyph, native `<input type="search">`,
 * in-field clear button), an optional outer circular cancel button, and an
 * optional scope bar (a `role="radiogroup"` reusing the SegmentedControl
 * material contract).
 *
 * **Pre-implementation skeleton** (TDD red, component-agent-preamble §5): this
 * file declares SearchField's full public API per `spec.md`, but does not yet
 * wire the glass surface, the clear/cancel affordances, the scope bar, the
 * active/presentation state machine, or the two-step `Escape` keymap. Every
 * assertion in `search-field.test.tsx` / `search-field.e2e.spec.ts` that
 * exercises those behaviours is expected to fail (red) against this stub —
 * the failing suite lands first (this commit); `/implement` makes it green
 * next (`tdd_ordering`).
 *
 * @remarks
 * Spec: LQ-746. `SearchFieldProps extends ControlProps` (ADR-0023) — no
 * `size`/`tint`/`material`/`perf` axis; geometry and material are fixed
 * engine details. Two required controlled triads (query text, scope
 * selection) plus one optional (active/presentation), all resolved through
 * the shared `useControllableState` machine (ADR-0015/0017). The public
 * `ref` targets the native `<input type="search">` — never the `<search>`
 * landmark (cross-component API charter §4).
 *
 * @example
 * ```tsx
 * <SearchField aria-label="Search components" placeholder="Search components" onChange={setQuery}>
 *   <SearchField.Scope value="all">All</SearchField.Scope>
 *   <SearchField.Scope value="installed">Installed</SearchField.Scope>
 * </SearchField>
 * ```
 */
import type { ReactElement, ReactNode, Ref } from "react"
import type { ControlProps } from "../../liquid-component-props"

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
   * Governs whether the outer cancel button ships.
   *
   * @defaultValue `true` on coarse-pointer/touch platforms, `false` on fine-pointer (macOS)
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

/**
 * SearchField — the glass search-field control of `\@liquidify/react`. See
 * {@link SearchFieldProps}.
 *
 * @remarks
 * Skeleton stub (LQ-746 TDD red) — see the module remarks above. Renders a
 * bare `<search>` landmark wrapping a plain native `<input type="search">`
 * carrying only `placeholder` / `disabled` / the accessible name / `ref`;
 * every other prop (`value`/`defaultValue`/`onChange`, the scope triad, the
 * active triad, the clear/cancel affordances, `scopeActivation`) is a
 * deliberate no-op in this stub — the failing suite exercises them.
 */
const SearchFieldRoot = ({
  placeholder,
  disabled = false,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: SearchFieldProps): ReactElement => {
  // TODO(LQ-746 /implement): query/scope/active controlled triads
  // (useControllableState), the clear + cancel affordances, the scope bar
  // (resolveCollection over SearchField.Scope children), scopeActivation
  // reveal predicate, the two-step Escape keymap, and the glass surface
  // (GlassPrimitive). `className` / `disabled` / `placeholder` / the
  // accessible name / `ref` are already wired onto the stub input
  // (public_prop_consumption, P0.B6) so a consumer never gets a silent no-op
  // on those axes even before the full behaviour lands.
  return (
    <search
      className={["lq-search-field", className].filter(Boolean).join(" ")}
      data-active={false}
      data-disabled={disabled || undefined}
    >
      <input
        ref={ref}
        type="search"
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        className="lq-search-field-input"
      />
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
