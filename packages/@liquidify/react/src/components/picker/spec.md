# Picker

A multi-style value-selection control rendering Apple's Liquid Glass material
via the glass engine. Fidelity is authored against the single iOS 26 baseline
engine (ADR-0014); iPadOS 26 and macOS 26 are framed as overrides of that one
engine, not independent targets. The web analogue of SwiftUI `Picker(…)` with
its four `pickerStyle` variants (`menu` / `wheel` / `segmented` / `radioGroup`).

## Purpose

A single-select control that chooses one value from a discrete set of options.
The picker's visual form varies entirely with its `variant` prop — each
`variant` value corresponds to a SwiftUI `pickerStyle` modifier, yielding four distinct
interaction surfaces from the same props surface. The canonical glass materials
appear on the **moving and floating elements only**: the floating popover panel
(`menu` style), the sliding selection pill (`segmented` style), and
the center selection band (`wheel` style). Container bodies and rows are not
glass. The `radioGroup` style is the one variant with **no glass surface and no
moving element at all** — a flat vertical stack of radio rows whose selection is
a per-row indicator toggle (the SwiftUI `.pickerStyle(.radioGroup)` analogue, a
macOS/visionOS style).

The default style is `"menu"`: a compact current-value button that opens a
frosted-glass Liquid Glass popover listing the options (the SwiftUI `.menu`
analogue). The selection indicator for `segmented` is a clear glass pill
that glides to the chosen option using the same liquid-lens indicator motion as
Toggle, Slider, and Segmented.

This component is scoped to the **picker-unique** styles. The `segmented`
style here is a presentational-only horizontal pill group that shares its ARIA
shape with the standalone Segmented component but is owned by Picker for its
`variant` prop surface. The `radioGroup` style reuses the **same native-radio
ARIA shape** as `segmented` (a `role="radiogroup"` of `<input type="radio">`
rows) but lays the rows out **vertically** with a flat token-filled selection
indicator instead of a gliding glass pill — it is the project's decided form for
"radio button" (checkbox/radio are Picker/Toggle variants, never standalone
components).

## Anatomy

The DOM root is a wrapper `<div>` carrying `data-variant` and (when disabled)
`data-disabled`. It exposes **no public `size` prop and stamps no public
`data-size`** on the menu/wheel roots (see §Sizes); the `segmented` root's
`data-size="regular"` is a fixed non-public geometry constant inherited from
SegmentedControl's single canonical size, not a public axis. The root carries no
ARIA role of its own for the `menu` style — the ARIA root depends on the active
`variant`:

- **`menu`** — root renders the shared **`Popup`** compound primitive
  (`src/shared/popup.tsx` — do NOT invent a per-component overlay). `Popup.Trigger`
  (used `asChild` onto a `PressableSurface` `<button>`) carries
  `aria-haspopup="listbox"`, `aria-expanded`, and `aria-controls`, all wired
  automatically by the primitive. `Popup.Content` carries `role="listbox"` (the
  floating glass panel; material fixed by the engine). Inside the panel, each
  option is a shared **`MenuRow`** rendered as a `<div role="option">` with
  `aria-selected`; the selected option shows a leading checkmark glyph in the
  reserved leading slot (`aria-hidden`). The trigger text renders the current
  value in `--lq-color-accent` (system blue by default) with a trailing
  up/down chevron icon (`aria-hidden`).

- **`wheel`** — the public ref points to a presentational outer `<div>` hosting
  the selection band. Its inner scroll drum is the named `<div role="listbox">`.
  Option rows remain exposed as `role="option"` with `aria-selected`; the
  listbox's `aria-activedescendant` identifies the enabled keyboard target.
  Decorative spacers and the center band are `aria-hidden`, not the option rows.
  The band shows the accepted selected value. After a scroll request, the drum
  recenters on that value even when a controlled owner keeps its previous value.
  A later accepted value retargets the drum normally. Disabling the control,
  changing selection externally, or changing option keys/order/availability
  cancels a pending scroll-settle request. Re-enabling does not replay it.
  Translating names or labels updates the existing drum without replacing focus.

- **`segmented`** — root is `<div role="radiogroup" aria-label="…">`. Each
  segment is a visually-hidden native **`<input type="radio">`** behind its
  `<label>` (native radio semantics + `aria-checked`, roving tabindex — superior
  to a hand-rolled `role="radio"` div, and identical to the canonical
  SegmentedControl surface). The selected option rides a shared `Thumb` glass
  pill on a shared `Track` using the same liquid-lens indicator motion as
  Segmented.

- **`radioGroup`** — root is `<div role="radiogroup" aria-label="…">` carrying
  `data-variant="radioGroup"`. Its children are a **vertical** stack of option
  rows (one per `PickerItem`), unlike `segmented`'s horizontal track. Each row is
  a visually-hidden native **`<input type="radio">`** behind its `<label>`
  (native radio semantics + `aria-checked`, roving tabindex — same shape as
  `segmented`). Each row renders the text label (through the `Text` primitive,
  `variant="body"`, `color="inherit"`, ADR-0028) followed by a **trailing
  selection-indicator slot** — a flat token-filled checkmark glyph, `aria-hidden`
  — the iOS checkmark-row idiom (resolved iOS-faithful-first per ADR-0014/0027;
  see §Tokens). Rows are separated by hairline dividers at `--lq-color-separator`.
  **There is no glass surface and no moving
  element** — no popover panel, no gliding pill, no scroll drum; selection is a
  per-row indicator toggle, so this variant uses **no `GlassPrimitive` and no
  `useLiquidLens`**. The rows sit on the plain group container (no glass card).

The component forwards a `ref` to the outer root wrapper `<div>`, typed
**`Ref<HTMLDivElement>`** (`PickerProps extends ControlProps<HTMLDivElement>`,
charter §4); the trigger and panel are reachable through the documented
internals. **Children role: none** — the options are supplied via the `items`
prop, never as JSX children (charter §8). The shared **`Popup`** primitive owns
all portal rendering, positioning, Escape-dismiss, outside-pointerdown dismiss,
and focus-restore — Picker never re-implements these (ADR-0016).

## Variants

The `variant` prop (`variant?: PickerVariant`, default `"menu"`) is the entire
variant axis, mapping SwiftUI `pickerStyle` modifiers to React string literals:

| `variant` value  | SwiftUI analogue         | Rendered form                                                                |
|------------------|--------------------------|------------------------------------------------------------------------------|
| `"menu"`         | `.menu`                  | Compact current-value button in system blue + chevron; opens a frosted-glass popover listbox. |
| `"wheel"`        | `.wheel`                 | Scrolling drum, center selection on a horizontal glass band; snaps to center.|
| `"segmented"`    | `.segmented`             | Horizontal segmented pill group; selected item on a glass pill; icon support via `PickerItem.icon`. |
| `"radioGroup"`   | `.radioGroup`            | Vertical stack of radio rows (label + trailing token-filled checkmark, hairline dividers); flat, **no glass, no moving element**; iOS checkmark-row idiom. |

There is no `tint` axis (not exercised in PickerDemo; default accent is
`--lq-color-accent` = system blue). There is no `size` axis in v1 (not
exercised; see Sizes). The shared `material` and `perf` props are **not** exposed
on `PickerProps` (a control fixes its own materials per ADR-0016/0023); `material`
is set internally to `"frosted"` on the popover panel and `"clear"` on the
`segmented`/`wheel` selection indicators. The `radioGroup` variant sets **no
material at all** — its selection indicator is a flat token-filled shape, the one
Picker variant with no glass or liquid-lens.

### SwiftUI → React prop map

| SwiftUI `Picker` | React `<Picker>` | Notes |
|------------------|------------------|-------|
| `Picker(_ title:, selection: Binding<V>, content:)` | `aria-label` / `aria-labelledby` + `value?: string` + `onChange(next: string)` | `title` becomes the accessible name (via `aria-label`/`aria-labelledby`); `selection: Binding<V>` splits into `value` (controlled) + `onChange`; single-select, string-keyed (ADR-0015). |
| `@State sel = 1` seed | `defaultValue?: string` (default `items[0].value`) | Uncontrolled seed; mirrors Segmented exactly. |
| `Text(opts[i]).tag(i)` | `items: PickerItem[]` where `PickerItem = { value: string; label: ReactNode; disabled?: boolean; icon?: ReactNode }` | `.tag` → `value`; `Text`/`Label` → `label`; `Label(systemImage:)` → `icon`. A string/number `label` renders through the `Text` primitive (`variant="body"`, `color="inherit"` so each option/trigger keeps its own colour authority — accent trigger, primary/secondary option, the wheel selected-colour transition); an element label passes through unwrapped (ADR-0028). |
| `.font(_:)` / `.foregroundStyle(_:)` on labels | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography override forwarded to the internal `Text` of the trigger value **and** every option label (token-backed axes only; ADR-0028). Spread last, so an explicit value wins. Applies only to string/number labels. |
| `.pickerStyle(.menu)` / `.wheel` / `.segmented` / `.radioGroup` | `variant?: PickerVariant` (`"menu" \| "wheel" \| "segmented" \| "radioGroup"`) | The whole variant axis. Default `"menu"`. `radioGroup` is the SwiftUI macOS/visionOS `.radioGroup` style, rendered web-side with the iOS checkmark-row idiom (resolved ADR-0014/0027) — a vertical native-radio group with a trailing flat token-filled checkmark indicator. |
| `.radioGroup` selection idiom (`Picker(selection:)` single `Binding<Hashable>`) | reuses `value` / `defaultValue` / `onChange` (value-bearing **string** triad, NOT the boolean `checked` triad) | `radioGroup` maps its single-select `Binding` to the **same string `value` triad** as `menu`/`wheel`/`segmented` and to Segmented — never Toggle's `checked`. The resolved `value` maps to the checked radio row; a controlled `value` absent from `items` renders no checked row (no raw-key echo). |
| menu presentation state (no SwiftUI counterpart — UIKit/AppKit own the menu presentation) | `open?: boolean` + `defaultOpen?: boolean` (default `false`) + `onOpenChange?(open: boolean)` | The `menu` panel's presentation triad (ADR-0015): `open` switches to controlled mode, `defaultOpen` seeds the uncontrolled state, `onOpenChange` fires on every open/close path (trigger click, selection, `Escape`, outside pointer-down). Delegated to the shared `Popup` primitive. Ignored by `segmented`/`wheel`. |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: `data-disabled` + `aria-disabled` + `pointer-events: none` + removed from tab order. Per-item via `PickerItem.disabled`. |
| `.controlSize(_:)` | — (deferred; see Sizes) | No size axis in v1. |
| `.tint(_:)` | — (deferred; see Out of scope) | No tint axis in v1; accent is always `--lq-color-accent`. |
| `.frame(height: 150)` (wheel) | n/a (component-owned geometry) | iOS drum height; resolved from `--lq-picker-wheel-h`. |
| `Picker(sources:selection:…)` multi-select | — | Out of scope; single-select only. |

## States

The state machine applies to the whole control; per-item `disabled` is an
additional per-option state.

| State | Behaviour |
|-------|-----------|
| `idle` | Default: trigger/row/pill at rest; selection indicator at the selected item. `data-state="idle"`. For `radioGroup` this is the only resting visual state — the checked row shows its indicator, others show none. |
| `open` | (`menu` only) Popup panel is visible; trigger has `aria-expanded="true"`; `data-state="open"`. |
| `dragging` | (`segmented` / `wheel` only) Indicator pill/band is in mid-glide or the drum is scrolling; `data-state="dragging"`. **Never entered by `radioGroup`** — it has no moving element; selection is an instant indicator toggle (a short opacity/scale settle on the dot, engine-idle). |
| `focused` | `:focus-visible` ring on the focused element; visible only on keyboard. For `radioGroup`, the ring is on the focused radio row. |
| `disabled` | Whole-control: `data-disabled`; `aria-disabled="true"`; trigger/row dimmed at reduced opacity; `pointer-events: none`; removed from tab order. Hard-suppresses open: `defaultOpen`/`open` cannot open the `menu` panel and `onOpenChange` never fires. |
| `item-disabled` | Per-item: `PickerItem.disabled`; option greyed; `aria-disabled` on that option; ignored by pointer + keyboard navigation. |

Full transition matrix:

| From → To | Trigger |
|-----------|---------|
| `idle → open` | `menu`: trigger click / `Enter` / `Space` / `↓` |
| `open → idle` | `menu`: option selected / `Escape` / outside-click / `Tab` (focus leaves panel) |
| `idle → dragging` | `segmented`: pointer-down on a non-selected option starts glide; `wheel`: scroll begins. (`radioGroup` has no `dragging` state.) |
| `dragging → idle` | Pointer-up / scroll snap complete / `release()` from lens |
| `idle → idle` (selection) | `radioGroup`: click/`Space` on an unchecked row, or `↑`/`↓`/`←`/`→` onto an enabled row — the indicator moves to that row instantly, `onChange` fires; no intermediate state |
| `idle → focused` | `Tab` brings keyboard focus into the control (for `radioGroup`, onto the checked radio, else the first radio) |
| `focused → idle` | `Tab` moves focus out of the control |
| `any → disabled` | `disabled` prop becomes `true` |
| `disabled → idle` | `disabled` prop becomes `false` |
| `idle → item-disabled` | `PickerItem.disabled` is `true` (per-option attribute, not a runtime transition) |

## Sizes

**Not sizable.** `PickerProps extends ControlProps<HTMLDivElement>` (ADR-0023) —
**no public `size` prop**; geometry is fixed. PickerDemo applies no
`.controlSize(...)` and provides no per-size reference frames; adding a `size`
axis with no authentic reference would be inference-only. The menu, wheel, and
`radioGroup` roots stamp no `data-size`. The `segmented` root carries an internal
`data-size="regular"` — a **fixed non-public geometry constant** inherited
verbatim from SegmentedControl's single canonical size, not a consumer-facing
axis. On coarse pointers the hit target clamps up to `--lq-hit-target-touch`
(44pt) — for `radioGroup` each row is a ≥44pt hit target. (macOS radio buttons do
honour `.controlSize`, but PickerDemo exercises none and there is no per-size
reference frame, so `radioGroup` stays non-sizable like the rest.)

## Interaction

- **Controlled triad (ADR-0015):** value-bearing string triad — `value?:
  string` (controlled selection), `defaultValue?: string` (uncontrolled seed,
  default `items[0].value`), `onChange(next: string)`. Passing `value` switches
  to controlled; otherwise `defaultValue ?? items[0].value` seeds internal state.
  `onChange` always fires the next selected item's `value` string. This is the
  same string-value triad as Segmented (not the boolean `checked` triad of
  Toggle). Both the value triad and the `menu` open triad are owned by the shared
  `useControllableState` machine (§6.1) — a same-value select emits nothing
  (`Object.is`-equal request dropped), and switching a control between
  controlled and uncontrolled after mount is unsupported and dev-warns
  (naming `Picker.value` / `Picker.open`).
- **Collection identity & fallback:**
  - `value` is the stable, consumer-supplied item identity (§16.6 applied to a
    value-keyed collection); the rendered selection resolves by `value`, so
    reordering `items` keeps the selection on the same option.
  - **Duplicate `value`s are a dev-time error** (`console.error` in dev; the
    first match wins in production). Duplicate **labels** are permitted (unique
    `value`s disambiguate them).
  - **Missing-selection fallback** (a controlled `value` not present in
    `items`): a single defined behaviour, no raw-key echo — the `menu` trigger
    renders the empty/placeholder label (never the raw `value` string),
    `segmented` / `radioGroup` render no checked radio, and `wheel` renders no
    selected option. Keyboard focus remains independent: the enabled selected
    item is the entry point, otherwise the first enabled item. The wheel's
    `aria-activedescendant` follows that enabled entry point; it does not mark
    the fallback as selected. Empty/all-disabled collections have no enabled
    entry point. Collection reconciliation never emits `onChange` or rewrites
    controlled selection, and the existing first-item uncontrolled seed is
    preserved even when that item is disabled.
  - Per-item-disabled native radios omit the private radio `name`. WebKit
    otherwise skips enabled Tab targets when a disabled same-name radio stays
    checked. The outer `radiogroup`, checked/disabled ARIA, and visual selection
    are unchanged; reenabling the item restores its shared native group name.
- **`menu` pointer / keyboard:**
  - Trigger click or `Enter`/`Space` opens the listbox popover; `↓` (`ArrowDown`)
    on the trigger opens the panel **and seeds the active option** (the current
    enabled selection, else the first enabled option — APG listbox-button contract).
  - `↑`/`↓` moves the active option; `Enter` selects + closes; `Escape` closes
    without change; outside-click dismisses.
  - Typeahead (optional): first-character matching moves focus to the matching
    option.
  - Focus is restored to the trigger on close regardless of dismissal method
    (handled by the shared `Popup` primitive).
- **`segmented` pointer / keyboard:**
  - Click/tap selects the tapped option; the glass pill glides to it (identical
    to Segmented's indicator motion: `grab()` + `moveTo(index * segWidth)` +
    `release()`).
  - `←`/`→`/`↑`/`↓` move focus AND selection (APG radiogroup: arrows both move
    and select); `Home`/`End` first/last; disabled options skipped; no wrap.
  - Roving tabindex: `tabIndex={0}` on the enabled selected item, otherwise the
    first enabled item; `tabIndex={-1}` on the rest. Arrows continue from the
    focused input even when a controlled parent retains a different selection.
- **`radioGroup` pointer / keyboard:**
  - Click/tap on a row selects it: the trailing checkmark indicator turns on for
    that row and off for the previously-selected row, **in place**
    (no navigation, no glide), firing `onChange` with the newly-selected item's
    `value`. Clicking the already-checked row emits nothing.
  - `↑`/`←` select the previous enabled row; `↓`/`→` select the next enabled row —
    arrows **both move focus AND change selection** (APG Radio Group semantics),
    firing `onChange`. `Space` selects the focused row if not already selected.
  - `Home`/`End` → first/last enabled row. Disabled options are **skipped**;
    **no wrap** (clamp at ends) — mirrors `segmented`/Segmented.
  - Roving tabindex: `tabIndex={0}` on the enabled checked (or first enabled) radio, `tabIndex={-1}`
    on the rest; `Tab` is one stop into/out of the group.
  - Motion: selection is an **instant indicator toggle** (checkmark appears)
    with an optional short opacity/scale settle on the glyph — **no
    `useLiquidLens`, no sliding pill, no drum**. This is the one variant with no
    moving glass element.
- **`wheel` pointer / keyboard:**
  - Continuous scroll-snap drum; pointer/touch drag scrolls the drum; release
    snaps to the nearest row (CSS `scroll-snap-type: y mandatory`); the centered
    row triggers `onChange`. Momentum from native scroll behaviour.
  - Keyboard (accessible listbox fallback): `↑`/`↓` scroll by one row; `Home`/
    `End` to first/last; `Enter` confirms.
  - 44pt minimum touch target per row via `--lq-hit-target-touch`.
- **Disabled:** `pointer-events: none`; not focusable (`tabIndex={-1}`); dimmed.
  `disabled` **hard-suppresses open** — a `defaultOpen`/`open={true}` cannot open
  the `menu` panel while disabled, and `onOpenChange` never fires (charter §3:
  disabling emits nothing / suppresses all interaction).
- **Per-item `disabled`:** option ignored on pointer tap and keyboard navigation;
  `aria-disabled` set on that option element.
- **Touch:** 44pt minimum hit target per interactive element.
- **Motion:** `segmented` and `wheel` center band use `useLiquidLens`
  (shape `"pill"`) for the sliding indicator — same magnification family as
  Toggle/Slider/Segmented: rest pill grows into the glassy magnifier on `grab`,
  glides to the destination, contracts back on `release`. `prefers-reduced-motion:
  reduce` is honoured by the engine idle mode (snap, no glide/magnify); no
  component-level work. `menu` open/close uses the shared `Popup` primitive's
  built-in scale/fade settle. `radioGroup` uses **no lens** at all — its
  indicator fill is an instant token-driven toggle (a short opacity/scale settle
  that snaps under `prefers-reduced-motion: reduce`).

## Accessibility


### Consumer-owned text contract
The custom control root requires aria-label or aria-labelledby.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **ARIA roles per style (WAI-ARIA APG):**
  - `menu` — `Popup.Trigger` is a `<button>` with `aria-haspopup="listbox"`
    + `aria-expanded` + `aria-controls`; `Popup.Content` carries
    `role="listbox"`; each option (a shared `MenuRow`) is `role="option"` +
    `aria-selected`. (APG *Select-Only Combobox / Listbox-button* pattern.)
  - `segmented` — `role="radiogroup"` root; each segment is a native
    `<input type="radio">` (+ `aria-checked`) behind its `<label>`. (APG
    *Radio Group* pattern — native radio semantics, identical shape to Segmented.)
  - `radioGroup` — `role="radiogroup"` root; each vertical row is a native
    `<input type="radio">` (+ `aria-checked`) behind its `<label>`, the leading
    dot/checkmark glyph `aria-hidden`. (APG *Radio Group* pattern — same native
    radio shape as `segmented`, laid out vertically.)
  - `wheel` — `role="listbox"` accessible fallback with `role="option"` +
    `aria-selected`; the visual drum rows are `aria-hidden` except the selected
    one which is announced.
- **Accessible name:** `aria-label` or `aria-labelledby` required on the root;
  the control renders no group text of its own (mirrors Segmented).
- **Roving tabindex:** for `segmented`, `wheel`, and `radioGroup` — `tabIndex={0}`
  on the selected item (or first radio if none checked), `tabIndex={-1}` on the
  rest; `Tab` is one stop into/out of the group.
- **Keyboard map summary:**
  - `menu` trigger: `Enter`, `Space` open; `↓` opens and seeds the active option; `Esc` close.
  - `wheel` (listbox): `↑`/`↓` move + select; `Home`/`End`; `Enter` confirms.
  - `segmented` (radiogroup): `←`/`→`/`↑`/`↓` move + select; `Home`/`End`.
  - `radioGroup` (radiogroup): `↑`/`←` previous, `↓`/`→` next — arrows move + select;
    `Space` selects the focused row; `Home`/`End` first/last.
  - Disabled items are skipped; no wrap (clamp at ends) — mirrors Segmented.
- **`aria-disabled`:** whole-control and per-item disabled both use
  `aria-disabled` (not `disabled` attribute, since most roots are `<div>` not
  native `<input>`); `data-disabled` provides the CSS hook.
- **Color-only (ADR-0019):** selection is conveyed by indicator / band
  **position** (`segmented` / `wheel`) + the checkmark glyph in the `menu` popover
  (`Two ✓` — cite: `light/menu--open.png`), never colour alone. For `radioGroup`
  the cue is the **trailing checkmark glyph** (a shape cue), never the
  blue tint alone (cite the iOS single-select analog
  `light/navigationLink--destination.png`, which shows a checkmark, not merely a
  tint). The system-blue accent is supplementary. The `-ic` increased-contrast palette is automatic via
  the token cascade (`data-glass-contrast`); the component references only base
  tokens (no hand-named `-ic` colour, ADR-0024).
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow` on `:focus-visible`:
  2px halo of `--lq-color-bg-primary` immediately around the element, then 2px
  ring of `--lq-color-accent` outside it. No per-instance ring colour (no `tint`
  axis).
- **Contrast:** Apple HIG system-colour pairings; e2e axe gate downgrades
  `color-contrast` to warning per ADR-0005 (`runAxeWithHigPolicy`).

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, no absolute units (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`) in
component source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute
selectors in the component CSS, not inline `style` (only the engine's
lens/glass custom-prop carve-out via `GlassPrimitive` is permitted inline).

- **Accent / current-value text (`menu` trigger):**
  `--lq-color-accent` (theme-stable system blue by default; replaces `--lq-color-
  system-blue-default-{light,dark}` with the shared accent token so the control
  is consistent with the rest of the system).
- **Popup panel (`menu`):** `GlassPrimitive material="frosted"`
  inside `Popup.Content`; the four-layer glass surface (`--lq-glass-*`) is
  owned by the engine via `useGlass`; Picker never references `--lq-glass-*`
  directly. Drop shadow `--lq-shadow-ambient-*`; radius `--lq-radius-large`.
- **Selection indicator (`segmented`):** `GlassPrimitive material="clear"`
  pill; the coat opacity is `calc(1 - var(--lq-lens-progress))`, revealing the
  magnifier mid-glide exactly as Toggle/Slider/Segmented do. Coat fill =
  `color-mix(in srgb, light-dark(var(--lq-color-bg-primary), …light-grey…)
  <indicator-alpha>%, transparent)` via `--lq-picker-indicator-alpha`; scheme-
  adaptive. Pill radius `--lq-radius-pill`; pill inset `--lq-picker-pad`.
- **Selection band (`wheel`):** a solid-fill `aria-hidden` `<div
  class="lq-picker-wheel-band">` spanning the drum width, inset
  `--lq-picker-wheel-band-inset` each side. Fill `--lq-picker-wheel-band-fill`
  = `light-dark(var(--lq-color-label-quaternary-light),
  var(--lq-color-label-quaternary-dark))` — a pure per-scheme token (no manual
  opacity / `color-mix`); the quaternary label colour already carries the
  scheme-appropriate translucency, so the band reads as glass over the drum in
  light and a raised surface in dark without hand-tuned alpha. Radius
  `--lq-picker-wheel-band-radius` (`--lq-radius-pill`); height
  `--lq-picker-wheel-band-h`.
- **Selection indicator (`radioGroup`):** a **flat token-filled** shape — no
  glass, no `color-mix`, no lens. iOS checkmark-row idiom (resolved
  ADR-0014/0027, iOS-faithful-first over the macOS radio-dot idiom): unselected
  rows show no indicator glyph; the selected row shows a trailing checkmark
  glyph at `--lq-color-accent`, `--lq-icon-size-small`, `aria-hidden`. Indicator
  diameter `--lq-icon-size-small`.
- **`radioGroup` row labels — selected & unselected:** both at
  `--lq-color-label-primary` (the iOS list analog renders every label at full
  primary contrast — selection is carried by the indicator glyph, not by dimming
  the other labels, unlike the `wheel`/`segmented` secondary-label rule).
  Item-disabled → `--lq-color-label-secondary`.
- **`radioGroup` row separators:** hairline dividers between rows at
  `--lq-color-separator` (iOS checkmark-row idiom).
- **Option labels — selected:** `--lq-color-label-primary`. **Unselected:**
  `--lq-color-label-secondary`. All rows render at the same weight and size (no
  bold or larger step) — the non-colour distinguishing cue is the indicator / band
  **position** (`segmented` / `wheel`) or the checkmark glyph (`menu`), not weight.
  Fading wheel neighbours: CSS opacity off scroll position (no token; pure CSS
  `@property` / `scroll-driven` or `--lq-lens-progress` analogue).
- **Chevron icon (menu trigger):** `--lq-color-label-secondary`; sized
  `--lq-icon-size-small`.
- **Checkmark (menu popover selected option):** `--lq-color-accent`; sized
  `--lq-icon-size-small`; `aria-hidden="true"`.
- **`--lq-picker-pad`:** the single component-local padding token feeding BOTH
  block and inline axes (ADR-0026 `padding_symmetry`). Applied to the segmented
  selection pill inset, the trigger button padding, and each `radioGroup` row's
  block+inline padding (the gap between the indicator, label, and row edge).
- **Wheel geometry:** `--lq-picker-wheel-h` (drum visible height; anchored to
  the SwiftUI `.frame(height: 150)` = `~150pt`; resolved via `--lq-space-*`),
  `--lq-picker-wheel-band-h` (center band height = one row), composed from
  `--lq-space-*`.
- **Hit target:** `--lq-hit-target-touch` (44pt) via
  `(pointer: coarse) and (hover: none)` on each interactive element.
- **Motion lens props** (`--lq-lens-progress`, `--lq-lens-x`, `--lq-lens-stretch`)
  are owned/written by the glass engine (`useLiquidLens`); CSS only consumes them.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the token
  cascade; the component does nothing — it never hand-names an `-ic` colour
  (ADR-0024).

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the iOS 44pt
touch clamp and frosted glass popover are the iOS defaults; both light and dark
schemes are required).

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (Picker has
none). The component renders at its single fixed geometry inside each viewport;
the matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Platform-specific notes:
- **iOS/iPadOS:** `menu` popovers use the shared `Popup` frosted glass panel
  (same as macOS); 44pt touch targets enforced on all options. HIG source:
  [iOS 26 Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers).
- **macOS:** `wheel` style is visually unusual on macOS (no native analogue);
  it is spec'd and shipped but is a secondary concern. The `menu` style is the
  primary macOS style. HIG source: [macOS 26 Pop-up Buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons).
- **`radioGroup` is a macOS/visionOS-native style** (SwiftUI `.pickerStyle(.radioGroup)`);
  `.radioGroup` is **not available on iOS/iPadOS**, where the HIG single-select
  idiom is a checkmark list. There is no first-party iOS render of a radio group
  in the demo-app capture (the sim runs iOS 26). The captured single-select analog
  is the `.navigationLink` destination checkmark list
  (`light/navigationLink--destination.png`, light+dark). **Resolved** (autonomous
  Phase-5 run, 2026-07-16, iOS-faithful-first per ADR-0014/ADR-0027 — the sim
  render wins over the macOS HIG idiom): the web render uses the captured iOS
  **trailing checkmark row** idiom with hairline row dividers, not the macOS
  leading radio-dot idiom, across every platform/viewport cell (no
  platform-conditional branching). HIG source (macOS radio buttons, superseded
  by the resolution above):
  [macOS 26 Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles).
- **iPadOS:** same styles as iOS; popover positions relative to the trigger.

Initial Playwright coverage captures the default `menu` style (closed rest, light
+ dark) across the five viewports on Chromium per scheme; style × state ×
platform parametrisation is a v0.1 follow-up (LQ-tbd), consistent with Toggle /
Slider / Segmented.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   `menu` style (closed/rest, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤ 0.005.
   Full (style × state × platform) matrix coverage is the v0.1 follow-up
   (LQ-tbd).
4. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`, `viewport_matrix.py`,
   `controlled_props.py`, `shared_props_base.py`, `material_presentational_only.py`,
   `size_sized_controls_only.py`, `restricted_colors.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green (`PickerProps extends ControlProps<HTMLDivElement>`,
   declares no `material`/`perf`/`size`; glass is on `Popup.Content` and on the
   `GlassPrimitive` indicators only; `Popup.Content` owns its material
   internally).
7. **Verified.** The shared `Popup` primitive (`src/shared/popup.tsx`) is reused
   for the `menu` style — portal, positioning, Escape/outside-pointerdown
   dismissal, and focus-restore all live there; no hand-rolled overlay, portal,
   or dismissal remains in Picker.
8. **`radioGroup` variant.** `variant="radioGroup"` renders a `role="radiogroup"`
   root of native `<input type="radio">` rows laid out vertically, each with a
   `Text` label followed by a trailing flat token-filled checkmark indicator
   (iOS checkmark-row idiom) and a hairline row divider; the
   variant declares **no `GlassPrimitive` and no `useLiquidLens`** (grep-checkable
   absence in the `radioGroup` render path), and its indicator draws only
   `--lq-color-accent` / `--lq-color-label-*` / `--lq-color-separator` tokens.
9. **`radioGroup` keyboard.** `↑`/`←` selects previous enabled row, `↓`/`→` next,
   `Space` selects the focused row, `Home`/`End` first/last; disabled rows are
   skipped and selection clamps (no wrap); every arrow move fires `onChange` with
   the newly-selected `value` (APG Radio Group). Roving tabindex places one tab
   stop on the checked row (or first if none checked).
10. **`radioGroup` selection is color-independent.** The checked row is marked by
    the indicator glyph/dot shape, not by colour alone; a controlled `value`
    absent from `items` renders no checked row (no raw-key echo), matching the
    other variants' missing-selection rule.

## Out of scope

- **`size` axis** — `PickerProps extends ControlProps` (not `SizedControlProps`,
  ADR-0023); no `size` prop. PickerDemo exercises no `.controlSize`.
- **`tint` axis** — no `tint` prop in v1; accent is always `--lq-color-accent`.
  PickerDemo exercises no `.tint`.
- **`.inline` style** — removed; the SwiftUI `.inline` pickerStyle is out of scope.
- **`.navigationLink` style** — removed; the SwiftUI `.navigationLink` pickerStyle is out of scope.
- **Multi-select** — `Picker(sources:selection:…)` binding form is out of scope;
  single-select string value only (applies to `radioGroup` too).
- **`radioGroup` horizontal orientation** — the group is **vertical-only** in v1
  (HIG radio groups and the captured single-select analog are vertical); no
  `orientation` axis.
- **`radioGroup` glass/material on the indicator** — the selection dot/checkmark
  is a flat token-filled shape by decision; no `material` prop, no
  `GlassPrimitive`, no `useLiquidLens` on this variant (unlike every other Picker
  variant). Any future glassy radio treatment is a follow-up.
- **`radioGroup` per-size / tint** — no `size` or `tint` axis; the indicator is
  always `--lq-color-accent`. macOS `.controlSize` on radio buttons is deferred
  (no per-size reference frame).
- **Tick marks / step indicators** — no drawn notches in the wheel drum in v1.
- **Advanced 26-era SwiftUI forms** — `neutralValue`, `enabledBounds`,
  `currentValueLabel`, `ticks`/`tick` builders deferred.
- **Real icon set for `segmented`** — `PickerItem.icon` accepts a `ReactNode`; in
  v1 consumers pass the LQ-710 `<Icon>` or any node. A full glyph registry is a
  follow-up.
- **`navigationLink` native routing** — the web equivalent is a `Popup`
  sheet, not a real navigation push; full router integration is deferred.
- **GPU shader passes** — CSS/SVG only (ADR-0011).
- **`asChild` / Slot composition** — omitted; the control is fixed internal
  elements with engine-driven motion (ADR-0016).

---

**Spec sign-off:** pending human review · LQ-716
