# DatePicker

A month calendar grid for selecting a single date, rendering Apple's Liquid
Glass material on its own frosted card surface — the web analogue of SwiftUI
`DatePicker(…)` with `.datePickerStyle(.graphical)`.

This build skipped the simulator-reference pipeline (no `refs/sim/date-picker/`
capture) per explicit human instruction — the same design-driven posture as
Label and ContextMenu. The authoritative input is
`tmp/refs/date-picker/understand.md`, itself built from a single reference
screenshot of SwiftUI's `.graphical` style, the SwiftUI `DatePicker` API docs,
Apple HIG Pickers, and the W3C APG Date Picker Dialog grid pattern. That
screenshot — not a `refs/sim/date-picker/` render — is the visual oracle
`/check-component` grades against (see Out of scope).

## Purpose

Let a person choose one calendar date from a month grid — the "pick a due
date" / "pick a birthday" control. SwiftUI's `DatePicker` covers date, time,
and combined pickers across three `pickerStyle` values (`.graphical`,
`.compact`, `.wheel`); this component ships only the `.graphical` month-grid
form in v1 (see Variants) — a header naming the visible month, a row of
weekday initials, and a 7-column grid of day cells, one of which may be
selected.

DatePicker is interactive and controlled (see Interaction) — unlike
`Label`/`LabeledContent`/`Divider`/`Gauge`, it owns real gesture, focus, and a
value. It also owns its glass surface directly: the whole card is a
component-fixed frosted material, not a knob a consumer chooses (ADR-0016/
0023) — there is no `material`/`perf` prop, mirroring Picker's popover panel
and Segmented's track, which also fix their own material internally.

The single SwiftUI invariant this component exists to preserve: the displayed
value is always a whole calendar date (year, month, day) with no time-of-day
component in v1 — `displayedComponents: .date` is the only supported shape;
`.hourAndMinute` is Out of scope.

## Anatomy

DOM root: `<div class="lq-date-picker" role="group" aria-label|aria-labelledby>`
on the component's own frosted glass surface (`useGlass({ material: "frosted" })`
fixed internally — satisfies `glass_required`; no `material`/`perf` prop
exposes it to a consumer). Inside, in fixed top-to-bottom order:

The card has **two mutually exclusive body modes**, switched by the header's
month-year disclosure: the **month view** (collapsed — the default) and the
**month/year wheel** (expanded). The header itself is always present.

1. **Header** (`.lq-date-picker-header`, a flex row: the disclosure takes the
   remaining inline space, the nav cluster its natural two-circle footprint):
   - **Month-year disclosure** — the visible month/year (e.g. "September
     2021") is a real, actionable **`DisclosureGroup`** (`../disclosure-group/
     disclosure-group`), not a decorative glyph. `label={headerLabel}` with the
     component's `labelProps?: LabelProps` (a shared `Pick<TextProps, …>` from
     `shared/text-label`) threaded **verbatim** into DisclosureGroup's own
     `labelProps` seam. No literal typography object is hardcoded: when a
     consumer omits `labelProps`, DisclosureGroup's own headline/bold/primary
     defaults govern the label's look, matching the reference screenshot; a
     consumer that supplies `labelProps` retypes those axes (spread last, so an
     explicit value wins). The DisclosureGroup is **controlled** off DatePicker's
     own `monthYearExpanded` state (`expanded` + `onExpandedChange`), seeded
     collapsed: because expanding SWAPS the card's body, DatePicker has to read
     the flag, so it owns it. That state is still **internal UI state**, exactly
     like `visibleMonth`; it is never a `DatePickerProps` prop (see
     Interaction). `disabled={disabled}` cascades the whole
     control's disabled state onto the header button. DisclosureGroup renders
     its own rotating `chevron-right` `Icon` — that IS the SwiftUI header
     disclosure chevron (`GraphicalDatePickerStyle`'s header disclosure); no
     separate glyph is rendered.
   - **Disclosed content** (`DisclosureGroup`'s `children`, mounted only while
     expanded, dropping BELOW the header row and taking the day grid's place —
     spec `## Interaction`) — `.lq-date-picker-monthyear`, spanning the card's
     **full content width** (the nav is unmounted while expanded, so nothing
     narrows the disclosure) and the month view's own height, holding two
     independent, fully controlled wheel columns:
     - **Month wheel** — `aria-label="Month"`, 12 items (`MONTH_ITEMS`,
       `value` = the month index `"0".."11"` as a string, matching
       `Date#getMonth()`), `value={String(visible.month)}`.
     - **Year wheel** — `aria-label="Year"`, a range **derived from
       `[min,max]`** (`min`'s year … `max`'s year), falling back to a fixed,
       deterministic `1900 … 2100` window when neither bound is set (not
       derived from `new Date()`, so the wheel's row count never depends on the
       run date), `value={String(visible.year)}`.
     Selecting either row navigates `visibleMonth` — never `value`, never
     `onChange` (see Interaction). Month names + numerals are `Intl`-formatted
     (see `locale`/`calendar` under Variants).
   - **Prev/next month chevrons** — two separate real `<button>` elements
     (`Icon name="chevron-left"` / `"chevron-right"`, label-primary
     `currentColor`, day-cell-sized circular hitboxes), `aria-label="Previous
     month"` / `aria-label="Next month"`, fully wired: each moves
     `visibleMonth` by one month (see Interaction). They page the day grid, so
     they belong to the month view: **mounted only while collapsed**, and
     unmounted together with the grid when the disclosure expands (which is what
     frees the header's full width for the wheel).

Items 2 and 3 below are the **month view** — mounted only while the disclosure
is collapsed, and replaced by the disclosed wheel when it expands:

2. **Weekday header row** — `role="row"` of seven `role="columnheader"` cells,
   one per weekday, Sunday-first (`SUN MON TUE WED THU FRI SAT`), rendered via
   `Text` (`variant="caption"`, `color="secondary"`, uppercase, ADR-0028).
   Each carries an `aria-label` of the full weekday name (e.g. "Sunday") so
   the abbreviation is not the only accessible name.
3. **Day grid** — `<div role="grid" aria-label="…">`, 7 columns × 6 rows
   (`grid-template-columns: repeat(7, 1fr)`, gap `--lq-date-picker-gap`), built
   from the pure `buildMonthMatrix(year, month)` helper (see Tokens/date-math
   note under Accessibility → this section documents structure, date-math
   lives in the component's pure helpers). One `role="row"` per week; each
   cell is `role="gridcell"`:
   - **Day cell** — a focusable element (square, `--lq-date-picker-cell` ×
     `--lq-date-picker-cell`) containing the day-of-month numeral (`Text`,
     `variant="body"`, `color="primary"`), `aria-selected`, `aria-label` the
     full localized date (e.g. "23 September 2021"), `data-selected` /
     `data-today` (optional) attributes.
   - **Selected day** — the numeral sits on a solid `--lq-color-accent` disc
     (diameter `--lq-date-picker-cell`, `border-radius: var(--lq-radius-pill)`)
     with `--lq-color-on-action-primary` numerals — the single visual
     selection indicator, paired with the programmatic `aria-selected` so
     selection is never colour-only (ADR-0019, see Accessibility).
   - **Empty pad cell** — leading/trailing calendar-grid slots outside the
     visible month (e.g. September 2021's three leading Sun/Mon/Tue slots
     before the 1st, which falls on a Wednesday) are `role="gridcell"` with no
     content, `aria-hidden="true"`, and not focusable — never an
     adjacent-month numeral (v1 renders no inter-month navigation via day-cell
     tap).

There is no separate glass "moving" element the way Toggle/Slider/Segmented
have a thumb — the day grid does not glide. The thing that repositions per
interaction is the roving-tabindex **focus**, which moves between day cells
(see Accessibility); `visibleMonth` swaps the grid's rendered week rows
outright on prev/next/PageUp/PageDown rather than animating between months
(no `useLiquidLens` binding — Out of scope, see Out of scope).

`date-picker.stories.tsx` draws its `StorySection` titles from
`STORY_SECTION_VOCAB` (`scripts/checks/story_sections.py`): a `"Styles"`
section renders the default calendar pinned to the reference screenshot's
month (September 2021, day 23 selected, light + dark) as the primary visual
oracle comparison; a `"States & Content"` section sweeps `default` /
`focused` (a day cell showing the `:focus-visible` ring) / `expanded` (the
header's month/year wheel disclosure open) / `disabled`; a `"Controlled"`
section wires a live calendar — `value` + `onChange` round-trip through
parent `useState`, caption mirrors the committed date.

## Variants

`variant?: "graphical"`, default and only member — a single-member,
forward-compatible axis (mirrors how Picker tables its multi-member `variant`
axis, narrowed here to one). This is the **whole** variant axis in v1: the
SwiftUI `.compact` and `.wheel` `datePickerStyle`s are Out of scope, not a
partially-implemented second/third `variant` value.

There is no `tint`, no `size`, and no `material`/`perf` prop —
`DatePickerProps extends ControlProps<HTMLDivElement>` (ADR-0023; charter §4 —
the concrete `role="group"` root, so `ref` is `Ref<HTMLDivElement>`), the plain
tint-free, non-sized interactive-control base (the same base Picker itself
extends) —
**not** `PresentationalProps` (DatePicker is a real interactive, controlled
control per Interaction, not a card/panel a consumer materials) and **not**
`SizedControlProps` (no reference exercises a `.controlSize` sweep for
`.graphical`; see Sizes). The accent is always `--lq-color-accent`; the
frosted card material is fixed internally via `useGlass`.

### SwiftUI → React prop map

| SwiftUI init / modifier (verbatim signature) | React prop / shape | Notes |
|---|---|---|
| `init(_ titleKey:, selection: Binding<Date>)` / `init<S>(_ title:, selection: Binding<Date>)` | `value?: Date` + `onChange?: (next: Date) => void` | `Binding<Date>` splits into controlled `value` + `onChange` (ADR-0015 shape). **Deviates from ADR-0015's string-keyed convention**: dates are a continuous domain, not an enumerable option set (unlike Picker/Segmented's `value: string`), so the controlled value is a `Date` object, not a string key. The hidden `titleKey`/`title` becomes the accessible name via `aria-label`/`aria-labelledby` (no visible title renders in `.graphical`). |
| `@State private var date = Date()` seed | `defaultValue?: Date` | Uncontrolled seed. When neither `value` nor `defaultValue` is supplied, the default is today's date at runtime; Storybook stories pin a fixed epoch (September 23, 2021) for deterministic visual-parity grading against the reference screenshot. |
| `.datePickerStyle(.graphical)` | `variant?: "graphical"` (default, only member) | The whole variant axis in v1. |
| `.datePickerStyle(.compact)` | — (Out of scope) | Compact text-field-with-popover style; deferred. |
| `.datePickerStyle(.wheel)` | — (Out of scope) | Scrolling wheel style; deferred. |
| `init(_:selection:in: ClosedRange<Date>, displayedComponents:)` | `min?: Date` / `max?: Date` | **In scope** (Phase 3). Days outside `[min,max]` are `aria-disabled` + `data-disabled`, non-selectable, and excluded from the roving tabindex (the reference screenshot's greyed 24–30 behaviour). The year wheel's range derives from `[min,max]` (default `1900–2100`). An Invalid Date bound is ignored with a dev warning. |
| `displayedComponents: .date` (default) | (implicit — no prop) | Date-only; the only supported shape in v1. |
| `displayedComponents: .hourAndMinute` / `[.date, .hourAndMinute]` | — (Out of scope) | No time-of-day wheel in v1. |
| `Calendar.firstWeekday` | `firstDayOfWeek?: 0..6` | First weekday column (0 = Sunday … 6 = Saturday); reorders the weekday headers and the leading-pad offset. Default derived from `locale` (`Intl.Locale#getWeekInfo`), else `0` (Sunday). |
| `Text.environment(\.locale)` / `Environment(\.locale)` | `locale?: string` | BCP-47 locale for `Intl` month/weekday names + day numerals. Default `"en-US"` (omitting it reproduces the historic English output byte-for-byte). |
| `environment(\.calendar)` | `calendar?: string` | `Intl` calendar id for name/numeral **formatting only**; the grid stays Gregorian in v1 (alternate-calendar month arithmetic is a scoped follow-up — see Out of scope). Default derived from `locale`, else `"gregory"`. |
| `.datePickerStyle`'s label-view typography | `labelProps?: LabelProps` | Header month/year label typography overrides (ADR-0028), threaded verbatim into the internal `DisclosureGroup`'s own `labelProps`; omitted → DisclosureGroup's headline/bold/primary defaults govern. |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: `aria-disabled` + `data-disabled` + `pointer-events: none` + every day cell removed from the tab order (mirrors Segmented/Picker). |
| `@ViewBuilder label` (hidden in `.graphical`) | `aria-label` / `aria-labelledby` (required) | SwiftUI's `.graphical` style never shows the label visibly; this component renders no group text of its own either — an accessible name **must** be supplied by the caller. |
| *(no analogue — web-only)* | `ref?: Ref<HTMLDivElement>` | `DatePickerProps extends ControlProps<HTMLDivElement>` — the concrete `role="group"` root element (charter §4 rule 1/2; `useForwardedRef<HTMLDivElement>`), not a bare `Ref<HTMLElement>`. |
| *(no analogue — web-only)* | no `size` / `material` / `perf` prop | Not sizable (ADR-0018/0023); the frosted card material is fixed internally, never a consumer knob. |
| *(no analogue — web-only)* | `visibleMonth` — **internal state, not a prop** | The displayed year+month. Prev/next chevrons and `PageUp`/`PageDown` move it without changing `value`; selecting a day sets `value` and, if the day is outside `visibleMonth`, syncs `visibleMonth` to match. See Interaction. |
| `GraphicalDatePickerStyle`'s header disclosure (month/year → wheel morph) | `DisclosureGroup` (`../disclosure-group`) wrapping two `Picker variant="wheel"` selectors (`../picker`) | **In scope** — a composition of two already-built catalog components, not a new prop: `DatePickerProps` gains no disclosure-open / month / year prop. The disclosure's expanded/collapsed state is internal UI state, exactly like `visibleMonth`. |

## States

The state machine applies to the whole control; the focused-day identity is a
sub-state of `idle`/`focused`, and `visibleMonth` is separate internal
navigation state (not part of the ARIA-visible state machine, but its
transitions are enumerated below since it is real component state).

| State | Behaviour |
|---|---|
| `idle` | Default rest: exactly one day cell is the roving-tabindex stop (`tabindex="0"`) — the selected day if it lies within `visibleMonth`, else the first focusable day of `visibleMonth`. `data-state="idle"`. |
| `focused` | A day cell holds keyboard focus; `:focus-visible` ring shown via `--lq-focus-ring-color`. `data-state="focused"`. |
| `disabled` | Whole-control: `data-disabled`; `aria-disabled="true"`; card dimmed; `pointer-events: none`; every day cell and both chevron buttons removed from the tab order. |

Full transition matrix:

| From → To | Trigger |
|---|---|
| `idle → focused` | `Tab` brings keyboard focus into the grid, landing on the roving-tabindex day; or pointer focus on a day cell |
| `focused → idle` | `Tab`/`Shift+Tab` moves focus out of the grid |
| `focused → focused` (roving stop moves) | `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`/`Home`/`End`/`PageUp`/`PageDown` moves the focused day cell (see Accessibility); the previously-focused cell's `tabindex` reverts to `-1`, the newly-focused cell's becomes `0` |
| `any → disabled` | `disabled` prop becomes `true` |
| `disabled → idle` | `disabled` prop becomes `false` |
| `value: unset → set` / `value: A → B` | `Enter`/`Space` on the focused day, or a pointer tap/click on any day cell — commits that date as `value`, fires `onChange` |
| `visibleMonth: M → M±1` | Prev/next chevron click, `PageUp`/`PageDown`, or an arrow-key move that crosses a month boundary — moves `visibleMonth` only; does **not** change `value` |
| `visibleMonth: M → M'` (sync) | **Any** external `value`/`defaultValue` change — same-month OR cross-month — re-resolves the roving-tabindex stop onto the new selection (and syncs `visibleMonth` when the new `value` is in a different month). The stale-stop same-month case (roving `tabindex="0"` left on the prior day) is **forbidden** (W3C APG grid pattern; audit §6.10 fix). In-grid keyboard/pointer navigation always keeps the focused day inside `visibleMonth`, so this sync path fires only for external changes. |

The `calendar` option changes formatting only. Accessible day names are complete
localized dates from one `Intl.DateTimeFormat`; visible cell numerals and the
month/year navigation still address Gregorian dates. A header formatted in
another calendar does not imply alternate-calendar grid or wheel arithmetic.

## Sizes

**Responsive fixed-size targets.** The card adapts horizontal padding and gaps to its container. Below the minimum seven-target width it scrolls internally; coarse-pointer cells retain the touch-target minimum.

**Not sizable.** `DatePickerProps extends ControlProps` (ADR-0023) — no `size`
axis; geometry is fixed (the 7-column grid and `--lq-date-picker-cell` day-cell
square). The reference screenshot exercises no `.controlSize` sweep for
`.graphical` either. Unlike `Label` (which has no interactive hit target at
all), the 44pt `--lq-hit-target-touch` clamp **does** apply here — each day
cell is a real tap target, and on coarse pointers (`(pointer: coarse) and
(hover: none)`) its hit area clamps up to `--lq-hit-target-touch` even where
`--lq-date-picker-cell` alone would resolve smaller, so no day ever falls
below the 44pt minimum on iOS/iPadOS.

## Interaction

The optional `labels` object supplies caller-owned `previousMonth`, `nextMonth`,
`monthAndYear`, `month`, and `year` accessible names. Omitted fields retain the
existing English defaults. `locale`/`calendar` still format date content; they
do not invent translations for these actions. This changes no visible text or
control geometry.


**Controlled: yes** (ADR-0015/0017 marker — `controlled_props` fires and must
be satisfied). The controlled triad: `value?: Date` (controlled selection),
`defaultValue?: Date` (uncontrolled seed, default today's date at runtime),
`onChange?: (next: Date) => void` (fires whenever a day is committed, in both
controlled and uncontrolled modes). Passing `value` switches the component to
controlled mode; otherwise `defaultValue` seeds internal state.

**Deviation from ADR-0015's string-keyed convention:** every other
value-bearing control in the catalog (Picker, Segmented) uses a
`value: string` drawn from a finite, enumerable `items`/`children` option set.
DatePicker's domain is a continuous calendar date, not an enumerable set, so
`value`/`defaultValue` are typed `Date`, not `string`. This is a deliberate,
documented narrowing of the ADR-0015 shape to fit a continuous domain — the
triad's *shape* (controlled + uncontrolled seed + `onChange`) is unchanged.

**Controlled contract (§8 obligations).** Routed through the shared
`useControllableState` machine (§6.1): the mode is `value !== undefined`,
resolved each render. A later `defaultValue` is ignored once controlled; a
controlled↔uncontrolled mode switch after mount is unsupported and dev-warns.
A parent re-render with an equal `value` emits no `onChange` (it never fires on
a prop change — only on a user commit). Committing a day always fires
`onChange` exactly once, even re-selecting the already-selected day (a discrete
user action; `shouldNotify` never suppresses it on value equality). An Invalid
`Date` in `value`/`defaultValue`/`min`/`max` is sanitized (rejected, with a dev
`console.error`) and the control falls back to its deterministic default.
**Deterministic SSR:** "today" is resolved once at mount; supply `defaultValue`
for a byte-stable server render — without it, the uncontrolled seed resolves to
the client's "today" at mount.

**`visibleMonth` is separate internal state, not part of the controlled
triad.** It is never exposed as a prop and never appears in `onChange`.
Prev/next-month chevrons, `PageUp`/`PageDown`, and the header's month/year
wheel selectors move `visibleMonth` alone, leaving `value` untouched and
firing no `onChange`. Selecting a day (`Enter`/`Space`/tap/click) sets
`value` and fires `onChange`; if the selected day lies outside the current
`visibleMonth` (reachable only from an external `value`/`defaultValue`
change, since in-grid keyboard/pointer selection always targets a day
already inside `visibleMonth`), `visibleMonth` syncs to match.

**The header disclosure's expanded/collapsed state is a THIRD kind of
internal UI state, alongside `visibleMonth` and the roving-tabindex focus
day — never a controlled/uncontrolled prop pair.** DatePicker holds it
(`monthYearExpanded`, seeded `false`) and drives `DisclosureGroup` as a
controlled group, because the flag **switches the card's body**: collapsed
renders the month view (weekday row + day grid + nav chevrons); expanded
unmounts all three and renders the full-width month/year wheel in their place —
the iOS `.graphical` header morph. `DatePickerProps` still exposes no way to
read or drive it. Selecting a row in either wheel calls the SAME
`visibleMonth`-navigation path the nav chevrons use (a shared
`navigateToMonth` helper internally) — the disclosure's own open/closed state
is completely orthogonal to that navigation and never changes as a side
effect of it (choosing a month does not auto-collapse the disclosure).

- **Pointer:**
  - Click/tap a day cell → commits that date as `value`, fires `onChange`,
    moves the roving-tabindex stop to that cell.
  - Click either chevron `<button>` → moves `visibleMonth` by one month; no
    change to `value`; no `onChange` fired.
  - Click the month/year disclosure header → toggles `monthYearExpanded`,
    swapping the card's body between the month view (weekday row + day grid +
    nav chevrons) and the month/year wheel; no change to `value`,
    `visibleMonth`, or `onChange`.
  - Click a row in the month or year wheel (while expanded) → moves
    `visibleMonth` to that month/year via the shared `navigateToMonth` path;
    no change to `value`; no `onChange` fired — identical contract to the nav
    chevrons.
- **Keyboard (grid, reusing the roving-tabindex + `onKeyDown` idiom from
  `segmented-control.tsx`):**
  - `ArrowLeft`/`ArrowRight` — move focus ∓1 day.
  - `ArrowUp`/`ArrowDown` — move focus ∓1 week.
  - Crossing a month boundary in any arrow direction re-navigates
    `visibleMonth` and lands focus on the corresponding day in the new month.
  - `Home`/`End` — move focus to the first/last day of the rendered week using the resolved `firstDayOfWeek`. Keyboard candidates are clamped to inclusive bounds before focus is queued; Enter/Space commit the enabled DOM-focused day, never a repaired stale day.
  - `PageUp`/`PageDown` — move `visibleMonth` to the previous/next month,
    keeping the focused day-of-month where that day exists in the new month
    (else clamping to the nearest valid day).
  - `Enter`/`Space` — select the focused day: sets `value`, fires `onChange`.
  - `Tab`/`Shift+Tab` — exactly one stop into/out of the grid (roving
    tabindex); prev/next chevrons are separate, ordinary tab stops before the
    grid.
- **Disabled:** `pointer-events: none`; every day cell `tabindex="-1"`; both
  chevron buttons `disabled`; the whole control dimmed.
- **Touch:** 44pt minimum hit target per day cell (see Sizes).
- **Motion:** none. Unlike Toggle/Slider/Segmented/Picker, DatePicker binds no
  `useLiquidLens` — there is no glass thumb/pill/band that glides. Selecting a
  day or moving `visibleMonth` re-renders the grid's content directly; any
  cross-fade/settle transition, if added later, is a CSS-only concern outside
  this spec's motion contract (see Out of scope).

## Accessibility

Follows the W3C APG "Date Picker Dialog" grid keyboard pattern (the calendar
portion of it — the dialog/popover chrome around a date field is Out of
scope; this component is the bare grid, always visible, not a popover), and
reuses the roving-tabindex + `onKeyDown` idiom from `segmented-control.tsx`
(one `tabindex="0"` stop, rest `tabindex="-1"`, arrow keys move the stop and
call `e.preventDefault()`, `.focus()` on the newly-active element).

- **Root:** `role="group"` with a required `aria-label`/`aria-labelledby`
  (SwiftUI's `.graphical` label is hidden; this component likewise renders no
  visible group text — ADR-0017's "ARIA is contractual, not decorative").
- **Calendar grid:** `role="grid"` with `aria-label` (e.g. "September 2021").
  - One `role="row"` of seven `role="columnheader"` weekday cells, each with
    an `aria-label` of the full weekday name (see Anatomy).
  - One `role="row"` per week; each cell `role="gridcell"`.
- **Day cell:** `aria-selected` (`"true"` only on the selected day, `"false"`
  or absent otherwise), `aria-label` the full localized date ("23 September
  2021"), `data-selected` / `data-today`. Roving tabindex: exactly one day
  carries `tabindex="0"` at any time (the selected day if visible, else the
  first focusable day of `visibleMonth`); every other day is `tabindex="-1"`.
- **Empty pad cell:** `role="gridcell"`, `aria-hidden="true"`, not focusable,
  no `tabindex` at all — never a roving-tabindex stop.
- **Prev/next chevrons:** real `<button aria-label="Previous month">` /
  `<button aria-label="Next month">` — ordinary tab stops, not part of the
  grid's roving tabindex. Present only in the month view (collapsed); while the
  disclosure is expanded they are unmounted, so they are absent from the
  accessibility tree and the tab order alongside the grid.
- **Month/year disclosure:** a real `DisclosureGroup` (see Anatomy) — its
  header is a native `<button aria-expanded> aria-controls="…">` whose
  accessible name is the live month/year label (e.g. "September 2021"), an
  ordinary tab stop, not part of the grid's roving tabindex. While expanded,
  `aria-controls` points at the content region hosting the two
  `role="listbox"` wheels (`aria-label="Month"` / `"Year"`), each a standard
  APG listbox (`role="option"` rows, `aria-selected`, `ArrowUp`/`ArrowDown`/
  `Home`/`End` navigation, ADR-0017-compliant — Picker's own contract, unchanged
  here).
- **Keyboard map:** see Interaction — `ArrowLeft`/`ArrowRight`/`ArrowUp`/
  `ArrowDown`/`Home`/`End`/`PageUp`/`PageDown`/`Enter`/`Space`, all on the
  grid; chevrons and the disclosure header take `Enter`/`Space` as ordinary
  buttons; each wheel listbox takes its own `ArrowUp`/`ArrowDown`/`Home`/`End`
  (Picker's contract).
- **Focus order:** collapsed — the month/year disclosure header → chevrons (in
  DOM/header order) → the grid's single roving stop. Expanded — the disclosure
  header → the month listbox → the year listbox (the chevrons and the grid are
  unmounted). If disabled, nothing in the control is reachable.
- **Focus ring:** `:focus-visible` on the focused day cell and each chevron
  `<button>`, via `--lq-focus-ring-color`; visible under `forced-colors` —
  verified in `date-picker.e2e.spec.ts` with `expectForcedColorsFocusRing` +
  `runAxeUnit`. The disclosure header's own `:focus-visible` ring is
  `DisclosureGroup`'s contract, not this component's — its a11y guarantees
  are that component's responsibility to own and verify, not duplicated here.
- **Color-only (ADR-0019):** the selected day is never conveyed by colour
  alone. The accent disc (`--lq-color-accent` fill, position) is paired with
  the programmatic `aria-selected="true"` attribute, so the selection state is
  independent of any rendered colour and survives `forced-colors` mode, where
  the disc fill itself may be suppressed.
- **Contrast:** Apple HIG label-colour pairings (primary/secondary label
  text, on-accent numerals); the e2e axe gate (`runAxeWithHigPolicy`)
  downgrades `color-contrast` to a warning per ADR-0005.

### Caller-owned date text

`formatters?: DatePickerFormatters` optionally overrides `monthYearLabel(year, month)`, `monthName(month, year)`, `weekdayAbbr(weekday)`, `weekdayLong(weekday)`, `dayLabel(date)`, `yearLabel(year)` and `fullDateLabel(date)`. Months are zero-based; weekdays are Sunday 0 through Saturday 6. The month wheel uses the visible year. Date arguments are defensive copies. Omitted slots keep Intl defaults; caller strings retain casing. Formatting never changes Gregorian arithmetic, bounds, ISO identity or selection. Existing action names remain in `labels`.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals, no absolute units (ADR-0003/0025); resolution is via
class/`data-*` selectors, never inline `style`.

- **`--lq-color-accent`** — the selected-day disc fill (system blue by
  default). The two nav chevrons are deliberately **not** accent — they
  render label-primary `currentColor` (the `Icon` default), reading "like the
  font" rather than as a saturated accent affordance; only the selection disc
  and the disclosure header's label/chevron (owned by `DisclosureGroup`'s own
  accent-then-overridden-to-primary contract, see Anatomy) carry colour
  meaning.
- **`--lq-color-on-action-primary`** — the selected day's numerals (the same
  "label on a filled accent surface" token Button's primary variant uses;
  white-on-blue by default, scheme-stable).
- **Typography:** the month-year disclosure label goes through
  `DisclosureGroup`'s `labelProps` (`variant="headline"`, `weight="bold"`,
  `color="primary"`, ADR-0028) rather than a `Text` this component renders
  directly (see Anatomy); weekday header cells use `Text`
  (`variant="caption"`, `color="secondary"`, uppercase transform); day
  numerals use `Text` (`variant="body"`, `color="primary"`, or
  `color="on-accent"`-equivalent via `--lq-color-on-action-primary` when
  selected); an out-of-`[min,max]`-range day resolves `color="tertiary"`
  (paired with `aria-disabled`/`data-disabled`, so the state is never
  colour-only). The month/year wheel option labels are `Picker`'s own
  typography contract, not overridden here. Localized month/weekday names and
  day/year numerals render through `Intl` into the same `Text` tokens — no new
  colour or unit literals are introduced by localization.
- **`--lq-date-picker-cell`** — the day cell's square side length (and the
  selected-day disc's diameter, and each nav chevron's circular hitbox).
  Named per ADR-0026 (`-cell`, never `-pad`) — this is a fixed geometry
  token, not a thumb/track padding relationship, so the `padding_symmetry`
  checker's `--lq-<comp>-pad` pattern-match does not fire for this component
  (no such token is declared; see Acceptance criteria).
- **`--lq-date-picker-gap`** — the day-grid's `gap` (`grid-template-columns:
  repeat(7, 1fr); gap: var(--lq-date-picker-gap)`), the vertical gap between
  the header/weekday-row/grid stack, AND the gap between the disclosed
  month/year wheels and the header row above them (`.lq-date-picker-
  monthyear`'s `margin-block-start`).
- **`--lq-date-picker-icon-size`** — a component-local token (implementation
  deviation: `--lq-icon-size-small` does not exist in the `@liquidify/tokens`
  manifest, so a local token derived from the `--lq-space-*` scale is used
  instead — the same pattern `SegmentedControl`'s own
  `--lq-segmented-control-icon-size` already establishes) sizing the two nav
  chevron glyphs. The disclosure header's own `chevron-right` glyph is
  `DisclosureGroup`'s own sizing, not this token.
- **`--lq-radius-large`** — the card's outer corner radius as originally
  specified; **implementation deviation:** this token does not exist in the
  manifest (only `radius-{4,6,8,10,14,22,pill}`), so `styles.css` uses
  `--lq-radius-14` instead — the established "largest non-pill radius"
  convention Card/GroupBox/Picker already use. **`--lq-radius-pill`** — the
  selected-day disc's radius and each nav chevron's circular hitbox radius.
- **`--lq-space-12`** — the gap between the two nav chevrons (`.lq-date-
  picker-nav`). The two wheel columns carry no gap of their own: they split the
  full width of `.lq-date-picker-monthyear` evenly under one shared selection
  band, which is `Wheel`'s own multi-column contract.
- **`--lq-focus-ring-color`** — the `:focus-visible` ring on the focused day
  cell and each nav chevron button.
- **`--lq-hit-target-touch`** (44pt) — the coarse-pointer minimum tap target
  clamp on each day cell (see Sizes).
- **`DisclosureGroup` / `Picker` sub-component tokens** — the month/year
  disclosure and its two wheel selectors consume their OWN component-local
  tokens (`--lq-disclosure-group-*`, `--lq-picker-*`) internally; DatePicker
  re-declares none of them and overrides exactly one — `--lq-picker-wheel-h` on
  `.lq-date-picker-monthyear`, set to the month view's own body height (`6 *
  --lq-date-picker-cell + 5 * --lq-date-picker-gap`) so the card keeps one
  footprint across the body swap — matching how it already treats the
  glass engine's `--lq-glass-*` layer (see below).
- **No `--lq-date-picker-pad`.** Unlike Toggle/Slider/Segmented, DatePicker
  has no thumb-in-track relationship — the day grid is a uniform 7-column
  layout, not a moving element resting inside a track — so ADR-0026's
  single-pad-token rule does not apply; `--lq-date-picker-cell`/`-gap` are
  fixed geometry, not a padding inset.
- **`-ic` increased contrast** (ADR-0019) is colour-only and automatic via
  the token cascade through the underlying `Text`/accent tokens' own `-ic`
  siblings; the component does nothing extra.
- **Glass surface:** the card's four-layer glass (`--lq-glass-*`) is owned by
  the engine via `useGlass({ material: "frosted" })`; DatePicker never
  references `--lq-glass-*` directly (mirrors Picker's popover panel).

Any token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both light
and dark schemes are required (the reference screenshot documents both).
iOS/iPadOS additionally clamp every day cell's hit target to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`; on
macOS the day cell's own `--lq-date-picker-cell` size governs since pointer
precision does not require the clamp. The frosted card material and accent
palette are identical across all three platforms — no other component-owned
platform delta.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT the `variant` prop (DatePicker has only
one, `"graphical"`). The matrix asserts every (platform, viewport) cell is
visited by the e2e screenshot suite: the default calendar (rest, September
2021, day 23 selected, light + dark) captured on Chromium across the five
viewport widths.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `DatePicker`: https://developer.apple.com/documentation/swiftui/datepicker
- `GraphicalDatePickerStyle` / `.datePickerStyle(.graphical)`: https://developer.apple.com/documentation/swiftui/graphicaldatepickerstyle
- Apple HIG Pickers: https://developer.apple.com/design/human-interface-guidelines/pickers
- W3C APG Date Picker Dialog (grid pattern): https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor) — including the pure date-math helpers
   (`startOfMonth`, `daysInMonth`, `firstWeekday`, `buildMonthMatrix`,
   `isSameDay`, `addDays`, `addMonths`), unit-tested independently of the
   component with edge cases: a leap-year February, a month/year boundary
   (December → January), and local-timezone-safe Y/M/D arithmetic (no UTC
   drift at DST transitions).
3. `pnpm --filter @liquidify/react e2e` is green once authored; visual
   baselines capture the default `.graphical` calendar (rest, light + dark)
   across the 5 viewport widths per the Platforms matrix, `maxDiffPixelRatio`
   ≤ 0.005. Grading is against the reference screenshot (`tmp/refs/date-picker/
   understand.md`), not a `refs/sim/date-picker/` render — see Out of scope.
4. The mutation probe inserted in the test-authoring phase was confirmed red
   before being removed; `Mutation-Probe:` trailer present on the test commit
   (`mutation_probe.py`).
5. `tdd_ordering` (pre-push): `date-picker.test.tsx` lands in an earlier or
   the same commit as `date-picker.tsx`.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py` (once locked),
   `controlled_props.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `css_namespaced.py`, `theme_aware_color.py`, `forced_colors_a11y.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, `viewport_matrix.py`, and
   `mutation_probe.py` all green:
   - `controlled_props` **fires** (this spec declares `controlled: yes`) and
     is satisfied — `DatePickerProps` declares `value`, `defaultValue`, and
     `onChange`.
   - `size_sized_controls_only` passes vacuously — no `size` prop is declared
     and `DatePickerProps extends ControlProps`, not `SizedControlProps`.
   - `padding_symmetry.py` (ADR-0026) does **not** misfire — no
     `--lq-date-picker-pad` token is declared anywhere in `styles.css` (see
     Tokens); the checker only inspects components that name such a token.
   - `material_presentational_only` passes — `DatePickerProps` declares no
     `material`/`perf` and renders no `<Material>` provider element; the
     internal `useGlass({ material: "frosted" })` call is the permitted
     engine-detail exception.
7. Behavioural tests (unit + e2e) verify:
   - The rendered month matrix has the correct day count and weekday offset
     for at least two different months (including one starting on Sunday and
     one requiring leading pad cells, e.g. September 2021 starting Wednesday).
   - Tapping/clicking a day, and pressing `Enter`/`Space` on a
     keyboard-focused day, both set `value` to that exact `Date` and fire
     `onChange` with it, in both controlled and uncontrolled modes.
   - Clicking either chevron, and pressing `PageUp`/`PageDown`, move
     `visibleMonth` by one month and do **not** change `value` or fire
     `onChange`.
   - Full keyboard grid navigation is exercised: `ArrowLeft`/`Right`/`Up`/
     `Down`, `Home`/`End`, `PageUp`/`PageDown`, including a month-boundary
     crossing via arrow keys.
   - `disabled` removes every day cell and both chevrons from the tab order
     (`tabindex="-1"`/`disabled`) and sets `aria-disabled` on the root.
   - `role="group"` (root), `role="grid"` (calendar), `role="row"` /
     `role="columnheader"` (weekday header), `role="gridcell"` (days and pad
     cells) are all present and correctly scoped.
   - Selection is asserted via `aria-selected`, not merely via a visual/
     snapshot check (ADR-0019 color-only guard).
   - The header's month/year disclosure switches the card's body: collapsed by
     default, with the `role="grid"` day grid and both nav chevrons in the
     document and no wheel; expanding it (via its `DisclosureGroup` button)
     reveals a `role="listbox"` month wheel and year wheel — each pre-selecting
     the current `visibleMonth` — and removes the grid **and** both chevrons
     from the document; collapsing it again restores them. Choosing a different
     row in either wheel navigates `visibleMonth` to that month/year without
     auto-collapsing, and does **not** change `value` or fire `onChange`; on
     collapse the grid's `role="grid"` `aria-label` and rendered days reflect
     the new `visibleMonth`. A `visibleMonth` change made while collapsed (nav
     chevrons or `PageUp`/`PageDown`) is likewise reflected by the wheels on the
     next expand. `disabled` disables the disclosure header button.
   - A same-month controlled `value` A→B re-resolves the roving-tabindex stop
     onto B (no stale `tabindex="0"` on A); exactly one day cell is tabbable
     after any `value` change or `visibleMonth` nav.
   - An Invalid `Date` in `value`/`defaultValue`/`min`/`max` is sanitized
     (deterministic-default fallback, no `NaN` grid, dev `console.error`).
   - "today" is resolved once at mount (a later clock tick does not move
     `data-today`); `renderToString` with a supplied `defaultValue` is
     deterministic and selects it (SSR contract).
   - `min`/`max` disable out-of-range days (`aria-disabled` + `data-disabled`,
     non-tabbable, non-selectable) and derive the year wheel's range.
   - `locale` renders non-English month/weekday names; `firstDayOfWeek`
     reorders the weekday headers and the leading-pad offset; the default
     (all localization props omitted) is byte-identical English/Sunday-first.
   - The §8 controlled matrix: later `defaultValue` ignored once controlled;
     an equal-`value` re-render emits nothing; re-selecting the selected day
     fires `onChange` at most once; a mode switch dev-warns; a StrictMode
     double-mount leaves exactly one tabbable stop.
   - `labelProps` threads into the header `DisclosureGroup` label; a typed
     `Ref<HTMLDivElement>` attaches to the `role="group"` root.

## Out of scope

- **`.compact` and `.wheel` `datePickerStyle`s** — only `.graphical` ships in
  v1; `variant` is a single-member axis (see Variants).
- **Time-of-day** (`displayedComponents: .hourAndMinute` and combined date +
  time pickers) — date-only in v1.
- **Alternate-calendar grid arithmetic** — the `calendar` prop drives `Intl`
  name/numeral **formatting** in v1; the day grid's month arithmetic stays
  Gregorian. Non-Gregorian month lengths/leap rules (a Hijri or Hebrew grid)
  are a scoped follow-up, not an undocumented middle state (charter §2).
- **Range / multi-date selection** — single `Date` only; no
  `Picker(sources:selection:)`-style multi-select analogue.
- **Simulator-reference capture** — this build explicitly skipped
  `/capture-reference` (no `refs/sim/date-picker/{light,dark}/` frames, no
  `sim-brief.md`) per direct human instruction. `/check-component`'s
  perceptual-parity grading is against the reference screenshot documented in
  `tmp/refs/date-picker/understand.md`, not an authentic demo-app render. If a
  `refs/sim/date-picker/` capture is produced later, this spec should be
  revisited against it and any drift reconciled.
- **`tint` axis** — no `.tint(_:)` exposed; the accent is always
  `--lq-color-accent`. `DatePickerProps extends ControlProps`, not
  `TintableControlProps`.
- **`size` axis** — non-sizable; no `.controlSize` reference exists for
  `.graphical` (ADR-0018/0023).
- **Motion / `useLiquidLens` glide** — no glass thumb/pill/band; selecting a
  day or moving `visibleMonth` re-renders the grid's content directly with no
  engine-driven glide (see Interaction). A future cross-fade/settle
  transition, if added, is a CSS-only concern outside this spec's motion
  contract.
- **`asChild` / Slot composition** — omitted; the control is fixed internal
  elements (header, weekday row, grid) with no single mergeable root
  semantics beyond that composition (ADR-0016 applies `asChild` "where
  meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011).

---

**Spec sign-off:** pending human review · 2026-07-11 · LQ-738
