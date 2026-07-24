# Combobox — behaviour brief

Authoritative behaviour brief for the new `combobox` component. **Design-driven**
(no simulator frame for a combobox itself — precedent: DatePicker LQ-738 was built
design-driven). Synthesised from Apple HIG *Combo Boxes* as the design-intent
authority (ADR-0005), the AppKit `NSComboBox` API surface for naming vocabulary,
the WAI-ARIA APG *Combobox* (editable) pattern for the interaction/a11y contract,
and two in-repo precedents whose parts a combobox composes: **SearchField**
(the editable glass field + inline affordances) and **Picker** `menu` style
(the floating frosted-glass listbox + `MenuRow` options + shared `Popup`
primitive). The **Pop-up Button** demo screen is used only as a **non-editable
visual anchor** for the dropdown-panel material — never as the interaction model
(a pop-up button is select-only; a combobox is editable).

A combobox is the web/AppKit control that a select-only Picker is not: a text
field a person can **type free text into**, paired with a **filterable list of
suggestions** that drops down beneath it. Choosing a suggestion fills the field;
typing a value the list does not contain is still accepted. This is the
WAI-ARIA *editable combobox with list autocomplete* — distinct from the Picker
`menu` variant (APG *select-only combobox*), which has no editable text.

## Positioning vs. existing components

| Existing | What it is | Why combobox is different |
|---|---|---|
| **Picker** `variant="menu"` | Select-only pop-up button: a value button that opens a listbox; no text entry. APG *select-only combobox*. | Combobox's trigger **is an editable `<input>`**; the user may commit free text not in the list. |
| **SearchField** | Editable search field with live-filtered results shown **elsewhere** (a list/nav content region), inline clear, outer cancel, scope bar. | Combobox's results are a **floating popup listbox anchored to the field** whose selection **fills the field**; no scope bar, no outer cancel. |
| **Menu** | Command list (actions), not value selection. | Combobox rows are **values that populate the field**, not commands. |

The combobox = SearchField's editable glass field body **+** Picker-menu's
floating `Popup` listbox of `MenuRow`s, wired to the APG editable-combobox
keyboard/ARIA contract.

## SwiftUI / AppKit surface

There is **no first-class SwiftUI `Combobox`** (confirmed: SwiftUI exposes
select-only `Picker(.menu)` and free-text `TextField`, plus 26-era
`.searchable`-driven suggestion surfaces, but no editable-field-plus-list
control). The naming authority is therefore **AppKit `NSComboBox`** (the macOS
combo box HIG documents), with the SwiftUI idiom being a `TextField` bound to a
`@State` string beside a suggestion list. This mirrors DatePicker LQ-738's
design-driven build where HIG governs intent (ADR-0005).

### States (interaction states of one instance)

Design-driven; no captured frames. Anatomy described against the HIG combo-box
form + the Pop-up Button panel anchor (`refs/sim/pop-up-button/light/menu-style-picker--open.png`
shows the floating frosted panel + selected-row checkmark this component reuses).

| State | Anatomy | Source of truth |
|---|---|---|
| idle / closed | Rounded-rect glass field showing the current text (or placeholder in secondary gray), a **trailing disclosure chevron** affordance at the right edge. No popup. | HIG combo box (design intent) |
| focused / closed | Caret in the field; `:focus-visible` ring; popup still closed. | APG combobox; SearchField focus precedent |
| open (typing / list autocomplete) | Popup **listbox** drops below the field: a floating frosted-glass panel of option rows filtered live against the typed text; the active option is highlighted; selected/committed option shows a leading checkmark. Field keeps the caret and DOM focus. | Panel material anchor: pop-up-button `menu-style-picker--open.png`; behaviour: APG editable combobox |
| open (inline autocomplete, optional) | As above **plus** the completion tail of the top suggestion appears selected/highlighted inline after the caret (`aria-autocomplete="both"`). | APG §list-with-inline-autocomplete |
| committed free text | User typed a value not in the list and committed (`Enter`/blur); field holds the free text; popup closed; no checkmark. | HIG combo box (free entry is allowed) |
| empty / no matches | Field non-empty, zero options match: popup shows an (optional) empty affordance or stays closed. Free text still committable. | Design decision — see open question 4 |
| disabled | Field dimmed; not focusable; popup hard-suppressed; chevron inert. | ControlProps + Picker/TextField disabled precedent |

### Sizes → SIZE_SCALE

**Recommend non-sizable in v1** — `ComboboxProps extends ControlProps` (no
public `size` prop), mirroring **TextField** and **SearchField**, which are
editable-field controls Apple ships at a single geometry (ADR-0023). No sim
reference exists to author a size axis, so adding one would be inference-only.
On coarse pointers the field + each option clamp to `--lq-hit-target-touch`
(44pt).

*Inference / open question 5:* AppKit `NSComboBox` **does** carry
`controlSize` (`.mini` / `.small` / `.regular` / `.large`), which would map
**directly and cleanly** onto `SIZE_SCALE` (`mini · small · regular · large`;
`xlarge` unused). If the human wants macOS-faithful sizing, promote to
`SizedControlProps` with exactly that four-value narrowing — never `sm`/`md`/`lg`.

### Key surface (AppKit / SwiftUI idiom exercised)

- `NSComboBox.stringValue` — the editable text value (the free-text binding).
- `NSComboBox` data source / `addItems(withObjectValues:)` — the suggestion list.
- `NSComboBox.completes` — whether inline autocomplete is on.
- `NSComboBox.numberOfVisibleItems` — visible-row cap before the panel scrolls.
- SwiftUI idiom: `TextField(_ , text: $string)` + a suggestion `List`/`Menu`.

## API map — SwiftUI/AppKit → React prop

No `developer.apple.com/documentation/swiftui/<component>` page exists for a
combobox (design-driven). The table maps the **`NSComboBox` surface + the
SwiftUI `TextField` idiom + the APG editable-combobox contract** to React props,
and is the source for the spec's `### SwiftUI → React prop map` under Variants.

| SwiftUI/AppKit surface | React `<Combobox>` prop | Notes |
|---|---|---|
| `NSComboBox.stringValue` / `TextField(text: Binding<String>)` | `value?: string` (controlled) / `defaultValue?: string` (uncontrolled seed, default `""`) + `onChange(next: string)` | **String-bearing controlled triad** (ADR-0015/0017) via shared `useControllableState`. The field is free-text: `value` is the literal typed/committed string, not an item id. `onChange` fires the next full string on every edit and on commit; never while `disabled`. |
| suggestion list (`addItems(withObjectValues:)` / data source) | `items: ComboboxItem[]` where `ComboboxItem = { value: string; label?: ReactNode; disabled?: boolean }` | Mirrors `PickerItem` (Picker precedent). `value` = the string put into the field when chosen; `label` = the row's display (defaults to `value`). Options are supplied via the `items` prop, **never** as JSX children (charter §8). |
| menu presentation (AppKit-owned; no SwiftUI binding) | `open?: boolean` + `defaultOpen?: boolean` (default `false`) + `onOpenChange?(open: boolean)` | **Presentation triad** (ADR-0015), delegated to the shared `Popup` primitive exactly as Picker `menu` does. Fires on every open/close path (typing opens, selection closes, `Escape`, outside pointer-down, chevron toggle). |
| choosing a row (distinct from typing) | `onSelect?(item: ComboboxItem)` | Optional convenience callback fired **only** when a list option is committed (vs. free-text commit). `onChange` still fires the resulting string; `onSelect` disambiguates list-pick from free-type (see Controlled + open question 2). |
| `NSComboBox.completes` (inline completion) | `autocomplete?: "list" \| "both" \| "none"` (default `"list"`) | Maps to `aria-autocomplete`. `"list"` = popup filters only; `"both"` = popup **and** inline completion tail; `"none"` = free-text field with a static list. |
| `TextField(prompt:)` / placeholder | `placeholder?: string` | Secondary-gray prompt shown when the field is empty. |
| `NSComboBox.numberOfVisibleItems` | `visibleItemCount?: number` (inferred; see open question 3) | Row cap before the panel scrolls. May instead be a fixed max-height token — decide in spec. |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: dims, removes from tab order, hard-suppresses open (`onOpenChange` never fires while disabled — Picker precedent). |
| `.controlSize(_:)` | — (deferred; see Sizes / open question 5) | Non-sizable in v1. |
| `.tint(_:)` | — (deferred) | No `tint` axis in v1; accent is `--lq-color-accent` (matches Picker/SearchField, which surface no tint). |

Controlled-triad splits: **one required string triad** (the field text —
`value`/`defaultValue`/`onChange`) and **one required presentation triad**
(the popup — `open`/`defaultOpen`/`onOpenChange`), plus the optional
`onSelect(item)` callback. A `Binding<String>` splits into `value`+`onChange`
or read-once `defaultValue`.

## Colour / material

Mapping to `@liquidify` tokens + glass materials (frosted · regular · clear).
Design-driven; no pixel values invented — gaps close with semantic tokens.
Reuse SearchField/TextField field tokens and Picker-menu panel tokens rather
than re-deriving.

- **Field shell (the editable body):** translucent **regular** glass rounded-rect
  — `GlassPrimitive material="regular"`, radius `--lq-radius-md` (a text field,
  **not** a full pill — mirrors TextField, unlike SearchField's capsule). Adaptive
  fill `light-dark(--lq-color-fill-primary-…)`, hairline `--lq-color-separator`.
  Material is **not** a consumer prop (`extends ControlProps`, ADR-0023).
- **Placeholder / prompt text:** `--lq-color-label-secondary-{light,dark}`.
- **Typed / committed text:** `--lq-color-label-primary-{light,dark}`.
- **Caret + selection accent:** `--lq-color-accent` (system blue).
- **Trailing disclosure chevron:** `--lq-color-label-secondary`, sized
  `--lq-icon-size-small`, `aria-hidden` if decorative (see a11y for the toggle-button
  option).
- **Dropdown panel (listbox):** the **frosted-glass** floating panel — reuse the
  Picker-menu contract verbatim: `Popup.Content` + `GlassPrimitive
  material="frosted"`, radius `--lq-radius-large`, drop shadow
  `--lq-shadow-ambient-*`. Visual anchor for this surface:
  `refs/sim/pop-up-button/light/menu-style-picker--open.png` (rounded frosted
  panel, near-white translucent in light / charcoal translucent in dark, backdrop
  bleeds through). Combobox never references `--lq-glass-*` directly — the engine
  owns it via `useGlass`.
- **Option rows (`MenuRow`):** selected/committed `--lq-color-label-primary`,
  others `--lq-color-label-primary` at rest with the **active** row on a subtle
  hover/active fill; the selected/committed row shows a **leading checkmark** in
  `--lq-color-accent` (anchor: the ✓ beside "Medium" in
  `menu-style-picker--open.png`). Distinction is the checkmark glyph +
  active-row fill **position**, never colour alone (ADR-0019).
- **Inline autocomplete tail (`autocomplete="both"`):** the completion substring
  rendered as a native selected text range (browser selection highlight) — no
  custom colour token; relies on the platform selection colour + `--lq-color-accent`.
- **`-ic` increased contrast:** automatic via the token cascade
  (`data-glass-contrast`); the component hand-names no `-ic` colour (ADR-0024).

## Interaction + motion

Design-driven (no captured motion frames; ADR-0027 — timing marked inference).

- **Open triggers:** typing a printable character opens the popup and filters;
  `↓` (`ArrowDown`) opens and moves the active option to the first (or the
  committed) option; clicking the trailing chevron toggles the popup; `Alt+↓`
  opens without moving active option (APG, optional).
- **Filtering:** the option list narrows live to items matching the typed string
  (match rule — prefix vs substring, case sensitivity — is a spec decision; APG
  says suggestions "complete or logically correspond to the characters typed").
- **List autocomplete (`"list"`):** popup filters; the typed string stays the
  value unless a suggestion is picked.
- **Inline autocomplete (`"both"`):** the top suggestion's untyped tail appears
  **inline, selected/highlighted** after the caret; continuing to type replaces
  it, `→`/`End` accepts it (APG §both).
- **Commit:** `Enter` on the active option (or click) fills the field with that
  option's `value`, closes the popup, fires `onChange` + `onSelect`; `Enter` with
  no active option commits the current free text and closes.
- **Dismiss:** `Escape` closes the popup (first press); an optional second
  `Escape` clears the field (APG allows "optionally clears the input" — confirm
  one-step vs two-step in spec, open question 6). Outside pointer-down closes;
  `Tab` closes and moves focus on.
- **Panel enter/exit motion:** reuse the shared `Popup` primitive's built-in
  scale/fade settle (identical to Picker `menu`) — no bespoke animation. Anchor
  for the settled panel look: `menu-style-picker--open.png`.
- **Reduced motion:** honour `prefers-reduced-motion: reduce` via the `Popup`
  primitive / engine idle mode (cross-fade or instant, no scale) — component-level
  work is none (Picker precedent). Inference — no frame.

## Accessibility

Cites WAI-ARIA APG *Combobox* (editable, list/both autocomplete) and ADR-0019.

- **Roles & nesting (APG editable combobox):**
  - The editable field is a native **`<input type="text" role="combobox">`** — a
    real input for IME/caret/selection/platform keyboarding (TextField/SearchField
    native-element rationale), given `role="combobox"`.
  - `aria-controls="<listbox id>"`, `aria-expanded` (`"true"`/`"false"`),
    `aria-autocomplete` (`"list"` default / `"both"` / `"none"` — mirrors the
    `autocomplete` prop), `aria-haspopup="listbox"`, and
    `aria-activedescendant="<active option id>"` when an option is active.
  - The popup is `role="listbox"` (reuse `Popup.Content`); each option is a
    `MenuRow` `<div role="option">` with `aria-selected` on the committed option.
- **Focus management (APG):** **DOM focus stays on the `<input>` at all times**;
  option navigation moves only `aria-activedescendant` — the listbox never takes
  DOM focus. This is the key divergence from Picker `menu` (which roves focus into
  the panel); a combobox must **not** move focus off the field.
- **Accessible name:** required via `aria-label` / `aria-labelledby`; the
  placeholder is not a name.
- **Trailing chevron:** either `aria-hidden` decoration on the field, **or** a
  real `<button aria-label="Show suggestions" tabindex="-1">` (kept out of the tab
  order so `Tab` is a single stop on the field — APG note). Decide in spec.
- **Keyboard map (APG editable combobox):**
  - Printable chars → edit field, filter, open popup.
  - `↓` → open + active-to-first (or committed); `↑` → open + active-to-last.
  - `Alt+↓` → open without moving active; `Alt+↑` → close.
  - `↑`/`↓` while open → move active option (via `aria-activedescendant`).
  - `Enter` → commit active option (or free text) + close.
  - `Escape` → close (optionally clear on a second press — open question 6).
  - `Home`/`End` → move the **text caret** (editable field priority), not the
    option list, per APG editable-combobox note; option first/last is optional.
  - `→`/`←` → move caret / accept inline completion tail (`"both"`).
  - `Tab` → close popup, move focus out (native).
- **Colour-only (ADR-0019):** committed option conveyed by the **checkmark glyph**
  + active-row fill position, not colour; satisfied by construction.
- **Focus ring:** WCAG 2.2 SC 2.4.13 `:focus-visible` two-stop ring on the input
  (`--lq-color-bg-primary` inner halo + `--lq-color-accent` outer). Inference — no
  frame (ADR-0027).
- **Disabled:** native `disabled` on the `<input>` (removes from tab order);
  popup hard-suppressed.
- **Contrast:** HIG system-colour pairings; the e2e axe gate treats
  `color-contrast` as a warning, never a failure (ADR-0005,
  `runAxeWithHigPolicy`).

## Controlled / uncontrolled (ADR-0017)

`Combobox` carries **two required** controlled triads + **one optional** callback:

1. **Field text** — `value?: string` (controlled) / `defaultValue?: string`
   (uncontrolled seed, default `""`) + `onChange?(next: string)`. Free-text
   string triad through `useControllableState`. `onChange` fires the next full
   string on every keystroke and on commit (free text **or** picked option);
   never while `disabled`. Because the field is free-text, **the value is the
   literal string, not an item id** — a committed option simply writes its
   `value` string into the field.
2. **Popup presentation** — `open?: boolean` (controlled) / `defaultOpen?:
   boolean` (default `false`) + `onOpenChange?(open: boolean)`. Delegated to the
   shared `Popup` primitive; fires on every open/close path. Ignored/no-op while
   `disabled` (Picker precedent: disabled hard-suppresses open, `onOpenChange`
   never fires).
3. **`onSelect?(item)`** (optional) — fires only when a **list option** is
   committed, letting the caller distinguish list-pick from free-text entry while
   `onChange` uniformly reports the resulting string.

Callback truth: exactly one `onChange` per edit; boolean payload only on
`onOpenChange`; never fired while `disabled`. `ref` targets the **native
`<input>`** (`Ref<HTMLInputElement>`) — the primary interactive element, never
the wrapper (TextField/SearchField ref-retarget precedent, charter §4). Switching
between controlled and uncontrolled after mount is unsupported and dev-warns
(shared machine).

## Open questions (for the human)

1. **Native SwiftUI absence — build stance.** SwiftUI ships no first-class
   combobox; this is a **design-driven** build off HIG *Combo Boxes* + AppKit
   `NSComboBox` + the APG editable pattern (precedent: DatePicker LQ-738). Confirm
   this framing, and confirm the AppKit-derived naming surface
   (`stringValue`→`value`, `completes`→`autocomplete`, `numberOfVisibleItems`→
   `visibleItemCount`) is the vocabulary the spec should adopt.
2. **Value model: free-text string vs item id.** Recommended: `value` is the
   **literal string** (free entry allowed; an option just writes its `value`
   string), with an optional `onSelect(item)` to disambiguate list-pick from
   free-type. Alternative: a strict select-with-typeahead where `value` must be an
   item id and free text is rejected (that is closer to Picker `menu` + typeahead
   and arguably should stay in Picker). Which contract ships?
3. **`visibleItemCount` vs fixed max-height.** Expose `NSComboBox`'s
   `numberOfVisibleItems` as a prop, or cap the panel with a fixed
   max-height token and let it scroll? (Inference — no reference.)
4. **No-matches behaviour.** When the typed text matches zero options: keep the
   popup **closed** (pure free-text field with a static list), or show an empty
   affordance (e.g. "No results")? HIG combo boxes allow free entry, so closing
   is defensible; confirm.
5. **Size axis.** Recommend **non-sizable** (`extends ControlProps`, mirroring
   TextField/SearchField). But `NSComboBox` has `controlSize` mapping cleanly to
   `SIZE_SCALE` `mini · small · regular · large`. Add a size axis (macOS-faithful)
   or stay single-geometry? No reference to author it from.
6. **`Escape` semantics.** APG permits Escape to "optionally clear the input."
   One-step (Escape only closes the popup) or two-step (Escape closes, second
   Escape clears)? No frame to disambiguate.
7. **Inline autocomplete default.** Default `autocomplete` to `"list"`
   (popup-only, safest / least surprising on the web) or `"both"` (macOS
   `completes = true` behaviour, inline tail)? Recommend `"list"` default with
   `"both"` opt-in.
8. **Trailing chevron as button vs decoration.** Ship the disclosure chevron as a
   real out-of-tab-order `<button aria-label="Show suggestions">` (pointer users
   can click to open) or as `aria-hidden` decoration only (open by typing/`↓`)?
   Recommend the button, `tabindex="-1"` so `Tab` stays a single stop.
9. **StorySections.** No canonical `STORY_SECTION_VOCAB` located to confirm
   names. Proposed: **States** (idle / focused / open-filtering / committed /
   disabled) and **Autocomplete** (`list` vs `both`). Confirm exact enumerated
   section names during `/plan-spec`.
10. **Panel material anchor is a Pop-up Button, not a combobox.** The frosted
    panel look is anchored to `menu-style-picker--open.png` (a select-only pop-up
    button). This is an intentional visual anchor only — confirm the combobox
    panel should be visually identical to the Picker-menu panel (same
    `Popup.Content` frosted surface) rather than a distinct treatment.
