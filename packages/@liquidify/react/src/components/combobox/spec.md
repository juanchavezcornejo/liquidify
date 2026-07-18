# Combobox

An editable value-selection control rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. It has **no first-class SwiftUI analogue** — SwiftUI ships select-only
`Picker(.menu)` and free-text `TextField`, but no editable-field-plus-list
control — so it is **design-driven** off Apple HIG *Combo Boxes* (design-intent
authority, ADR-0005), AppKit `NSComboBox` (the naming surface), and the WAI-ARIA
APG *editable combobox with list autocomplete* pattern (the interaction/a11y
contract). Precedent for a design-driven build with no captured simulator frame:
DatePicker (LQ-738).

## Purpose

A user-editable text field a person can **type free text into**, paired with a
**filterable list of suggestions** that drops down beneath it in a floating
frosted-glass panel. Choosing a suggestion fills the field; typing a value the
list does not contain is still accepted and committable. This is the control a
select-only Picker is not: the trigger **is an editable `<input>`**, and the
committed value may be free text not present in the list.

The combobox composes two in-repo precedents rather than re-deriving them: the
editable glass **field body** of TextField/SearchField (a `--lq-radius-md`
translucent regular-glass rounded-rect, not a full pill), and the floating
frosted **`Popup` listbox** of `MenuRow` options used by Picker `variant="menu"`.
It is wired to the APG editable-combobox keyboard/ARIA contract, whose defining
divergence from Picker's `menu` style is that **DOM focus never leaves the
input** — option navigation moves only `aria-activedescendant`, never focus.

The value is read by the field's text content and caret, and the active/committed
option by the row's **checkmark glyph** and active-row fill **position**, never
by colour alone (ADR-0019). The dropdown panel is intentionally visually
identical to the Picker-menu frosted `Popup.Content` panel; its material anchor
is the Pop-up Button reference render
(`refs/sim/pop-up-button/light/menu-style-picker--open.png`), used as a
**non-editable visual anchor only** — a pop-up button is select-only, a combobox
is editable (open question 10).

## Anatomy

DOM root is a wrapper `<div>` carrying `data-open`, `data-disabled`, and
`data-autocomplete` attribute axes. It is the styling container and is not itself
interactive; the public `ref` never targets it — see below. Inside it, a field
shell and a floating popup listbox:

1. **Field shell** — a `GlassPrimitive material="regular"` rounded-rect (radius
   `--lq-radius-md`, a text field **not** a capsule — mirrors TextField, unlike
   SearchField's pill) that wraps the native input and the trailing disclosure
   chevron. The shell is the glass surface for the field body (the affordance
   surface, not a thumb). It carries the adaptive fill, hairline border, and the
   `--lq-radius-md` radius. `material` is NOT a consumer prop (Combobox extends
   `ControlProps`, ADR-0023).
2. **Native input** — `<input type="text" role="combobox">`. The native element
   provides IME, selection, caret, and platform keyboard behaviour a
   `div[role=combobox]` cannot (the TextField/SearchField native-element
   rationale). It carries `placeholder`, the resolved `value` / `defaultValue`,
   native `disabled`, and the accessible name via `aria-label` /
   `aria-labelledby`. It is the focusable element and holds DOM focus at all
   times while the control is active.
3. **Trailing disclosure chevron** — a real out-of-tab-order
   `<button type="button" aria-label="Show suggestions" tabindex="-1">` at the
   field's trailing edge that toggles the popup (pointer users can click to open;
   `Tab` stays a single stop on the input — APG note). Recommended over an
   `aria-hidden` decoration so pointer users have an open affordance (open
   question 8). Its up/down chevron glyph is `aria-hidden`.
4. **Popup listbox** — the floating frosted-glass suggestions panel, rendered by
   the shared **`Popup`** compound primitive (`src/shared/popup.tsx` — never a
   bespoke portal; audit §16). `Popup.Content` carries `role="listbox"` with a
   `GlassPrimitive material="frosted"` surface (radius `--lq-radius-large`, drop
   shadow `--lq-shadow-ambient-*`), reusing the Picker-menu contract verbatim.
   Inside it, each option is a shared **`MenuRow`** rendered as a
   `<div role="option">` with `aria-selected` on the committed option; the
   active option (tracked by `aria-activedescendant`) carries a subtle hover/
   active fill, and the committed option shows a leading **checkmark** glyph in
   the reserved leading slot (`aria-hidden`).

**Ref target (cross-component API charter §4 — a runtime retarget, mirroring
TextField/SearchField):** the public `ref` attaches to the **native
`<input type="text">` element** — `Ref<HTMLInputElement>`, the primary
interactive element and the documented semantic root (audit §8) — never the
wrapper `<div>`. No public `rootRef` is added; the wrapper stays reachable via
`.lq-combobox` / `[data-component="combobox"]` for styling only.

**Children role: none.** The suggestion collection is supplied via the `items`
prop, never as JSX children (charter §8). Each `ComboboxItem` carries a required,
**consumer-supplied stable `id`** (the collection identity AND React key,
resolved through `shared/collection` — never the visible label or the `value`
string, audit §16), so duplicate labels or duplicate `value` strings are
supported while a duplicate `id` is a dev-mode `console.error` (first wins in
production). The shared `Popup` primitive owns all portal rendering, positioning,
Escape-dismiss, outside-pointerdown dismiss, and focus behaviour — Combobox never
re-implements these (ADR-0016; audit §16).

Storybook page (`Controls/Combobox`) — locked **StorySections** drawn from the
sanctioned `STORY_SECTION_VOCAB` (the brief's proposed "Autocomplete" is not in
the vocabulary, so it resolves to `Content`; open question 9), each rendered
light + dark:

| StorySection | Shows |
|--------------|-------|
| States       | idle/closed, focused/closed, open-filtering (active option highlighted), committed free text, committed option (checkmark), no-matches, and a `disabled` field. |
| Content      | the three `autocomplete` modes (`"list"` default, `"both"` inline tail, `"none"` static list); short vs long (scrolling) collections; custom placeholder. |
| Controlled   | a live, controlled field — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed text. |

No `Sizes` StorySection — Combobox is non-sizable (see Sizes). No `Tint palette`
section — Combobox has no tint axis (see Variants).

## Variants

Combobox has **no visual `variant` prop** — Apple/AppKit ships one combo-box
geometry and one field style. The one behavioural axis is:

- **`autocomplete?: "list" | "both" | "none"`**, default `"list"` — governs the
  completion behaviour, mapped 1:1 to `aria-autocomplete`. `"list"` (recommended
  default, popup-only, least-surprising on the web) filters the popup only, the
  typed string staying the value unless a suggestion is picked; `"both"` adds an
  inline completion tail (the top suggestion's untyped remainder rendered as a
  native selected text range after the caret — the AppKit `completes = true`
  behaviour); `"none"` is a free-text field with a static, unfiltered list.
  Resolved via `data-autocomplete` in CSS + the completion predicate in JS. (Open
  question 7 — recommend `"list"` default with `"both"` opt-in.)

There is **no `tint` axis** (like Picker/SearchField): the caret, selection, and
focus ring use the system accent `--lq-color-accent`; the checkmark is the accent
too — there is no consumer accent to recolour (`tint` lives only on the opt-in
`TintableControlProps` mixin, which Combobox does not mix in).

### SwiftUI → React prop map

There is **no `developer.apple.com/documentation/swiftui/<component>` page** for
a combobox (design-driven; open question 1). This table maps the AppKit
`NSComboBox` surface + the SwiftUI `TextField` idiom + the APG editable-combobox
contract to React props, and is the source of truth for the public API vocabulary.
**Two required controlled triads** (field text; popup presentation) plus **one
optional** `onSelect(item)` callback, each wired through the shared
`useControllableState` machine (ADR-0015/0017). Controlled mode is
`value !== undefined` (resp. `open`) per triad, resolved per render (audit §8).

| SwiftUI/AppKit surface | React `<Combobox>` prop | Notes |
|------------------------|-------------------------|-------|
| `NSComboBox.stringValue` / `TextField(text: Binding<String>)` | `value?: string` (controlled) / `defaultValue?: string` (uncontrolled seed, default `""`) + `onChange?(next: string)` | **String-bearing controlled triad** via `useControllableState`. The field is free-text: `value` is the literal typed/committed string, **not** an item id (open question 2). A `Binding<String>` splits into controlled `value`+`onChange` or read-once `defaultValue`. `onChange` fires the next full string on every edit and on commit (free text **or** picked option); never while `disabled`. |
| suggestion list (`addItems(withObjectValues:)` / data source) | `items: ComboboxItem[]` where `ComboboxItem = { id: string; value: string; label?: ReactNode; disabled?: boolean }` | Mirrors `PickerItem`. `id` = the stable collection identity + React key (audit §16). `value` = the string written into the field when the row is chosen. `label` = the row's display (defaults to `value`). Options are supplied via `items`, **never** as JSX children (charter §8). |
| menu presentation (AppKit-owned; no SwiftUI binding) | `open?: boolean` (controlled) / `defaultOpen?: boolean` (default `false`) + `onOpenChange?(open: boolean)` | **Presentation triad** (ADR-0015), delegated to the shared `Popup` primitive exactly as Picker `menu` does. Fires on every open/close path (typing opens, selection closes, `Escape`, outside pointer-down, chevron toggle). Hard-suppressed while `disabled` (never fires — Picker precedent). |
| choosing a row (distinct from typing) | `onSelect?(item: ComboboxItem)` | Optional convenience callback fired **only** when a list option is committed (not on free-text commit). `onChange` still fires the resulting `value` string; `onSelect` disambiguates list-pick from free-type (open question 2). |
| `NSComboBox.completes` (inline completion) | `autocomplete?: "list" \| "both" \| "none"` (default `"list"`) | Maps to `aria-autocomplete`. See Variants. |
| `TextField(prompt:)` / placeholder | `placeholder?: string` | Secondary-gray prompt shown when the field is empty; not a substitute for the accessible name. |
| `NSComboBox.numberOfVisibleItems` | `visibleItemCount?: number` (inferred; open question 3) | Visible-row cap before the panel scrolls. May instead resolve to a fixed max-height token — see Tokens + open question 3. |
| `.disabled(true)` | `disabled?: boolean` | Inherited from `ControlProps`; native `disabled` on the input; dims, removes from tab order, hard-suppresses open (`onOpenChange` never fires while disabled). |
| Accessible name (SwiftUI/AppKit label) | `aria-label` / `aria-labelledby` | Required accessible name; the placeholder is not a substitute. |
| `.controlSize(_:)` | — (deferred; see Sizes / open question 5) | Non-sizable in v1. |
| `.tint(_:)` | — (deferred) | No `tint` axis in v1; accent is always `--lq-color-accent`. |
| — (surface override) | `className?` | The overridable glass-surface class (ADR-0004/0016). |
| — (web-only) | `ref` | `Ref<HTMLInputElement>` → the native `<input type="text">` (see Anatomy). |

`asChild` is **not** on the public surface — Combobox is a fixed
wrapper+shell+input+chevron+popup structure; merging onto an arbitrary child is
not meaningful (ADR-0016; charter P0.B6 truthful-base rule — a base that silently
discarded it is not inherited, so `asChild=` is a type error, not an
accepted-and-ignored prop; audit §16 no-silently-discarded-props).

## States

State is derived from the resolved query (controlled `value` or internal), the
resolved open flag (controlled `open` or internal), the active option index
(runtime, tracked via `aria-activedescendant`), the `disabled` prop, and the
number of items that match the query. `data-open` / `data-disabled` /
`data-autocomplete` are the styling hooks; focus itself is conveyed by native
`:focus-visible` on the input, not an attribute swap. Per-item `disabled` is an
additional per-option state.

| State | Anatomy on screen | Source of truth |
|-------|-------------------|-----------------|
| `idle` (closed) | Rounded-rect glass field showing current text (or placeholder in secondary gray) + trailing disclosure chevron. No popup. `data-open="false"`. | HIG combo box (design intent) |
| `focused` (closed) | Caret in the field; `:focus-visible` ring; popup still closed. `data-open="false"`, focused. | APG combobox; SearchField focus precedent |
| `open` (filtering) | Popup listbox drops below the field: a floating frosted panel of option rows filtered live against the typed text; the **active** option carries the active fill; a **committed** option shows a leading checkmark; the field keeps caret + DOM focus. `data-open="true"`. | Panel anchor: `menu-style-picker--open.png`; behaviour: APG editable combobox |
| `committed-text` | User typed a value not in the list and committed (`Enter`/blur); field holds the free text; popup closed; no checkmark. `data-open="false"`. | HIG combo box (free entry allowed) |
| `no-matches` | Field non-empty, zero options match: popup stays **closed** (pure free-text field; free text still committable). `data-open="false"`. Recommended over a "No results" affordance (open question 4). | Design decision — open question 4 |
| `disabled` | Field dimmed/desaturated; native `disabled` removes the input from tab order; chevron inert; popup hard-suppressed (`open`/`defaultOpen` cannot open, `onOpenChange` never fires). `data-disabled`. | ControlProps + Picker/TextField disabled precedent |
| `item-disabled` | Per-item: `ComboboxItem.disabled`; option greyed; `aria-disabled` on that option; skipped by pointer tap and `↑`/`↓` active-option navigation. | Picker per-item precedent |

State transition matrix (complete):

| From / Event | To | Trigger |
|--------------|----|---------|
| `idle → focused` | `focused` | Field gains focus (tap/click/`Tab`) with the popup closed; no printable input yet. |
| `focused → open` | `open` | User types a printable char (matches exist), presses `↓`/`↑`, or clicks the chevron; `onOpenChange(true)`; popup filters. |
| `idle → open` | `open` | Chevron clicked while unfocused (focuses the input **and** opens); or a controlled `open={true}` / `defaultOpen`. |
| `open → open` | `open` | Continued typing re-filters; `↑`/`↓` moves `aria-activedescendant`; each edit fires `onChange`. |
| `open → committed-text` | `committed-text` | `Enter`/blur with **no** active option → commits current free text; `onChange(freeText)`; `onOpenChange(false)`; **no** `onSelect`. |
| `open → idle` | `idle` | `Enter`/click on an active option → fills field with the option's `value`; `onChange(value)` + `onSelect(item)`; `onOpenChange(false)`. Or `Escape` (one-step), outside pointer-down, or `Tab` closes with the current value retained. |
| `focused → no-matches` | `no-matches` | Typing yields zero matching items; popup stays closed; `onOpenChange` does not fire (it was already closed). |
| `no-matches → open` | `open` | Editing the query back to a matching string re-opens; `onOpenChange(true)`. |
| `no-matches → committed-text` | `committed-text` | `Enter`/blur commits the free text; `onChange(freeText)`. |
| `committed-text → open` | `open` | Focused again and typing/`↓` re-opens the filtered popup. |
| `any → disabled` | `disabled` | `disabled` prop set `true`; if focused, the input **blurs** (focus leaves alongside tab-order removal); any open popup closes and `onOpenChange` does **not** fire. |
| `disabled → idle` | `idle` | `disabled` prop cleared. |
| `any → item-disabled` | `item-disabled` | `ComboboxItem.disabled` is `true` (per-option attribute, not a runtime transition). |

State is not colour-only: open is conveyed by the popup's presence, the active
option by fill **position**, the committed option by the **checkmark glyph**, and
disabled by lowered contrast (ADR-0019).

## Sizes

**Not sizable.** `ComboboxProps extends ControlProps` (ADR-0023) — no `size`
axis and no `ComboboxSize` type; geometry is fixed. The
`size_sized_controls_only` checker is satisfied because the base never reaches
`SizedControlProps`. Combobox mirrors **TextField** and **SearchField**, which
Apple ships at a single field geometry, and there is no simulator reference to
author a size axis from — so adding one would be inference-only. On coarse
pointers the field, the chevron button, and each option each clamp their hit
target up to `--lq-hit-target-touch` (44pt) via
`(pointer: coarse) and (hover: none)`, so no affordance falls below the touch
floor. No value from the `SIZE_SCALE` (`mini · small · regular · large · xlarge`)
is surfaced, and there is no `Sizes` StorySection.

*Inference / open question 5:* AppKit `NSComboBox` **does** carry `controlSize`
(`.mini` / `.small` / `.regular` / `.large`), which would map directly onto
`SIZE_SCALE` (`mini · small · regular · large`; `xlarge` unused). If the human
wants macOS-faithful sizing, promote to `SizedControlProps` with exactly that
four-value narrowing (never `sm`/`md`/`lg`). Recommended: stay non-sizable in v1.

**No `labelProps`.** Like TextField/SearchField, the native `<input>` cannot nest
the internal `Text` primitive, so there is no per-instance typography seam on the
field — it renders on the same `body` type-ramp token trio as
`<Text variant="body">` (see Tokens · parity). Option labels route through the
`MenuRow` `Text` path internally (ADR-0028).

## Interaction

- **controlled: yes — two required triads + one optional callback.** Both triads
  run through the shared `useControllableState` machine (audit §6.1/§8); mode is
  `value !== undefined` (resp. `open`) per triad, resolved per render. Switching a
  triad between controlled and uncontrolled after mount is a dev-mode
  `console.error` (the `useControllableState` mode guard).
  1. **Field text** — `value?: string` (controlled) / `defaultValue?: string`
     (uncontrolled seed, read once, default `""`) + `onChange?(next: string)`.
     `onChange` fires the next full string on every keystroke and on commit (free
     text **or** picked option), in both modes, never while `disabled`. Because
     the field is free-text, **the value is the literal string, not an item id**
     — a committed option simply writes its `value` string into the field
     (open question 2). `defaultValue` changes after mount are ignored; a
     parent-driven `value` change never calls `onChange`.
  2. **Popup presentation** — `open?: boolean` (controlled) / `defaultOpen?:
     boolean` (default `false`) + `onOpenChange?(open: boolean)`. Delegated to the
     shared `Popup` primitive; fires on every open/close path. Ignored / no-op
     while `disabled` (Picker precedent: disabled hard-suppresses open,
     `onOpenChange` never fires).
  3. **`onSelect?(item)`** (optional) — fires **only** when a list option is
     committed, letting the caller distinguish list-pick from free-text entry
     while `onChange` uniformly reports the resulting string.
- **Collection identity & fallback:** `id` is the stable, consumer-supplied item
  identity (audit §16); options resolve by `id` through `shared/collection`, so
  reordering `items` keeps `aria-selected`/active tracking on the same option.
  **Duplicate `id`s are a dev-time error** (`console.error` in dev; first match
  wins in production); duplicate `value`s and duplicate `label`s are permitted.
- **Filtering:** the option list narrows live to items whose `value`/`label`
  matches the typed string. The default match rule is **case-insensitive substring**
  (APG: suggestions "complete or logically correspond to the characters typed");
  `autocomplete="none"` disables filtering (static list).
- **Open triggers:** typing a printable character opens the popup and filters;
  `↓` (`ArrowDown`) opens and moves the active option to the first (or the
  committed) option; `↑` opens and moves to the last; `Alt+↓` opens without
  moving the active option (APG, optional); clicking the trailing chevron toggles
  the popup.
- **Inline autocomplete (`autocomplete="both"`):** the top suggestion's untyped
  tail appears **inline, rendered as a native selected text range** after the
  caret; continuing to type replaces it; `→` / `End` accepts it (APG §both). No
  custom colour token — relies on the platform selection colour +
  `--lq-color-accent`.
- **Commit:** `Enter` on an active option (or a click) fills the field with that
  option's `value`, closes the popup, fires `onChange` + `onSelect`; `Enter` with
  **no** active option commits the current free text and closes (`onChange` only,
  no `onSelect`).
- **Dismiss:** `Escape` closes the popup — **one-step** (Escape only closes; it
  does **not** clear the field) recommended (open question 6); outside
  pointer-down closes; `Tab` closes and moves focus on. All dismissal paths keep
  the current field value.
- **Disabled:** native `disabled` on the input (removes from tab order);
  `pointer-events: none` on the shell; popup hard-suppressed. Every pointer and
  key handler hard-suppresses when `disabled` (charter §3 Shape-W "every
  handler"); disabling a focused combobox **blurs** the input so focus does not
  linger on a control that has left the tab order.
- **Per-item `disabled`:** the option is skipped on pointer tap and `↑`/`↓`
  active-option navigation; `aria-disabled` is set on that option element.
- **Touch:** 44pt minimum hit target on the field, the chevron, and each option.
- **Motion:** the popup enter/exit reuses the shared `Popup` primitive's built-in
  scale/fade settle (identical to Picker `menu`) — no bespoke animation; anchor
  for the settled look is `menu-style-picker--open.png`. There is **no
  liquid-lens** in the component (no draggable thumb, no gliding indicator). All
  component-authored timing is `--lq-duration-*` / `--lq-easing-*`; timings not
  observable in a static frame are inference (ADR-0027).
  `prefers-reduced-motion: reduce` is honoured by the `Popup` primitive / engine
  idle mode (cross-fade or instant, no scale) — no component-level work (Picker
  precedent).

## Accessibility

Cites WAI-ARIA APG *Combobox* (editable, list/both autocomplete) and ADR-0019.

- **Roles & nesting (APG editable combobox):**
  - The editable field is a native **`<input type="text" role="combobox">`** — a
    real input for IME/caret/selection/platform keyboarding (the
    TextField/SearchField native-element rationale), given `role="combobox"`.
  - It carries `aria-controls="<listbox id>"`, `aria-expanded`
    (`"true"`/`"false"`), `aria-autocomplete` (`"list"` default / `"both"` /
    `"none"` — mirrors the `autocomplete` prop), `aria-haspopup="listbox"`, and
    `aria-activedescendant="<active option id>"` when an option is active.
  - The popup is `role="listbox"` (reuse `Popup.Content`); each option is a
    `MenuRow` `<div role="option">` with `aria-selected` on the committed option
    and `aria-disabled` on per-item-disabled options.
- **Focus management (APG — the key divergence from Picker `menu`):** **DOM focus
  stays on the `<input>` at all times**; option navigation moves only
  `aria-activedescendant` — the listbox never takes DOM focus. A combobox must
  **not** rove focus into the panel (Picker `menu` does the opposite).
- **Accessible name:** required via `aria-label` / `aria-labelledby`; the
  placeholder is not a name.
- **Trailing chevron:** a real
  `<button type="button" aria-label="Show suggestions" tabindex="-1">` — kept out
  of the tab order so `Tab` is a single stop on the field (APG note), giving
  pointer users an open affordance (open question 8). Its glyph is `aria-hidden`.
- **Keyboard map (APG editable combobox):**
  - Printable chars → edit field, filter, open popup.
  - `↓` → open + active-to-first (or the committed option); `↑` → open +
    active-to-last.
  - `Alt+↓` → open without moving the active option; `Alt+↑` → close.
  - `↑`/`↓` while open → move the active option (via `aria-activedescendant`);
    disabled options are skipped; no wrap (clamp at ends).
  - `Enter` → commit the active option (fires `onChange`+`onSelect`) or the free
    text (`onChange` only), then close.
  - `Escape` → close the popup (one-step; does not clear the field — open
    question 6).
  - `Home`/`End` → move the **text caret** (editable-field priority per the APG
    editable-combobox note), not the option list.
  - `→`/`←` → move the caret / accept the inline completion tail
    (`autocomplete="both"`).
  - `Tab` → close the popup, move focus out (native).
- **Color-only (ADR-0019):** the committed option is conveyed by the **checkmark
  glyph** + active-row fill **position**, not colour alone — satisfied by
  construction.
- **Focus ring:** WCAG 2.2 SC 2.4.13 `:focus-visible` two-stop ring on the input
  — a `--lq-color-bg-primary` inner halo + a `--lq-color-accent` outer ring (no
  tint axis, so the ring is always the system accent). Inferred (no focus frame
  capturable, ADR-0027).
- **Disabled:** native `disabled` on the `<input>` (removes it from tab order);
  the popup is hard-suppressed; disabling a focused field blurs it.
- **Contrast:** placeholder secondary-gray vs field and the accent checkmark
  follow HIG system-colour pairings; per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
`px`/`em`/`pt`/`cm`/`mm`/`pc`/`in` or colour literals anywhere in component
source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute selectors in
component CSS, not inline `style` (only `--lq-*` custom-prop writes via the
`GlassPrimitive` engine surface are permitted inline). Where a value is not yet
tokenised, the gap is closed by adding a semantic token to `@liquidify/tokens`
and amending this section — never by inlining a raw value.

- **`--lq-combobox-pad`** — the single component-local padding token feeding
  **both** axes (ADR-0026 `padding_symmetry`); sets `padding-inline` and
  `padding-block` of the glass field shell. Composed from `--lq-space-*`.
- **Field shell fill:** translucent adaptive fill inverting light ↔ dark —
  near-white translucent (light) / charcoal translucent (dark), the diagonal
  backdrop bleeding through. Token:
  `light-dark(var(--lq-color-fill-primary-light), var(--lq-color-fill-primary-dark))`.
- **Field shell border:** hairline separator in both schemes — `--lq-color-separator`.
- **Field corner radius:** `--lq-radius-md` (a text field, **not** SearchField's
  full-capsule pill).
- **Field glass material:** `GlassPrimitive material="regular"`; `material` is
  NOT a consumer prop (extends `ControlProps`, ADR-0023).
- **Placeholder / prompt text:** secondary label token
  `light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))`
  (mid-gray both themes).
- **Typed / committed text:** primary label token
  `light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))`
  (near-black light / near-white dark).
- **Content typography (Text `body` parity, ADR-0028):** the native `<input>`
  cannot nest the `Text` primitive, so it renders on the same `body` type-ramp
  token trio as `<Text variant="body">` — `--lq-font-size-body` /
  `--lq-line-height-body` / `--lq-letter-spacing-body` (over
  `--lq-font-family-sans`) — so a `LiquidTokenProvider` override flows in
  uniformly.
- **Caret / selection accent (no tint axis):** `--lq-color-accent` (the system
  blue under the cascade). Combobox exposes no `tint` prop and writes no
  `data-tint`.
- **Trailing disclosure chevron:** glyph in `--lq-color-label-secondary`, sized
  `--lq-icon-size-small`; the chevron button's hit target clamps to
  `--lq-hit-target-touch` on coarse pointers.
- **Dropdown panel (listbox) — frosted glass:** the floating panel reuses the
  Picker-menu contract verbatim — `Popup.Content` + `GlassPrimitive
  material="frosted"`, the four-layer glass surface (`--lq-glass-*`) owned by the
  engine via `useGlass` (Combobox never references `--lq-glass-*` directly); drop
  shadow `--lq-shadow-ambient-*`; radius `--lq-radius-large`. Visual anchor:
  `refs/sim/pop-up-button/light/menu-style-picker--open.png`.
- **Panel row cap / max-height:** the panel scrolls past `--lq-combobox-panel-max-h`
  (composed from `--lq-space-*`). If the human elects to expose
  `visibleItemCount` instead, the max-height is computed from that count × the row
  height token rather than a fixed cap (open question 3).
- **Option rows (`MenuRow`):** selected/committed and resting rows both
  `--lq-color-label-primary`; the **active** row carries a subtle hover/active
  fill (`--lq-color-fill-secondary` / `--lq-color-separator`); the
  selected/committed row shows a leading **checkmark** in `--lq-color-accent`,
  sized `--lq-icon-size-small`, `aria-hidden`. Distinction is the checkmark glyph
  + active-row fill **position**, never colour alone (ADR-0019). Row geometry and
  the checkmark reserved-slot inset reuse the shared `MenuRow` tokens (Picker
  precedent) — Combobox adds no new row geometry token.
- **Inline autocomplete tail (`autocomplete="both"`):** the completion substring
  is a native selected text range (the browser selection highlight) — no custom
  colour token; relies on the platform selection colour + `--lq-color-accent`.
- **Disabled:** reduced opacity/saturation on fill + text via `[data-disabled]`,
  mirroring TextField/SearchField/Toggle dimming.
- **Geometry:** `--lq-combobox-pad` (both axes), `--lq-space-*` for the field row
  height and the field↔panel gap (`--lq-combobox-panel-gap`),
  `--lq-hit-target-touch` (44pt coarse clamp), `--lq-radius-md` (field) /
  `--lq-radius-large` (panel).
- **Focus ring:** `--lq-color-bg-primary` (inner halo) + `--lq-color-accent`
  (outer ring; always the system accent — no tint).
- **Motion:** the popup enter/exit and reduced-motion idle are engine-owned via
  the shared `Popup` primitive; Combobox authors no bespoke lens/animation
  tokens.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and handled
  by the token cascade — every colour token has an `-ic` sibling and the
  component hand-names none.

There is no four-layer glass surface authored by the component: the field shell's
glass and the panel's glass are both owned by the engine through `GlassPrimitive`
/ `Popup.Content`. Combobox never references `--lq-glass-*` directly.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp on the field/chevron/options is the iOS override; both light and dark
schemes are required). The dropdown panel material is anchored to the demo-app
Pop-up Button render (`menu-style-picker--open.png`, ADR-0027) — a select-only
control used as a **visual anchor only** for the frosted panel (open question 10).

**macOS (base — HIG: Combo Boxes,
`developer.apple.com/design/human-interface-guidelines/combo-boxes`):** the
canonical AppKit `NSComboBox` form — an editable field with a trailing disclosure
chevron that reveals a scrollable suggestion list; free text entry is allowed.
The field uses the platform caret and focus ring; the inline completion tail
(`autocomplete="both"`) mirrors `NSComboBox.completes = true`; no 44pt clamp on
fine pointers.

**iOS / iPadOS (HIG: Combo Boxes is a macOS pattern; the editable-field-plus-
suggestions form on touch follows the Text fields + Pickers guidance —
`developer.apple.com/design/human-interface-guidelines/text-fields` and
`.../pickers`):** the same token set and the frosted `Popup` suggestion panel
(identical to Picker `menu`); touch hit targets clamp to 44pt on the field, the
chevron, and each option. The panel positions relative to the field via the
shared `Popup` primitive.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (Combobox has
none). The component renders at its single fixed geometry inside each viewport;
the matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default combobox (idle/closed, light +
dark) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and the open/filtering/autocomplete parametrisation are a
v0.1 follow-up (LQ-tbd), consistent with Picker/SearchField/TextField.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   combobox (idle/closed, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤
   0.005. Full (platform × state × autocomplete) matrix coverage is the v0.1
   follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`, `viewport_matrix.py`,
   `controlled_props.py`, `shared_props_base.py`, `material_presentational_only.py`,
   `size_sized_controls_only.py`, `restricted_colors.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`,
   `padding_symmetry.py`, `story_sections.py`, and `mutation_probe.py` all green
   (`ComboboxProps extends ControlProps`, declares no `material`/`perf`/`size`/
   `tint`, exposes the two required controlled triads via `useControllableState`,
   and forwards `ref` as `Ref<HTMLInputElement>` to the native
   `<input type="text">`).
7. The shared `Popup` primitive (`src/shared/popup.tsx`) is reused for the
   suggestion panel — portal, positioning, Escape/outside-pointerdown dismissal
   all live there; **no hand-rolled overlay, portal, or dismissal** remains in
   Combobox (audit §16 — new overlay-ish components compose over shared
   Popup/Overlay, never a bespoke portal).
8. Phase-controlled suites are green: the **controlled matrix** for the field-text
   triad (`describeControlledStateContract<string>` — later-`defaultValue`
   ignored, mode-switch dev warning, parent-driven change fires no `onChange`) and
   for the presentation triad (`open`/`defaultOpen`/`onOpenChange`); the
   **collection identity** scenarios (missing item resolves nothing, duplicate
   `id` dev-error + first-wins, duplicate `value`/`label` independently listable,
   per-item-disabled skipped, empty/single/all-disabled edges,
   remove/reorder re-resolve by `id`); the **callback truth** assertions (one
   `onChange` per edit + on commit, `onSelect` only on list-pick, boolean payload
   only on `onOpenChange`, never fired while `disabled`); the **focus contract**
   assertions (DOM focus stays on the input, `aria-activedescendant` tracks the
   active option, focus never roves into the listbox); and the **ref-truthfulness**
   suite (`ref` resolves to the native `<input>`, `ref.current.focus()` focuses
   the field, callback ref nulls on unmount).

## Out of scope

- **`size` axis** — `ComboboxProps extends ControlProps`, never
  `SizedControlProps` (ADR-0023). Non-sizable in v1 (mirrors TextField/
  SearchField); the `NSComboBox.controlSize` → `SIZE_SCALE` mapping is deferred
  (open question 5).
- **`tint` axis** — no accent to recolour: the caret/selection/focus-ring/
  checkmark use `--lq-color-accent`; `tint` lives only on the opt-in
  `TintableControlProps` mixin, which Combobox does not mix in, so `tint=` is a
  type error and no `data-tint` is written.
- **Strict select-with-typeahead value model** — v1 ships the free-text string
  model (`value` is the literal string; free entry allowed). A strict variant
  where `value` must be an item id and free text is rejected is closer to Picker
  `menu` + typeahead and is deferred (open question 2).
- **"No results" affordance** — on zero matches the popup stays closed (pure
  free-text field); a visible empty-state row is deferred (open question 4).
- **Two-step `Escape` (clear-on-second-press)** — v1 is one-step (Escape closes
  the popup only); the APG-optional second-Escape clear is deferred (open
  question 6).
- **Async / remote suggestions** — `items` is a synchronous array; a
  loading/async data-source contract (debounce, spinner row, remote fetch) is a
  follow-up.
- **Multi-select / token entry** — single free-text value only; a
  tokenised/tag-input combobox is out of scope.
- **Grouped / sectioned options** — a flat option list only; `optgroup`-style
  section headers in the panel are deferred.
- **`onSubmit` callback** — `Enter` commits the value/closes the popup; a
  dedicated form-submit callback is deferred (mirrors TextField/SearchField).
- **Bespoke portal / overlay** — Combobox introduces **no** new portal; the
  suggestion panel composes over the shared `Popup`/`Overlay` primitives
  (audit §16).
- **`asChild` / Slot composition** — the control is a fixed
  wrapper+shell+input+chevron+popup structure; merging onto an arbitrary child is
  not meaningful (ADR-0016). Not inherited from any base (P0.B6 truthful-base
  rule); `asChild=` is a compile error.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the panel settle is the shared
  `Popup` primitive's custom-property motion, no shader.
- **`div[role=combobox]`** — rejected in favour of the native
  `<input type="text" role="combobox">` for IME, selection, caret, and platform
  keyboard fidelity.

---

**Spec draft (unlocked — awaiting human sign-off):** LQ-audit-phase-5 · Phase 5.
Design-driven (no first-class SwiftUI combobox; no captured simulator frame —
precedent DatePicker LQ-738). Carries 10 open questions forward (build stance /
naming vocabulary, value model, `visibleItemCount` vs max-height, no-matches
behaviour, size axis, Escape semantics, inline-autocomplete default, chevron
button vs decoration, StorySection names, panel material anchor) — see the inline
`(open question N)` markers.
