---
title: SearchField
ticket: LQ-746
status: stable
---

# SearchField

## Overview

SearchField is the glass single-line search-input control of the
`@liquidify/react` package — the web analogue of SwiftUI's
`.searchable(text:placement:prompt:)` + `.searchScopes(_:activation:)` view
modifiers (the system search field).

It renders a `<search>` landmark wrapping a `regular`-material glass pill
field shell — leading magnifier glyph, native `<input type="search">`, and an
in-field clear button — plus an optional outer cancel button and an optional
scope bar (a `role="radiogroup"` reusing the SegmentedControl collection
contract).

The signature behaviour is the progressive reveal: an idle pill focuses to
show a caret and the outer cancel button; typing reveals both the in-field
clear glyph and the scope bar; clearing retracts them; cancelling defocuses
and restores the idle pill. Query text, scope selection, and active/
presentation state are three independent controlled/uncontrolled triads,
each following the library's shared `value !== undefined` convention.

Resolved iOS-faithful (ADR-0014/ADR-0027, autonomous Phase-5 run,
2026-07-16): the scope bar reveals `onTextEntry` by default (absent at bare
focus, present once the query is non-empty), and the outer cancel button
ships whenever the field is active (`showsCancelButton` defaults `true`) —
the sim shows it on focus, unlike the macOS HIG idiom. It is never
CSS-hidden on fine pointers; a fine-pointer host may opt out via
`showsCancelButton={false}`.

## Props

SearchField extends `ControlProps<HTMLInputElement>` — it is a non-sizable,
non-tintable control: no `size`/`tint`/`material`/`perf` axis (the field
shell's glass is a fixed engine detail), and no `asChild` (the field is a
fixed landmark+shell+input+scope-bar structure — SearchField does not
extend `SlottableProps`).

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `value` | `string` | — | Controlled query text. Passing this switches the query triad to controlled mode. |
| `defaultValue` | `string` | `""` | Uncontrolled seed for the query text (read once on mount; ignored once `value` is supplied). |
| `onChange` | `(next: string) => void` | — | Fires with the next full query string on every edit and on clear (`""`); never while `disabled`. |
| `placeholder` | `string` | — | The field's prompt/placeholder text. Not a substitute for the accessible name. |
| `children` | `ReactNode` | — | 0..N `SearchField.Scope` children describing the scope bar. Non-`.Scope` children are a dev-mode `console.error`, filtered in production. |
| `scope` | `string` | — | Controlled scope selection (present only when `.Scope` children are supplied). Identity is the scope's `value`, never its label. |
| `defaultScope` | `string` | first `.Scope`'s `value` | Uncontrolled seed for the scope selection (ignored once `scope` is supplied). |
| `onScopeChange` | `(next: string) => void` | — | Fires with the next selected scope's `value` whenever the scope selection moves. Presentational only — the caller owns filtering. |
| `scopeActivation` | `"onTextEntry" \| "onSearchPresentation"` | `"onTextEntry"` | Governs when the scope bar reveals. |
| `active` | `boolean` | — | Controlled active/presentation state. If omitted, active is internally managed off focus/blur. |
| `defaultActive` | `boolean` | `false` | Uncontrolled seed for the active state (ignored once `active` is supplied). |
| `onActiveChange` | `(next: boolean) => void` | — | Fires with the next boolean whenever the active/presentation state resolves. |
| `showsCancelButton` | `boolean` | `true` | Governs whether the outer cancel button ships while active. |
| `onCancel` | `() => void` | — | Fires when the outer cancel button is tapped (defocus + reset). |
| `onClear` | `() => void` | — | Fires when the in-field clear button is tapped (query resets to `""`). |
| `clearLabel` | `string` | `"Clear search"` | Accessible name override for the in-field clear button. |
| `cancelLabel` | `string` | `"Cancel"` | Accessible name override for the outer cancel button. |
| `disabled` | `boolean` | `false` | Sets the native `disabled` attribute on the inner input — removed from the tab order, all interaction suppressed. |
| `aria-label` | `string` | — | Required accessible name for the field (with `aria-labelledby`, one of the two is required). The `placeholder` is not a substitute. |
| `aria-labelledby` | `string` | — | Required accessible name for the field, via a referenced element. |
| `ref` | `Ref<HTMLInputElement>` | — | Forwards to the native `<input type="search">` — never the `<search>` landmark. |

`SearchField.Scope` (one scope bar segment, passed as a child):

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `value` | `string` | — | Stable, unique collection identity **and** the controlled value committed when this scope is selected. Duplicate values across `.Scope`s are a dev-mode `console.error` (first wins in production). |
| `disabled` | `boolean` | — | When `true`, the scope is greyed, ignores taps, and is keyboard-skipped. |
| `children` | `ReactNode` | — | Visible scope segment label. |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`) — SearchField declares no `size`/`tint`/`material`/
`perf`/`asChild`.

## Controlled / uncontrolled

SearchField runs three independent triads through the same convention —
pass the value prop to go controlled, omit it to let the component manage
its own state.

```tsx
// Uncontrolled query
<SearchField aria-label="Search components" defaultValue="glass" onChange={(next) => console.log(next)} />

// Controlled query
function Example() {
  const [query, setQuery] = useState("")
  return <SearchField aria-label="Search components" value={query} onChange={setQuery} />
}
```

The scope and active/presentation triads follow the identical pattern via
`scope`/`defaultScope`/`onScopeChange` and `active`/`defaultActive`/
`onActiveChange`. See the
[controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows.

## Composition recipe

```tsx
function CatalogSearch() {
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState("all")

  return (
    <SearchField
      aria-label="Search components"
      placeholder="Search components"
      value={query}
      onChange={setQuery}
      scope={scope}
      onScopeChange={setScope}
    >
      <SearchField.Scope value="all">All</SearchField.Scope>
      <SearchField.Scope value="installed">Installed</SearchField.Scope>
      <SearchField.Scope value="beta" disabled>
        Beta
      </SearchField.Scope>
    </SearchField>
  )
}
```

## Fidelity notes

- The scope bar reuses the SegmentedControl track contract: a `regular`
  glass surface holding one `clear`-glass indicator pill under the selected
  segment, never a flat light background token.
- The outer cancel button is its own circular glass button (a `regular`
  glass disc with an `x` glyph), not a transparent accent text label.
- Two-step Escape: a non-empty query's first Escape clears the query
  without deactivating; a second Escape (or Escape on an already-empty
  field) cancels — matching the HIG search idiom.
- The scope bar and cancel button are resolved iOS-faithful per ADR-0014/
  ADR-0027: the cancel button ships by default on focus (`showsCancelButton`
  defaults `true`), and the scope bar defaults to revealing `onTextEntry`
  rather than only on full search presentation.
- Scope filtering is presentational only — SearchField does not filter or
  own the query results; the consuming app applies `scope`/`value` itself.

## Browser notes

The native `<input type="search">` supplies the platform's built-in search
affordances (e.g. the native results-clear `x` in some engines); SearchField
supplies its own in-field clear button on top, so expect at most one visible
clear affordance per engine. No engine-specific glass trade-offs beyond the
catalog-wide [browser support](/guide/browser-support) floor.
