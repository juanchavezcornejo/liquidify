# SearchField

A single-line search-input control rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI's `.searchable(text:placement:prompt:)` +
`.searchScopes(_:activation:)` view modifiers — the system search field.

## Purpose

A user-editable control for entering a search query, with a leading magnifier
glyph, an in-field clear affordance, an optional outer cancel button while
active, and an optional scope bar (a segmented single-select) beneath the field
— the canonical glass search field. It mirrors SwiftUI's `.searchable` modifier
family: `.searchable(text:placement:prompt:)` supplies the query text binding
and the placeholder prompt, and `.searchScopes(_:activation:)` supplies the
scope selection binding and its reveal trigger.

Unlike Toggle/Slider (glass rides the moving thumb) and like TextField (glass
rides the field shell), the SearchField's primary glass surface is the pill
field shell — a translucent frosted refractive capsule with a full-capsule
radius and a hairline border. The outer cancel button is its own circular glass
button, and the scope bar reuses the SegmentedControl material contract (a dark
translucent track with a lighter translucent-grey glass indicator pill). The
query is read by the field's text content and caret, and the scope selection by
the indicator pill's **position**, never by colour alone (ADR-0019).

The signature behaviour is the progressive reveal: an idle pill focuses to show
a caret and an outer cancel button; typing reveals both the in-field clear glyph
and the scope bar; clearing retracts them; cancelling defocuses and restores the
idle pill. There is **no glass magnifier lens** on the field itself — the only
lens motion in the component is the SegmentedControl indicator glide inside the
scope bar.

## Anatomy

DOM root is a `<search>` landmark element (equivalently `<form role="search">`)
that carries the `data-active`, `data-disabled`, and `data-has-scopes` attribute
axes. It is the styling/landmark container and is not itself interactive; **the
public `ref` never targets this landmark** — see below. Inside it, a field row
and (optionally) a scope bar:

1. **Field shell** — a `GlassPrimitive material="regular"` capsule that wraps the
   leading glyph, the native input, and the in-field clear button. The shell is
   the glass surface for this component (the affordance surface, not a thumb). It
   carries the fill, hairline border, and full-capsule radius. `material` is NOT
   a consumer prop (SearchField extends `ControlProps`, ADR-0023).
2. **Leading magnifier glyph** — a decorative `aria-hidden` search icon at the
   field's leading edge, in the secondary label colour.
3. **Native input** — `<input type="search">` (implicit ARIA `searchbox` role).
   The native element provides IME, selection, caret, and platform keyboard
   behaviour a `div[role=searchbox]` cannot. It carries the `placeholder`, the
   resolved `value` / `defaultValue`, `disabled`, and the accessible name via
   `aria-label` / `aria-labelledby`. It is focusable; the landmark is not.
4. **In-field clear button** — a real `<button type="button">` at the field's
   trailing edge, rendered **only when the resolved query is non-empty**
   (never a focusable-but-invisible control). Accessible name `"Clear search"`
   (overridable via `clearLabel`). Tapping it sets the query to `""`, fires
   `onChange("")` and `onClear?()`, and keeps field focus.
5. **Outer cancel button** — a separate circular `GlassPrimitive` glass
   `<button type="button">` trailing the field row, rendered **only while
   active** (see States). Accessible name `"Cancel"` (overridable via
   `cancelLabel`). Tapping it defocuses the field, resets active to `false`, and
   fires `onCancel?()`. Whether it ships at all is `showsCancelButton` (open
   question 3).
6. **Scope bar** — an internal single-select segmented row directly beneath the
   field, rendered only when `scopes` are supplied and the scope-activation
   trigger is met (see Variants · scope activation). It reuses the
   **SegmentedControl material + token contract** verbatim (dark translucent
   track, lighter translucent-grey glass indicator pill that glides on
   selection) rather than re-deriving; it is modelled as a `role="radiogroup"`
   with `role="radio"` segments.

**Ref target (cross-component API charter §4 — a runtime retarget, mirroring
TextField):** the public `ref` attaches to the **native `<input type="search">`
element** — `Ref<HTMLInputElement>`, the primary interactive element — never the
`<search>` landmark. No public `rootRef` is added; the landmark stays reachable
via `.lq-search-field` / `[data-component="search-field"]` for styling only
(audit §8: `ref` forwarded to a documented semantic root — here the searchbox).

**Children role:** SearchField renders no freeform `children`. The scope
collection is supplied as `SearchField.Scope` compound children — each a typed
marker `{ value: string; disabled?: boolean; children: ReactNode }` — read via
`Children.toArray` (filtering to `type === SearchField.Scope`) into the internal
scope model. Segment identity is the `Scope`'s required, **consumer-supplied
stable `value`** (the collection identity AND the React key, resolved through the
shared `shared/collection` contract — never the visible label, audit §16), so
duplicate visible labels are supported while duplicate `value`s are a dev-mode
`console.error` (first wins in production). Non-`SearchField.Scope` children are
a dev-mode `console.error`, filtered in production (charter §8 `items` role).

Storybook page (`Controls/SearchField`) — locked **StorySections** drawn from
the sanctioned `STORY_SECTION_VOCAB` (the brief's proposed "Composition" is not
in the vocabulary, so it resolves to `Content` + `Layout`), each rendered light
+ dark:

| StorySection | Shows |
|--------------|-------|
| States       | idle, focused-empty (cancel shown), typing-filtered (clear + scope bar), cleared, and cancelled/idle — plus a `disabled` field. |
| Content      | field with and without a scope bar; two-scope (`All` / `Installed`) and three-scope collections; custom placeholder. |
| Layout       | the field + scope-bar unit at container-fill width and its trailing-cancel arrangement. |
| Controlled   | a live, controlled field — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed query text. |

No `Sizes` section — SearchField is non-sizable (see Sizes). No `Tint palette`
section — SearchField has no tint axis (see Variants).

## Variants

SearchField has **no visual `variant` prop** — Apple ships one search-field
geometry and one field style. The behavioural axes are instead:

- **`scopeActivation?: "onTextEntry" | "onSearchPresentation"`**, default
  `"onTextEntry"` — governs **when** the scope bar reveals. `"onTextEntry"`
  (the reference render: the bar is absent at bare focus and appears once the
  query is non-empty — `focused-empty.png` has none, `typing.png` has it) is the
  default; `"onSearchPresentation"` reveals it on bare focus/active. Resolved via
  `data-scope-activation` in CSS + the reveal predicate in JS. The bar renders at
  all only when `scopes` are supplied. (Open question 1 — render↔HIG conflict:
  the render says `onTextEntry`, SwiftUI's `.automatic` often shows scopes on
  presentation.)
- **`showsCancelButton?: boolean`**, default `true` on coarse-pointer/touch
  platforms and `false` on fine-pointer (macOS) — governs whether the outer
  cancel button ships. When `false`, only the inline clear affordance is present
  (a standalone web field may not need the outer cancel). (Open question 3.)

The `scopes` collection drives whether the scope bar exists; the scope segments
themselves are always the neutral SegmentedControl glass (no tint). There is
**no `tint` axis** (like SegmentedControl): the field caret and focus ring use
the system accent `--lq-color-accent`, and the scope indicator is neutral glass
— there is no accent to recolour (open question 5, recommend: no tint).

### SwiftUI → React prop map

Built from `developer.apple.com/documentation/swiftui/view/searchable(text:placement:prompt:)`
and the sibling `searchScopes(_:activation:)` page. **Two required controlled
triads** (query text; scope selection) plus **one optional** presentation triad
(active/cancel), each wired through the shared `useControllableState` machine
(ADR-0015/0017). Controlled mode is `value !== undefined` per triad, resolved
per render (audit §8).

| SwiftUI modifier / parameter | React `<SearchField>` prop | Notes |
|------------------------------|----------------------------|-------|
| `.searchable(text:)` `text: Binding<String>` | `value` (controlled) / `defaultValue` (uncontrolled seed, default `""`) + `onChange(next: string)` | String-bearing controlled triad. A `Binding<String>` splits into controlled `value`+`onChange`, or uncontrolled `defaultValue` (read once on mount). `onChange` fires the next full string on every edit and on clear (`""`); never while `disabled`. |
| `.searchable(prompt:)` `prompt: LocalizedStringKey` | `placeholder?: string` | The field's prompt/placeholder text. Demo literal: `"Search components"`. Not a substitute for the accessible name. |
| `.searchable(placement:)` `SearchFieldPlacement` | **not a prop** (out of scope) | Placement is a nav-integration concern; a standalone React field has no nav-bar host. The demo's `.navigationBarDrawer(displayMode: .always)` maps to "always-visible inline field". |
| `.searchScopes($scope) { … }` `scope: Binding` | `scope` (controlled) / `defaultScope` (uncontrolled seed, default the first `Scope`'s `value`) + `onScopeChange(next: string)` | Second controlled triad, a segmented radio-group over the `SearchField.Scope` collection. Selection identity is the item `value`, not its label (SegmentedControl collection contract). Present only when scopes are supplied. |
| `.searchScopes { ForEach { Text().tag(_:) } }` | `SearchField.Scope` compound children (`value`, `disabled?`, `children` label) | Each SwiftUI `.tag(_:)` → a `SearchField.Scope` with a required stable `value` + a visible label (children). Demo scopes: `all="All"`, `installed="Installed"` (raw values are the segment labels). |
| `.searchScopes(_:activation:)` `SearchScopeActivation` (`.automatic`/`.onTextEntry`/`.onSearchPresentation`) | `scopeActivation?: "onTextEntry" \| "onSearchPresentation"` | When the scope bar appears; default `"onTextEntry"` (matches the render). See Variants + open question 1. |
| clear affordance (`x.circle.fill`, system-drawn) | built-in **clear button** + `onClear?()` + `clearLabel?: string` | Not a distinct modifier — the system draws it when text is non-empty. Renders as an in-field `<button>`; clearing sets the query to `""`, fires `onChange("")` then `onClear?()`. |
| cancel affordance (outer "X", system-drawn) | built-in **cancel button** + `showsCancelButton?: boolean` + `onCancel?()` + `cancelLabel?: string` + the optional active triad below | Appears while active; defocuses on tap. |
| — (presentation state, no direct modifier) | `active` (controlled) / `defaultActive` (default `false`) + `onActiveChange(next: boolean)` | **Optional** third triad to externally drive the focused/cancel-visible state. If omitted, active is internally managed off focus/blur. |
| `.disabled(true)` | `disabled?: boolean` | Inherited from `ControlProps`; native `disabled` on the inner input; HIG/TextField dimming fallback (open question 4). |
| Accessible name (SwiftUI label) | `aria-label` / `aria-labelledby` | Required accessible name for the field; the placeholder is not a substitute. |
| — (surface override) | `className?` | The overridable glass-surface class (ADR-0004/0016). |
| — (web-only) | `ref` | `Ref<HTMLInputElement>` → the native `<input type="search">` (see Anatomy). |

`asChild` is **not** on the public surface — SearchField is a fixed
landmark+shell+input+scope-bar structure; merging onto an arbitrary child is not
meaningful (ADR-0016; charter P0.B6 truthful-base rule — a base that silently
discarded it is not inherited, so `asChild=` is a type error, not an
accepted-and-ignored prop; audit §16 no-silently-discarded-props).

## States

State is derived from the resolved query (controlled `value` or internal), the
resolved active flag (controlled `active` or internal, driven off focus/blur),
the resolved scope selection, the `disabled` prop, and the `scopeActivation`
reveal predicate. `data-active` / `data-disabled` / `data-has-scopes` are the
styling hooks; focus itself is conveyed by native `:focus-visible` on the inner
input, not an attribute swap.

| State | Anatomy on screen | Frame |
|-------|-------------------|-------|
| `idle` (inactive) | Rounded glass pill, leading magnifier, placeholder in secondary gray. No clear glyph, no cancel button, no scope bar. `data-active="false"`. | `initial.png` (both) |
| `focused-empty` | Caret shown; outer cancel button present; **no** inline clear (empty text); **no** scope bar yet (under `onTextEntry`). `data-active="true"`, empty query. | `focused-empty.png` |
| `typing` (active, non-empty) | Inline clear glyph present inside the pill; scope bar revealed beneath (under `onTextEntry`); outer cancel present. `data-active="true"`, non-empty query. | `typing.png` (both) |
| `scope-switched` | As `typing`, with the scope indicator pill glided to the newly selected segment. The scope selection is presentational — it does **not** filter (open question 2). | `scope-installed.png` |
| `cleared` (active, empty) | Clear tapped → query `""`; clear glyph and scope bar retract; field keeps focus/caret; the scope **selection persists** as pill state. Visually equal to `focused-empty`. | `cleared-focused.png` |
| `disabled` | Field fill dimmed/desaturated, text lower-contrast, shape unchanged; native `disabled` removes the input from tab order; clear/cancel buttons absent. `data-disabled`. (No sim frame — HIG/TextField dimming fallback, open question 4.) | — |

State transition matrix (complete):

| From / Event | To | Trigger |
|--------------|----|---------| 
| `idle` → `focused-empty` | `focused-empty` | Field gains focus (tap/click/`Tab`) with an empty query; active resolves `true`. |
| `idle` → `typing` | `typing` | Field gains focus with a pre-seeded non-empty query (controlled `value`/`defaultValue`). |
| `focused-empty` → `typing` | `typing` | User types → query becomes non-empty; clear glyph + scope bar reveal (under `onTextEntry`). |
| `focused-empty` → `idle` | `idle` | Cancel tapped, or blur with empty query; active resolves `false`. |
| `typing` → `scope-switched` | `scope-switched` | User selects a different scope segment; `onScopeChange` fires; indicator glides. |
| `scope-switched` → `typing` | `typing` | Continued typing (still non-empty); no scope re-selection. |
| `typing` → `cleared` | `cleared` | Clear tapped or query edited to `""`; `onChange("")` (+ `onClear?()` on the button); clear glyph + scope bar retract; focus retained. |
| `cleared` → `typing` | `typing` | User types again → query non-empty; affordances re-reveal. |
| `cleared` → `idle` | `idle` | Cancel tapped, or blur with empty query. |
| `typing` → `idle` | `idle` | Cancel tapped (defocus + reset); `onCancel?()`; scope bar + cancel button retract. |
| `any` → `disabled` | `disabled` | `disabled` prop set `true`; if focused, the input blurs (focus leaves alongside tab-order removal). |
| `disabled` → `idle` | `idle` | `disabled` prop cleared. |

Under `scopeActivation="onSearchPresentation"` the scope bar reveals on the
`idle` → `focused-empty` transition (bare focus) instead of on first non-empty
text; every other transition is unchanged. State is not colour-only: active is
conveyed by the presence of the cancel button + caret, the scope selection by
indicator position, and disabled by lowered text contrast (ADR-0019).

## Sizes

**Not sizable.** `SearchFieldProps extends ControlProps` (ADR-0023) — no `size`
axis and no `SearchFieldSize` type; geometry is fixed. The
`size_sized_controls_only` checker is satisfied because the base never reaches
`SizedControlProps`. The reference (`SearchFieldDemo.swift`) exercises no
`controlSize` axis and no `VariantGrid`/`SizeSweep` sweep — Apple ships a single
search-field geometry (mirroring TextField, likewise non-sizable). On coarse
pointers the field, the clear button, and the cancel button each clamp their hit
target up to `--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover:
none)`, so no affordance falls below the touch floor. No value from the
`SIZE_SCALE` (`mini · small · regular · large · xlarge`) is surfaced, and there
is no `Sizes` StorySection.

**No `labelProps`.** Like TextField, the native `<input>` cannot nest the
internal `Text` primitive, so there is no per-instance typography seam to route
— the field renders on the same `body` type-ramp token trio as `<Text
variant="body">` (see Tokens · parity). Scope-segment labels route through the
SegmentedControl `Text` path internally.

## Interaction

- **controlled: yes — two required triads + one optional.** All three run
  through the shared `useControllableState` machine (audit §6.1/§8); mode is
  `value !== undefined` (resp. `scope`, `active`) per triad, resolved per
  render. Switching a triad between controlled and uncontrolled after mount is a
  dev-mode `console.error` (the `useControllableState` mode guard).
  1. **Query text** — `value?: string` (controlled) / `defaultValue?: string`
     (uncontrolled seed, read once, default `""`) + `onChange?(next: string)`.
     `onChange` fires the next string on every edit and on clear (`""`), in both
     modes, never while `disabled`. `defaultValue` changes after mount are
     ignored; a parent-driven `value` change never calls `onChange`.
  2. **Scope selection** — `scope?: string` (controlled) / `defaultScope?:
     string` (uncontrolled seed, default the first `SearchField.Scope`'s
     `value`) + `onScopeChange?(next: string)`. Present only when scopes are
     supplied. Selection identity is the item `value` (never the label);
     resolved through `shared/collection` (`resolveCollection` + `resolveActiveId`
     keyed on `value`). Missing/absent selection shows no checked segment and
     rests the pill hidden at index 0 (SegmentedControl semantics).
  3. **Active / presentation (optional)** — `active?: boolean` (controlled) /
     `defaultActive?: boolean` (default `false`) + `onActiveChange?(next:
     boolean)`. If omitted, active is internally managed off focus/blur. Focus
     resolves `true`; blur with an empty query and cancel both resolve `false`.
- **Scope semantics (presentational, open question 2):** the scope selection is
  **purely presentational** — it drives the indicator + `onScopeChange` and does
  **not** filter the query results. The caller owns filtering (recommended;
  matches the demo where `scope` is stored-but-unused). SearchField ships no
  built-in filtering contract.
- **Pointer / touch:** clicking/tapping the field shell focuses the native
  input; tapping the clear button clears; tapping the cancel button defocuses.
  The native element handles all text-editing pointer events (selection,
  double/triple-click). 44pt minimum hit target on coarse pointers for the
  field and both buttons.
- **Keyboard map:**
  - Type → edits the query, fires `onChange`, reveals affordances (under
    `onTextEntry`) once non-empty.
  - `Escape` → **two-step** (macOS/HIG search convention, open question 7):
    first press clears a non-empty query (`onChange("")`); a second `Escape` (or
    `Escape` on an already-empty field) cancels/defocuses (`onCancel?()`,
    active → `false`).
  - `Enter` → submits the enclosing `<search>`/`<form>` (native default); a
    dedicated `onSubmit` is deferred (mirrors TextField).
  - `Tab` → moves to the in-field clear button (when present), then to the outer
    cancel button (when present), then out; the scope-bar segments are a single
    roving-tabindex stop navigated with `←`/`→`/`↑`/`↓` (APG radiogroup).
- **Focus order:** input → clear button (when present) → cancel button (when
  active) → scope bar, in natural DOM order. `disabled` uses native `disabled`
  (removes the input from tab order); disabling a focused field **blurs** it so
  focus does not linger.
- **No liquid-lens on the field** — unlike Toggle/Slider there is no draggable
  thumb and no field magnifier. The only lens motion is the SegmentedControl
  indicator glide inside the scope bar (engine-owned).
- **Motion:** the outer cancel button cross-fades in on activate and out on
  cancel; the scope bar slides/fades in on reveal and retracts on clear/cancel;
  the scope indicator glides on selection (the SegmentedControl liquid-lens
  glide). All timing is `--lq-duration-*` / `--lq-easing-*`; timings not
  observed in the post-`settle()` frames are inference (ADR-0027).
  `prefers-reduced-motion: reduce` cross-fades/instants the scope-bar reveal and
  snaps the indicator (engine idle mode) — no component work beyond the
  media-query gate.

## Accessibility

- **Search landmark:** the root is a `<search>` element (or `<form
  role="search">`) — the WAI-ARIA APG Search landmark pattern. When more than
  one search region can exist on a page, give it an accessible name via
  `aria-label`.
- **Search input:** the native `<input type="search">` carries the implicit ARIA
  `searchbox` role — the APG-recommended path, giving IME, selection, caret, and
  platform keyboard behaviour a `div[role=searchbox]` cannot. A required
  accessible name is supplied via `aria-label` / `aria-labelledby`; the
  `placeholder` is not a substitute for a name.
- **Clear button:** a real `<button type="button">` with an accessible name
  (`clearLabel`, default `"Clear search"`); keyboard-reachable; rendered only
  when the query is non-empty (never a focusable-but-invisible control).
- **Cancel button:** a real `<button type="button">` with an accessible name
  (`cancelLabel`, default `"Cancel"`); rendered only while active (and only when
  `showsCancelButton`).
- **Scope bar:** a single-select group modelled as `role="radiogroup"` with
  `role="radio"` + `aria-checked` segments (the SegmentedControl pattern, not
  `tablist` — no associated panels). A required group accessible name
  (`aria-label`, e.g. `"Search scope"`). Selection is conveyed by indicator
  **position** + `aria-checked`, never colour alone (ADR-0019). Roving tabindex:
  exactly one segment tabbable; `←/→/↑/↓` move focus AND selection; `Home`/`End`
  jump to first/last; disabled segments skipped.
- **Keyboard:** standard text-editing keys on the input; the two-step `Escape`
  (clear, then cancel); `Enter` submits the enclosing form; `Tab` order as in
  Interaction.
- **Focus ring:** `:focus-visible` per WCAG 2.2 SC 2.4.13 on the input and each
  button and roving scope segment — a `--lq-color-bg-primary` inner halo + a
  `--lq-color-accent` outer ring (no tint axis, so the ring is always the system
  accent). Inferred (no focus frame capturable, ADR-0027).
- **Color-only** (ADR-0019): active (cancel button + caret), scope selection
  (indicator position), and disabled (lowered contrast) are conveyed by
  position/opacity/text, not colour alone — satisfied by construction.
- **Contrast:** placeholder secondary-gray vs field follows HIG label pairings
  (`--lq-color-label-secondary` / fill); per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
`px`/`em`/`pt`/`cm`/`mm`/`pc`/`in` or colour literals anywhere in component
source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute selectors in
component CSS, not inline `style` (only `--lq-*` custom-prop writes via the
`GlassPrimitive` engine surface are permitted inline).

- **`--lq-search-field-pad`** — the one padding token feeding both axes
  (ADR-0026); sets `padding-inline` and `padding-block` of the glass field
  shell. Composed from `--lq-space-*`.
- **Field shell fill:** translucent adaptive fill inverting light ↔ dark —
  near-white translucent (light) / charcoal translucent (dark), the diagonal
  backdrop bleeding through. Token:
  `light-dark(var(--lq-color-fill-primary-light), var(--lq-color-fill-primary-dark))`.
- **Field shell border:** hairline separator in both schemes — `--lq-color-separator`.
- **Field corner radius:** `--lq-radius-full` (full-capsule pill — unlike
  TextField's `--lq-radius-md`).
- **Field glass material:** `GlassPrimitive material="regular"`; `material` is
  NOT a consumer prop (extends `ControlProps`, ADR-0023).
- **Leading magnifier glyph + placeholder text:** secondary label token
  `light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))`
  (mid-gray both themes).
- **Content typography (Text `body` parity, ADR-0028):** the native `<input>`
  cannot nest the `Text` primitive, so it renders on the same `body` type-ramp
  token trio as `<Text variant="body">` — `--lq-font-size-body` /
  `--lq-line-height-body` / `--lq-letter-spacing-body` (over
  `--lq-font-family-sans`) — so a `LiquidTokenProvider` override flows in
  uniformly.
- **Typed content text:** primary label token
  `light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))`
  (near-black light / near-white dark).
- **Caret / accent (no tint axis):** `--lq-color-accent` (the system blue,
  `light-dark(var(--lq-color-system-blue-default-light), var(--lq-color-system-blue-default-dark))`
  under the cascade). SearchField exposes no `tint` prop and writes no
  `data-tint`.
- **In-field clear glyph:** filled-circle glyph in the secondary label colour on
  a subtle chip fill (`--lq-color-fill-secondary` / `--lq-color-separator`).
- **Outer cancel button:** its own circular `GlassPrimitive` surface (glass
  owned by the engine); radius `--lq-radius-full`; geometry from `--lq-space-*`
  and the shared `--lq-hit-target-touch` clamp.
- **Scope bar (SegmentedControl token reuse):** the scope bar reuses the
  SegmentedControl track + indicator tokens verbatim — the dark translucent
  track (`--lq-glass-fill-0` over the ambient material, `--lq-radius-pill`), the
  lighter translucent-grey glass indicator pill
  (`--lq-segmented-control-indicator-alpha` + `--lq-shadow-ambient-1`), the
  selected/unselected label tokens (`--lq-color-label-primary` /
  `--lq-color-label-secondary`), and the lens custom props
  (`--lq-lens-progress`, `--lq-lens-x`, `--lq-lens-stretch`) written by the
  engine `useLiquidLens`. SearchField adds no new scope-bar geometry tokens; it
  parameterises the shared SegmentedControl surface.
- **Disabled:** reduced opacity/saturation on fill + text via `[data-disabled]`,
  mirroring TextField/Toggle dimming.
- **Geometry:** `--lq-search-field-pad` (both axes), `--lq-space-*` for the field
  row height and the field↔scope-bar gap (`--lq-search-field-scope-gap`),
  `--lq-hit-target-touch` (44pt coarse clamp), `--lq-radius-full`.
- **Focus ring:** `--lq-color-bg-primary` (inner halo) + `--lq-color-accent`
  (outer ring; always system accent — no tint).
- **Motion:** `--lq-duration-*` / `--lq-easing-*` for the cancel-button
  cross-fade and the scope-bar reveal/retract; the scope indicator glide is
  engine-owned via the lens custom props.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and handled
  by the token cascade — every colour token has an `-ic` sibling and the
  component hand-names none.

There is no four-layer glass surface authored by the component: the field
shell's and cancel button's glass is owned by the engine through
`GlassPrimitive`, and the scope bar's through the shared SegmentedControl
surface. SearchField never references `--lq-glass-*` directly. Any token gap is
closed by adding a semantic token to `@liquidify/tokens` and amending this
section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp, the touch-default `showsCancelButton=true`, and the iOS system-blue caret
are the iOS overrides; both light and dark schemes are required). The reference
is the iPhone 17 Pro (iOS 26) demo-app (ADR-0027).

**iOS / iPadOS (HIG: Searching — iOS/iPadOS,
`developer.apple.com/design/human-interface-guidelines/searching`):** the pill
field uses the adaptive translucent frosted fill with a hairline separator;
focus reveals the outer cancel button (`showsCancelButton` defaults `true` on
touch); typing reveals the inline clear glyph and (under `onTextEntry`) the
scope bar. Touch hit targets clamp to 44pt.

**macOS (HIG: Search fields — macOS,
`developer.apple.com/design/human-interface-guidelines/search-fields`):** the
same token set; the field uses the platform caret and focus ring; the outer
cancel button defaults **off** on fine pointers (the inline clear is the primary
affordance); no 44pt clamp on mouse platforms.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (SearchField
has none). The component renders at its single fixed geometry inside each
viewport; the matrix asserts every (platform, viewport) cell is visited by the
e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default field (idle, light + dark, no
scopes) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and the active/typing/scope-bar parametrisation are a
v0.1 follow-up (LQ-tbd), consistent with Toggle/Slider/TextField.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   field (idle, light + dark, no scopes) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤
   0.005. Full (platform × state × scope-count) matrix coverage is the v0.1
   follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, `padding_symmetry.py`,
   `story_sections.py`, and `mutation_probe.py` all green (`SearchFieldProps`
   extends `ControlProps`, declares no `material`/`perf`/`size`/`tint`, exposes
   the two required controlled triads via `useControllableState`, and forwards
   `ref` as `Ref<HTMLInputElement>` to the native `<input type="search">`).
7. Phase-3 failing-first suites are green: the **controlled matrix** for the
   query triad (`describeControlledStateContract<string>` — later-`defaultValue`
   ignored, mode-switch dev warning, parent-driven change fires no `onChange`)
   and, when scopes are present, for the scope triad; the **collection identity**
   scenarios (missing/bogus scope selects nothing, duplicate `value` dev-error +
   first-wins, duplicate labels independently selectable, non-`Scope` children
   dev-error + filtered, empty/single/all-disabled edges, remove/reorder
   re-resolve by `value`); the **callback truth** assertions (one `onChange` per
   edit + on clear, one `onScopeChange` per accepted change, never while
   `disabled`); the **presentation** assertions (focus/blur drive active when
   uncontrolled, controlled `active` never self-mutates, two-step `Escape`); and
   the **ref-truthfulness** suite (`ref` resolves to the native `<input>`,
   `ref.current.focus()` focuses the field, callback ref nulls on unmount).

## Out of scope

- **`size` axis** — `SearchFieldProps extends ControlProps`, never
  `SizedControlProps` (ADR-0023). Apple ships a single search-field geometry.
- **`tint` axis** — no accent to recolour: the caret/focus ring use the system
  `--lq-color-accent` and the scope indicator is neutral glass; `tint` lives only
  on the opt-in `TintableControlProps` mixin, which SearchField does not mix in,
  so `tint=` is a type error and no `data-tint` is written (open question 5).
- **Search placement** (`SearchFieldPlacement` — `.navigationBarDrawer` /
  `.toolbar` / `.navigationTitle` / `.sidebar`) — a nav-integration concern with
  no standalone-web host; the field is always an inline always-visible field.
- **Built-in filtering** — the scope selection and query are presentational;
  the caller owns filtering (open question 2). No results list, no
  `results`/`suggestions` prop, no search-token/`.searchable(tokens:)` surface.
- **`onSubmit` callback** — `Enter` submits the enclosing form via native
  default; a dedicated `onSubmit` is deferred (mirrors TextField).
- **Overlay/suggestions popover** — SearchField renders no dropdown, dialog, or
  suggestions overlay; it is an inline field, so it introduces **no bespoke
  portal** (audit §16 — a future suggestions surface must compose over the
  shared `Popup`/`Overlay` primitives, not a new portal).
- **`asChild` / Slot composition** — the control is a fixed
  landmark+shell+input+scope-bar structure; merging onto an arbitrary child is
  not meaningful (ADR-0016). Not inherited from any base (P0.B6 truthful-base
  rule); `asChild=` is a compile error.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the scope indicator glide is
  the engine's custom-property motion, no shader.
- **`div[role=searchbox]`** — rejected in favour of the native `<input
  type="search">` for IME, selection, caret, and platform keyboard fidelity.

---

**Spec draft (unlocked — awaiting human sign-off):** LQ-audit-phase-5 · Phase 5.
Carries 7 open questions forward (scope-bar trigger default, scope filtering
semantics, cancel-button shipping, disabled visuals, tint axis, StorySection
names, two-step Escape) — see the inline `(open question N)` markers.
