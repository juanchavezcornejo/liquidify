# Picker

A multi-style value-selection control rendering Apple's Liquid Glass material
via the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Picker(…)` with its five `pickerStyle`
variants.

## Purpose

A single-select control that chooses one value from a discrete set of options.
The picker's visual form varies entirely with its `variant` prop — each
`variant` value corresponds to a SwiftUI `pickerStyle` modifier, yielding five distinct
interaction surfaces from the same props surface. The canonical glass materials
appear on the **moving and floating elements only**: the floating popover panel
(`menu` style), the sliding selection pill (`inline` and `segmented` styles), and
the center selection band (`wheel` style). Container bodies and rows are not
glass.

The default style is `"menu"`: a compact current-value button that opens a
frosted-glass Liquid Glass popover listing the options (the SwiftUI `.menu`
analogue). The selection indicator across all inline styles is a clear glass pill
that glides to the chosen option using the same liquid-lens indicator motion as
Toggle, Slider, and Segmented.

This component is scoped to the **picker-unique** styles. The `segmented`
component (already built) handles the `.segmented` / `radiogroup` pattern
independently; the `segmented` style here is a presentational-only horizontal pill
group that shares its ARIA shape with Segmented but is owned by Picker for its
`variant` prop surface.

## Anatomy

The DOM root is a wrapper `<div>` with `data-variant`, `data-disabled`, and
`data-size` attributes set. The root carries no ARIA role of its own — the ARIA
root depends on the active `variant`:

- **`menu`** — root renders a `<Popover>` compound component (the shared
  `src/overlay/overlay.tsx` primitive — do NOT invent a per-component overlay).
  `<Popover.Trigger>` is a `<button>` with `aria-haspopup="listbox"`,
  `aria-expanded`, and `aria-controls` wired automatically by the primitive.
  `<Popover.Content>` carries `role="listbox"` and `material="frosted"` (the
  floating glass panel). Inside the panel, each option is a `<div
  role="option">` with `aria-selected`; the selected option shows a leading
  checkmark glyph (`aria-hidden`). The trigger text renders the current value in
  `--lq-color-accent` (system blue by default) with a trailing chevron icon
  (`aria-hidden`).

- **`inline`** — root is `<div role="listbox" aria-label="…">`. Options are
  `<div role="option" aria-selected>` stacked vertically. The selected option
  sits on an absolutely-positioned `GlassPrimitive material="clear" perf="high"
  shape="pill"` pill indicator that is the only glass element. The pill glides
  to the selected row when selection changes. Unselected options read in
  `--lq-color-label-secondary`; selected in `--lq-color-label-primary`.

- **`wheel`** — root is `<div role="listbox" aria-label="…">` wrapping a
  custom scroll-snap drum. The drum is a scrollable column of option rows that
  snaps by row height; the center row is the selected value and sits on a
  horizontal translucent glass band (`GlassPrimitive material="clear"
  perf="high"`) spanning the full width. Neighbor rows fade with distance via
  CSS opacity off scroll position. The accessible surface provides a fallback
  (roving-`aria-selected` listbox) for AT; the visual drum is `aria-hidden` on
  its individual fading rows, leaving only the selected item announced.

- **`navigationLink`** — root is a `<button>` disclosure row: leading
  `--lq-color-accent` label text (from the `children` caption) and trailing current
  value in `--lq-color-label-secondary`. On activation it opens the option list
  in a `<Popover.Content role="listbox">` sheet overlay, sharing the same
  `<Popover>` primitive. No glass on the row itself; the glass panel is the same
  frosted overlay as `menu`.

- **`segmented`** — root is `<div role="radiogroup" aria-label="…">`. Options
  are `<div role="radio" aria-checked>` items in a horizontal row. The selected
  option rides a `GlassPrimitive material="clear" perf="high" shape="pill"` pill
  using roving tabindex + the same liquid-lens indicator motion as Segmented.

The component forwards a `ref` to the outer root wrapper `<div>`. The shared
`<Popover>` primitive owns all portal rendering, Escape-dismiss, outside-click
dismiss, and focus-restore — Picker never re-implements these (ADR-0016).

## Variants

The `variant` prop (`variant?: PickerVariant`, default `"menu"`) is the entire
variant axis, mapping SwiftUI `pickerStyle` modifiers to React string literals:

| `variant` value  | SwiftUI analogue         | Rendered form                                                                |
|------------------|--------------------------|------------------------------------------------------------------------------|
| `"menu"`         | `.menu`                  | Compact current-value button in system blue + chevron; opens a frosted-glass popover listbox. |
| `"inline"`       | `.inline`                | Full vertical list of options; selected row on a sliding glass pill.         |
| `"wheel"`        | `.wheel`                 | Scrolling drum, center selection on a horizontal glass band; snaps to center.|
| `"navigationLink"` | `.navigationLink`      | Disclosure row (leading accent label, trailing current value); opens a popover listbox sheet. |
| `"segmented"`      | `.segmented`               | Horizontal segmented pill group; selected item on a glass pill; icon support via `PickerItem.icon`. |

There is no `tint` axis (not exercised in PickerDemo; default accent is
`--lq-color-accent` = system blue). There is no `size` axis in v1 (not
exercised; see Sizes). The shared `material` and `perf` props are **not** exposed
on `PickerProps` (a control fixes its own materials per ADR-0016/0023); `material`
is set internally to `"frosted"` on the popover panel and `"clear"` on the
selection indicators.

### SwiftUI → React prop map

| SwiftUI `Picker` | React `<Picker>` | Notes |
|------------------|------------------|-------|
| `Picker(_ title:, selection: Binding<V>, content:)` | `children?: ReactNode` (caption) / `aria-label` / `aria-labelledby` + `value?: string` + `onChange(next: string)` | `title` becomes the accessible name (via `aria-label`/`aria-labelledby`); the optional `children` caption is the `navigationLink` leading label; `selection: Binding<V>` splits into `value` (controlled) + `onChange`; single-select, string-keyed (ADR-0015). |
| `@State sel = 1` seed | `defaultValue?: string` (default `items[0].value`) | Uncontrolled seed; mirrors Segmented exactly. |
| `Text(opts[i]).tag(i)` | `items: PickerItem[]` where `PickerItem = { value: string; label: ReactNode; disabled?: boolean; icon?: ReactNode }` | `.tag` → `value`; `Text`/`Label` → `label`; `Label(systemImage:)` → `icon`. |
| `.pickerStyle(.menu)` / `.inline` / `.wheel` / `.navigationLink` / `.segmented` | `variant?: PickerVariant` (`"menu" \| "inline" \| "wheel" \| "navigationLink" \| "segmented"`) | The whole variant axis. Default `"menu"`. |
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
| `idle` | Default: trigger/row/pill at rest; selection indicator at the selected item. `data-state="idle"`. |
| `open` | (`menu` / `navigationLink` only) Popover panel is visible; trigger has `aria-expanded="true"`; `data-state="open"`. |
| `dragging` | (`segmented` / `inline` / `wheel` only) Indicator pill/band is in mid-glide or the drum is scrolling; `data-state="dragging"`. |
| `focused` | `:focus-visible` ring on the focused element; visible only on keyboard. |
| `disabled` | Whole-control: `data-disabled`; `aria-disabled="true"`; trigger/row dimmed at reduced opacity; `pointer-events: none`; removed from tab order. |
| `item-disabled` | Per-item: `PickerItem.disabled`; option greyed; `aria-disabled` on that option; ignored by pointer + keyboard navigation. |

Full transition matrix:

| From → To | Trigger |
|-----------|---------|
| `idle → open` | `menu`/`navigationLink`: trigger click / `Enter` / `Space` / `↓` |
| `open → idle` | `menu`/`navigationLink`: option selected / `Escape` / outside-click / `Tab` (focus leaves panel) |
| `idle → dragging` | `segmented`/`inline`: pointer-down on a non-selected option starts glide; `wheel`: scroll begins |
| `dragging → idle` | Pointer-up / scroll snap complete / `release()` from lens |
| `idle → focused` | `Tab` brings keyboard focus into the control |
| `focused → idle` | `Tab` moves focus out of the control |
| `any → disabled` | `disabled` prop becomes `true` |
| `disabled → idle` | `disabled` prop becomes `false` |
| `idle → item-disabled` | `PickerItem.disabled` is `true` (per-option attribute, not a runtime transition) |

## Sizes

**Not sizable.** `PickerProps extends ControlProps` (ADR-0023) — no `size`
axis; geometry is fixed. PickerDemo applies no `.controlSize(...)` and provides
no per-size reference frames; adding a `size` axis with no authentic reference
would be inference-only. On coarse pointers the hit target clamps up to
`--lq-hit-target-touch` (44pt).

## Interaction

- **Controlled triad (ADR-0015):** value-bearing string triad — `value?:
  string` (controlled selection), `defaultValue?: string` (uncontrolled seed,
  default `items[0].value`), `onChange(next: string)`. Passing `value` switches
  to controlled; otherwise `defaultValue ?? items[0].value` seeds internal state.
  `onChange` always fires the next selected item's `value` string. This is the
  same string-value triad as Segmented (not the boolean `checked` triad of
  Toggle).
- **`menu` pointer / keyboard:**
  - Trigger click or `Enter`/`Space`/`↓` opens the listbox popover.
  - `↑`/`↓` moves the active option; `Enter` selects + closes; `Escape` closes
    without change; outside-click dismisses.
  - Typeahead (optional): first-character matching moves focus to the matching
    option.
  - Focus is restored to the trigger on close regardless of dismissal method
    (handled by `<Popover>` primitive).
- **`inline` pointer / keyboard:**
  - Click/tap on any option selects it, gliding the glass pill to that row via
    `useLiquidLens` (`grab()` + `moveTo(offsetY, { follow: false })` +
    `release()`).
  - `↑`/`↓` move focus and selection (APG listbox: arrow keys move and select);
    `Home`/`End` jump to first/last; disabled options skipped; no wrap (clamp).
  - Roving tabindex: `tabIndex={0}` on the selected option, `tabIndex={-1}` on
    the rest.
- **`segmented` pointer / keyboard:**
  - Click/tap selects the tapped option; the glass pill glides to it (identical
    to Segmented's indicator motion: `grab()` + `moveTo(index * segWidth)` +
    `release()`).
  - `←`/`→`/`↑`/`↓` move focus AND selection (APG radiogroup: arrows both move
    and select); `Home`/`End` first/last; disabled options skipped; no wrap.
  - Roving tabindex: `tabIndex={0}` on the selected, `tabIndex={-1}` on rest.
- **`wheel` pointer / keyboard:**
  - Continuous scroll-snap drum; pointer/touch drag scrolls the drum; release
    snaps to the nearest row (CSS `scroll-snap-type: y mandatory`); the centered
    row triggers `onChange`. Momentum from native scroll behaviour.
  - Keyboard (accessible listbox fallback): `↑`/`↓` scroll by one row; `Home`/
    `End` to first/last; `Enter` confirms.
  - 44pt minimum touch target per row via `--lq-hit-target-touch`.
- **`navigationLink` pointer / keyboard:**
  - Row click/tap opens the listbox in a `<Popover.Content role="listbox">`
    sheet overlay, identical dismiss mechanics to `menu`.
  - Inside the sheet: `↑`/`↓`, `Enter`, `Escape` — same as `menu` listbox
    keyboard.
- **Disabled:** `pointer-events: none`; not focusable (`tabIndex={-1}`); dimmed.
- **Per-item `disabled`:** option ignored on pointer tap and keyboard navigation;
  `aria-disabled` set on that option element.
- **Touch:** 44pt minimum hit target per interactive element.
- **Motion:** `inline`, `segmented`, and `wheel` center band use `useLiquidLens`
  (shape `"pill"`) for the sliding indicator — same magnification family as
  Toggle/Slider/Segmented: rest pill grows into the glassy magnifier on `grab`,
  glides to the destination, contracts back on `release`. `prefers-reduced-motion:
  reduce` is honoured by the engine idle mode (snap, no glide/magnify); no
  component-level work. `menu`/`navigationLink` open/close use the `<Popover>`
  primitive's built-in scale/fade settle.

## Accessibility

- **ARIA roles per style (WAI-ARIA APG):**
  - `menu` — `<Popover.Trigger>` is a `<button>` with `aria-haspopup="listbox"`
    + `aria-expanded` + `aria-controls`; `<Popover.Content>` carries
    `role="listbox"`; each option `role="option"` + `aria-selected`. (APG
    *Select-Only Combobox / Listbox-button* pattern.)
  - `inline` — `role="listbox"` root; `role="option"` + `aria-selected` rows.
    (APG *Listbox* pattern.)
  - `segmented` — `role="radiogroup"` root; `role="radio"` + `aria-checked` items.
    (APG *Radio Group* pattern — identical shape to Segmented.)
  - `navigationLink` — `<button>` disclosure row that opens a
    `role="listbox"` panel via `<Popover>` (APG *Disclosure* + *Listbox*
    pattern). Row itself has no role beyond `button`.
  - `wheel` — `role="listbox"` accessible fallback with `role="option"` +
    `aria-selected`; the visual drum rows are `aria-hidden` except the selected
    one which is announced.
- **Accessible name:** `aria-label` or `aria-labelledby` required on the root;
  the control renders no group text of its own (mirrors Segmented). The optional
  `children` caption (`navigationLink` leading label) is `aria-hidden` and
  supplements — it does not supply — the accessible name.
- **Roving tabindex:** for `inline`, `segmented`, and `wheel` — `tabIndex={0}` on
  the selected item, `tabIndex={-1}` on the rest; `Tab` is one stop
  into/out of the group.
- **Keyboard map summary:**
  - `menu` / `navigationLink` trigger: `Enter`, `Space`, `↓` open; `Esc` close.
  - `inline` / `wheel` (listbox): `↑`/`↓` move + select; `Home`/`End`;
    `Enter` confirms.
  - `segmented` (radiogroup): `←`/`→`/`↑`/`↓` move + select; `Home`/`End`.
  - Disabled items are skipped; no wrap (clamp at ends) — mirrors Segmented.
- **`aria-disabled`:** whole-control and per-item disabled both use
  `aria-disabled` (not `disabled` attribute, since most roots are `<div>` not
  native `<input>`); `data-disabled` provides the CSS hook.
- **Color-only (ADR-0019):** selection is conveyed by indicator **position**
  + label **weight/contrast** + the checkmark glyph in the `menu` popover
  (`Two ✓` — cite: `light/menu--open.png`), never colour alone. The system-blue
  accent is supplementary. The `-ic` increased-contrast palette is automatic via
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

- **Accent / current-value text (`menu` trigger, `navigationLink` label):**
  `--lq-color-accent` (theme-stable system blue by default; replaces `--lq-color-
  system-blue-default-{light,dark}` with the shared accent token so the control
  is consistent with the rest of the system).
- **Popover panel (`menu`/`navigationLink`):** `GlassPrimitive material="frosted"`
  inside `<Popover.Content>`; the four-layer glass surface (`--lq-glass-*`) is
  owned by the engine via `useGlass`; Picker never references `--lq-glass-*`
  directly. Drop shadow `--lq-shadow-ambient-*`; radius `--lq-radius-large`.
- **Selection indicator (`inline`, `segmented`):** `GlassPrimitive material="clear"`
  pill; the coat opacity is `calc(1 - var(--lq-lens-progress))`, revealing the
  magnifier mid-glide exactly as Toggle/Slider/Segmented do. Coat fill =
  `color-mix(in srgb, light-dark(var(--lq-color-bg-primary), …light-grey…)
  <indicator-alpha>%, transparent)` via `--lq-picker-indicator-alpha`; scheme-
  adaptive (darker-than-bg in light, lighter-than-bg in dark — cite:
  `light/inline--selected-two.png` ↔ `dark/inline--selected-two.png`).
  Pill radius `--lq-radius-pill`; pill inset `--lq-picker-pad`.
- **Selection band (`wheel`):** `GlassPrimitive material="clear"` horizontal
  band spanning the full drum width; same coat mechanism. Radius
  `--lq-radius-regular`; height `--lq-picker-wheel-band-h`.
- **Option labels — selected:** `--lq-color-label-primary` weight 600 (the
  primary non-colour distinguishing cue). **Unselected:** `--lq-color-label-secondary`
  weight 400. Fading wheel neighbours: CSS opacity off scroll position (no token;
  pure CSS `@property` / `scroll-driven` or `--lq-lens-progress` analogue).
- **Chevron icon (menu trigger):** `--lq-color-label-secondary`; sized
  `--lq-icon-size-small`.
- **Checkmark (menu popover selected option):** `--lq-color-accent`; sized
  `--lq-icon-size-small`; `aria-hidden="true"`.
- **`--lq-picker-pad`:** the single component-local padding token feeding BOTH
  block and inline axes (ADR-0026 `padding_symmetry`). Applied to the inline
  selection pill inset and the trigger button padding.
- **Wheel geometry:** `--lq-picker-wheel-h` (drum visible height; anchored to
  the SwiftUI `.frame(height: 150)` = `~150pt`; resolved via `--lq-space-*`),
  `--lq-picker-wheel-band-h` (center glass band height = one row), composed from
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
- **iOS/iPadOS:** `menu` and `navigationLink` popovers use the shared
  `<Popover>` frosted glass panel (same as macOS); 44pt touch targets enforced
  on all options. HIG source: [iOS 26 Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers).
- **macOS:** `wheel` style is visually unusual on macOS (no native analogue);
  it is spec'd and shipped but is a secondary concern. The `menu` style is the
  primary macOS style. HIG source: [macOS 26 Pop-up Buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons).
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
   `mutation_probe.py` all green (`PickerProps extends ControlProps`, declares no
   `material`/`perf`/`size`; glass is on `<Popover.Content>` and on the
   `GlassPrimitive` indicators only; `<Popover.Content>` extends
   `PresentationalProps`).
7. The shared `<Popover>` primitive (`src/overlay/overlay.tsx`) is reused for
   `menu` and `navigationLink` styles — no per-component overlay is invented.

## Out of scope

- **`size` axis** — `PickerProps extends ControlProps` (not `SizedControlProps`,
  ADR-0023); no `size` prop. PickerDemo exercises no `.controlSize`.
- **`tint` axis** — no `tint` prop in v1; accent is always `--lq-color-accent`.
  PickerDemo exercises no `.tint`.
- **`.segmented` style** — the SwiftUI `.segmented` pickerStyle already exists as
  the standalone `segmented` React component; Picker does not re-implement it.
- **Multi-select** — `Picker(sources:selection:…)` binding form is out of scope;
  single-select string value only.
- **Tick marks / step indicators** — no drawn notches in the wheel drum in v1.
- **Advanced 26-era SwiftUI forms** — `neutralValue`, `enabledBounds`,
  `currentValueLabel`, `ticks`/`tick` builders deferred.
- **Real icon set for `segmented`** — `PickerItem.icon` accepts a `ReactNode`; in
  v1 consumers pass the LQ-710 `<Icon>` or any node. A full glyph registry is a
  follow-up.
- **`navigationLink` native routing** — the web equivalent is a `<Popover>`
  sheet, not a real navigation push; full router integration is deferred.
- **GPU shader passes** — CSS/SVG only (ADR-0011).
- **`asChild` / Slot composition** — omitted; the control is fixed internal
  elements with engine-driven motion (ADR-0016).

---

**Spec sign-off:** pending human review · LQ-716
