# ColorPicker

A colour-selection control rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `ColorPicker(selection:supportsOpacity:)`.

## Purpose

A single control for choosing one colour — the canonical glass colour well. Its
resting form is a compact **well**: a circular swatch (a fixed full-hue conic
rainbow rim around a solid disc filled with the current colour), optionally
preceded by a label. Tapping the well presents a **frosted-glass picker sheet**
(spectrum + opacity + hex) from which the colour is chosen; the sheet is
composed over the shared `Popup` primitive (`src/shared/popup.tsx`, LQ-726), not
a bespoke portal (audit §8: overlay-ish surfaces compose the shared
`Popup`/`Overlay` primitives). It mirrors SwiftUI `ColorPicker`, whose single
real configuration knob is `supportsOpacity` — the demo screen's headline
feature and the reason v1 does **not** delegate to the native
`<input type="color">` (which strips the alpha channel; see Out of scope).

The rainbow rim is **fixed system chrome**: a component-owned conic gradient that
renders identically in light and dark (`refs/sim/color-picker/{light,dark}/overview.png`),
so it is neither a themable token nor `--lq-color-accent`, and it is **not**
tintable. The only theme-variant / value-variant part of the well is the centre
disc — it is the selected colour. The value is read by the disc fill and the hex
readout, and the control always carries a non-colour accessible name (ADR-0019).

This is a **value-bearing control** (the colour), not a boolean, so it uses the
`value` / `defaultValue` / `onChange` string triad (ADR-0015). The picker sheet's
open/close is a **separate** presentation triad (`open` / `defaultOpen` /
`onOpenChange`), mirroring Picker's menu split.

## Anatomy

The DOM root is a wrapper `<div>` (the label + well row) carrying `data-disabled`
when disabled and `data-labels-hidden` when `labelsHidden`. It exposes **no
public `size` prop and no `tint`** (see §Sizes, §Variants). Top to bottom /
leading to trailing:

- **Label slot (leading)** — the visible label text (from `label`), rendered
  through the shared `Text` primitive (`color="inherit"`, ADR-0028) so it resolves
  the platform primary-label colour (black on light, white on dark) rather than a
  hardcoded value. A string/number `label` routes through `Text`; an element
  `label` (e.g. a `Label(systemImage:)` glyph + text) passes through unwrapped.
  When `labelsHidden` the visible text is removed but the accessible name persists
  (see Accessibility). The label carries the well's `id` via `<label htmlFor>` /
  `aria-labelledby`, so it names the well but is not itself the pointer target.

- **Well (trigger, trailing)** — a `<button type="button">` (`.lq-color-picker-well`)
  used as `Popup.Trigger asChild`, wiring `aria-haspopup="dialog"`,
  `aria-expanded`, and `aria-controls`. It draws the **conic rainbow rim**
  (`var(--lq-color-picker-rim)`, fixed chrome) around a centre **disc** whose fill
  is the current colour, written to the `--lq-color-picker-value` custom property
  at runtime (the dynamic-value carve-out — see Tokens). The well is the **sole
  pointer hit target** (matching iOS, where the label row is inert); on coarse
  pointers it clamps up to `--lq-hit-target-touch` (44pt). The well carries **no
  glass** — the rim is a gradient, the disc is a fill.

- **Picker sheet** — `<Popup.Content role="dialog">`, the portalled **frosted**
  glass surface (material fixed internally to `"frosted"` per ADR-0016/0023;
  no `material`/`perf` prop). It contains a 2-D **spectrum field** (saturation ×
  brightness) with a draggable puck, a **hue** control, an **opacity** track
  (present iff `supportsOpacity`), and an editable **hex** field. Glass lives on
  this floating panel only (Popup's moving-element rule), engine-owned via Popup's
  `GlassPrimitive`; ColorPicker never references `--lq-glass-*` directly.

The public `ref` is `Ref<HTMLDivElement>` (`ColorPickerProps extends
ControlProps<HTMLDivElement>`, charter §4) and targets the **outer wrapper
`<div>`** — the documented semantic root (audit §8) — mirroring Picker. The well
and sheet are reachable through the documented internals; there are **no**
secondary refs. The shared `Popup` primitive owns all portal rendering,
anchoring, `Escape` / outside-pointerdown dismissal, and focus-restore —
ColorPicker never re-implements these (ADR-0016). Any inherited prop the consumer
passes and ColorPicker does not model is forwarded to this root, never silently
discarded (audit §8).

Storybook page (`Controls/ColorPicker`) — the locked **StorySections** (titles
drawn from `STORY_SECTION_VOCAB`), each rendered light + dark (the dark scheme is
the Storybook global toggle, never an in-story provider wrapper; ADR-0020,
`no_story_styling`):

| StorySection | Owner axis | Shows |
|--------------|------------|-------|
| Labelled row | Variants | the default labelled well (leading label + trailing well), closed. |
| States & Content | States | `closed` and `open` (sheet) side by side, `disabled`, and `supportsOpacity` true/false (opacity row present vs absent). |
| Content | Content | the custom-label well (leading glyph + text via `Label(systemImage:)`) and the `labelsHidden` well-only form. |
| Controlled | States | a live, controlled well — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed hex string. |

## Variants

ColorPicker has **no visual `data-variant`**: SwiftUI exposes one `ColorPicker`
type with no `ColorPickerStyle`, no `.controlSize`, and no `.tint` (grep-confirmed
absent from the demo's `VariantGrid`). Its surface is shaped by three orthogonal,
non-variant axes — the label form (leading text / custom `label` / `labelsHidden`),
the `supportsOpacity` knob, and the `disabled` state. None is a `data-variant`.

### SwiftUI → React prop map

| SwiftUI `ColorPicker` | React `<ColorPicker>` | Notes |
|-----------------------|-----------------------|-------|
| `ColorPicker(_ titleKey: LocalizedStringKey, selection:, supportsOpacity: Bool = true)` | `label?: ReactNode` + `value?` / `defaultValue?` + `onChange` + `supportsOpacity?` | `titleKey` → the visible leading label **and** accessible name; a string/number `label` routes through the `Text` primitive (`color="inherit"`, ADR-0028). |
| `ColorPicker(selection:, supportsOpacity:, label: () -> some View)` | `label?: ReactNode` (custom content) | The custom-label overload; an element `label` (e.g. `Label(systemImage:)` → leading glyph + text) passes through unwrapped (ADR-0028). |
| `selection: Binding<Color>` | `value?: string` (controlled) / `defaultValue?: string` (uncontrolled seed) / `onChange(next: string)` | The value triad (ADR-0015); controlled iff `value !== undefined` (audit §8). Colour serialised as a hex string — `#RRGGBB`, or `#RRGGBBAA` when `supportsOpacity` (open question 7). |
| `Binding<CGColor>` overload | (same `value` string) | Web has one colour representation — the `CGColor` overload collapses to the hex string (inference). |
| `supportsOpacity: Bool = true` | `supportsOpacity?: boolean` (default `true`) | Gates the alpha channel **and** the sheet's OPACITY row. Default `true` confirmed by render (the opacity-omitted "Stroke" well opens a sheet *with* the OPACITY row). |
| `.labelsHidden()` | `labelsHidden?: boolean` (default `false`) | Well-only, no visible label text; the accessible name **still** required (Accessibility). A label-presentation axis, independent of `disabled` (open question 3). |
| `.disabled(true)` | `disabled?: boolean` (default `false`) | Suppresses opening; `aria-disabled` + removed from tab order + library-standard dimmed treatment (open question 2 — a deliberate fidelity gap vs iOS's no-dimming). |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | `labelProps?: Pick<TextProps, …>` | Per-instance typography override forwarded to the internal `Text` label; token-backed axes only (ADR-0028). String labels only. |
| sheet presentation (no SwiftUI counterpart — UIKit owns it) | `open?: boolean` + `defaultOpen?: boolean` (default `false`) + `onOpenChange?(open: boolean)` | The picker sheet's **presentation** triad (ADR-0015), delegated to the shared `Popup`; controlled iff `open !== undefined`. Separate from the value triad. |
| `.controlSize(_:)` | — | No size axis (see Sizes). |
| `.tint(_:)` | — | No tint axis; the rainbow rim is fixed system chrome, theme-invariant (see Out of scope). |

The controlled-triad split: `selection: Binding<Color>` → `value` (controlled) +
`defaultValue` (uncontrolled seed) + `onChange(next)`, standard React precedence
(ADR-0015). This is a value control, so it uses the `value` / `defaultValue` pair,
not `checked`.

## States

Two orthogonal state axes: the sheet presentation (`closed` / `open`) and the
control state (`idle` / `focused` / `disabled`). `disabled` hard-suppresses the
presentation axis.

| State | Behaviour |
|-------|-----------|
| `closed` | Only the label row + well render; `Popup.Content` is `null`. Well `aria-expanded="false"`. `data-state="closed"`. |
| `open` | The frosted picker sheet is portalled beside / below the well; well `aria-expanded="true"`, `aria-controls` links the panel. `data-state="open"`. |
| `focused` | `:focus-visible` ring on the well; visible only on keyboard. |
| `disabled` | Whole-control: `data-disabled` + `aria-disabled="true"`; well dimmed at reduced opacity (library-standard, non-colour signal per ADR-0019); `pointer-events: none`; removed from tab order. **Hard-suppresses open**: `defaultOpen`/`open` cannot open the sheet and `onOpenChange` never fires. |

Full transition matrix (every edge):

| From | Event | To | Side effect |
|------|-------|----|-------------|
| `closed` | well click / `Enter` / `Space` | `open` | `onOpenChange(true)` |
| `closed` | `open` prop → `true` (controlled) | `open` | consumer-owned; no echo |
| `open` | well click (toggle) | `closed` | `onOpenChange(false)` |
| `open` | colour committed inside sheet | `open` | `onChange(next)`; sheet stays open (iOS dismisses only via "X") |
| `open` | sheet dismiss ("X" / outside tap / `Escape`) | `closed` | `onOpenChange(false)`, focus → well |
| `open` | focus leaves panel (Tab-out to outside node) | `closed` | `onOpenChange(false)`, focus → well |
| `open` | `open` prop → `false` (controlled) | `closed` | consumer-owned; no echo |
| `idle` | `Tab` in | `focused` | — |
| `focused` | `Tab` out | `idle` | — |
| `any` | `disabled` prop → `true` | `disabled` | if `open`, sheet closes; focus blurs off the well |
| `disabled` | `disabled` prop → `false` | `closed` (idle) | — |

State is derived from the resolved `value` (controlled iff `value !== undefined`,
else the `defaultValue` seed), the resolved `open` (controlled iff `open !==
undefined`, else `defaultOpen`), and the `disabled` prop, all through the shared
`useControllableState` machine. The value axis and the open axis are independent
machines. A same-value commit emits nothing (`Object.is`-equal request dropped).

## Sizes

**Not sizable.** `ColorPickerProps extends ControlProps<HTMLDivElement>`
(ADR-0023) — no `size` axis; geometry is fixed. The demo applies no
`.controlSize(...)` and `ColorPicker` is absent from the size sweep, so adding a
`size` axis with no authentic reference would be inference-only; the well stamps
no `data-size`. The scale `mini · small · regular · large · xlarge` is unused —
never propose `sm` / `md` / `lg`. On coarse pointers the **well** hit target
clamps up to `--lq-hit-target-touch` (44pt) via `(pointer: coarse) and
(hover: none)`, so the swatch never falls below the touch floor.

## Interaction

- **controlled: yes.** VALUE-bearing controlled triad (ADR-0015): `value?:
  string` (controlled current colour, a hex string), `defaultValue?: string`
  (uncontrolled seed, default `#000000` — open question 8), `onChange(next:
  string)`. Passing `value` switches to controlled; otherwise `defaultValue ??
  "#000000"` seeds internal state. `onChange` fires the next committed hex string
  on every commit inside the sheet. A same-value commit emits nothing.
- **Colour serialisation:** the hex string is `#RRGGBB` when `supportsOpacity` is
  `false`, and `#RRGGBBAA` (8-digit, trailing alpha) when `true`, so the alpha
  channel round-trips through the same string prop (open question 7). `value` /
  `defaultValue` are normalised to this form before use; a bad string dev-warns
  and falls back to the seed.
- **Sheet presentation triad (separate):** `open?: boolean` (controlled iff
  `open !== undefined`), `defaultOpen?: boolean` (default `false`),
  `onOpenChange?(open)`. Delegated to the shared `Popup`; fires on every
  open/close path (well click, "X", outside tap, `Escape`, focus-loss). This is
  **not** the value triad.
- **Pointer:** the **well** is the sole pointer trigger (open question 1 — matches
  iOS swatch-only hit area, not the whole label row). A click / tap opens the
  sheet (and, when already open, toggles it closed). Inside the sheet, dragging
  the spectrum puck / hue / opacity thumbs commits colour continuously; a tap
  outside the sheet dismisses it.
- **Keyboard:** `Tab` focuses the well; `Enter` / `Space` open the sheet;
  `Escape` closes it and returns focus to the well; focus leaving the panel
  (Tab-out to an outside node) closes it and restores focus to the well (the
  non-modal disclosure path via `Popup`). Inside the sheet, the hex field is a
  text input and the spectrum/hue/opacity thumbs follow the APG slider keyboard
  (`←`/`→`/`↑`/`↓`, `Home`/`End`) — engine/`Popup`-provided.
- **Disabled:** not focusable (`tabIndex={-1}`); `pointer-events: none`; dimmed.
  Every pointer and key handler hard-returns when `disabled` (charter §3), so a
  control disabled mid-interaction opens nothing and commits nothing; disabling a
  focused well **blurs** it so focus leaves alongside its removal from tab order,
  and an `open`/`defaultOpen` cannot open the sheet while disabled
  (`onOpenChange` never fires).
- **Touch:** 44pt minimum hit target on the well and on each sheet thumb.
- **Motion:** the sheet blooms open via `Popup`'s built-in scale + fade settle
  and retracts the same way on close; no ColorPicker-specific open/close motion
  is claimed (the sim captured settled before/after only — no measurable
  durations). Drag-follow motion of the spectrum puck / RGB / opacity thumbs was
  **not** captured (would mutate shared `@State`) and is deferred to a follow-up
  capture (open question 6); the thumbs reuse the engine's standard lens follow.
  `prefers-reduced-motion: reduce` collapses the bloom to an instant show/hide
  (Popup's engine idle mode — no component work).

## Accessibility

- **Roles (WAI-ARIA):** the well is a `<button>` carrying `aria-haspopup="dialog"`
  + `aria-expanded` + `aria-controls` (wired by `Popup.Trigger`); the picker sheet
  is `<Popup.Content role="dialog">`, a non-modal disclosure dismissed by "X" /
  outside tap / `Escape` / focus-loss (the sim shows no scrim). Native
  `<input type="color">` is **rejected** for the trigger because it cannot
  represent opacity (see Out of scope).
- **Accessible name:** required — the `label` text names the well via
  `aria-labelledby` (the `<label htmlFor>` association). With `labelsHidden` the
  visible text is gone but the name **persists** (a visually-hidden label /
  `aria-label`); a nameless well is never shipped. `labelsHidden` and `disabled`
  are independent props (open question 3 — resolved: two concerns, two props).
- **Accessible value:** the current colour is exposed on the well as its value.
  v1 reports the hex string (via `aria-label` / an associated readout); SwiftUI's
  *nearest-named-system-colour* value (`val=azure` / `red` / `green`) via an
  `aria-valuetext` colour→name lookup is deferred (open question 4 — Out of
  scope), unconfirmed against HIG this pass.
- **Keyboard map:** `Tab` to the well; `Enter` / `Space` open; `Escape` close +
  focus → well; focus-loss closes + restores focus. Disabled removes the well from
  tab order (`tabIndex={-1}`). Inside the sheet, thumbs follow the APG slider
  pattern and the hex field is a standard text input.
- **Focus order:** label (if `<label for>`, activating it focuses the well) →
  well → (open) → first focusable in the sheet → … → on close focus returns to
  the well. Single focus stop for the closed control.
- **Disabled:** the well is a `<button>`; disabled uses `aria-disabled` +
  `data-disabled` + `pointer-events: none` + `tabIndex={-1}`, and disabling a
  focused well blurs it.
- **Color-only (ADR-0019):** the well communicates colour by the disc fill;
  because colour alone is not a sufficient state channel, the **disabled** signal
  is the dimmed (opacity) treatment plus `aria-disabled`, not a colour shift — a
  deliberate divergence from iOS's no-dimming disabled (open question 2). The
  accessible name + hex readout carry the value non-visually. The `-ic`
  increased-contrast palette is automatic via the token cascade
  (`data-glass-contrast`); the component references only base tokens (ADR-0024 —
  no hand-named `-ic` colour).
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow` on `:focus-visible`:
  a 2px halo of `--lq-color-bg-primary` around the well, then a 2px ring of
  `--lq-color-accent` outside it.
- **Contrast:** Apple HIG system-colour pairings; per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure. HIG-specific colour-well a11y requirements could not be machine-fetched
  this pass (JS-rendered Color Wells page) — doc-fetcher to confirm.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, and no absolute unit (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`)
anywhere in component source (ADR-0003 / ADR-0025). Resolution is via `data-*`
attribute selectors in the shared component CSS, not inline `style` (only the
runtime dynamic-value / engine custom-prop carve-outs below are written inline).

- **Rainbow rim (fixed chrome):** `var(--lq-color-picker-rim)` — a **new
  semantic token** added to `@liquidify/tokens` holding the full-hue conic
  gradient; it is **theme-invariant** (identical light/dark) and **not tintable**.
  The component references only the `var(--lq-color-picker-rim)` name and never
  inlines hue stops. Rim thickness `--lq-color-picker-rim-w`.
- **Centre disc (the selected colour):** filled from the `--lq-color-picker-value`
  custom property, written **at runtime** from the resolved `value` /
  `defaultValue` — the sanctioned **dynamic-value carve-out** (analogous to the
  engine's `--lq-lens-x`): the arbitrary user colour is genuine runtime data, not
  a palette token, so it flows through a `--lq-*` custom prop and never appears as
  a hex literal in any CSS file or TSX `style` object. The CSS only reads
  `var(--lq-color-picker-value)`.
- **`--lq-color-picker-pad`:** the single component-local padding token feeding
  **both** block and inline axes (ADR-0026, `padding_symmetry`) — the label↔well
  row gap and the sheet content inset.
- **Well geometry:** `--lq-color-picker-well-size` (disc diameter),
  `--lq-color-picker-rim-w` (rim thickness), `--lq-radius-pill` (circular),
  composed from `--lq-space-*`; `--lq-hit-target-touch` (44pt) coarse-pointer
  clamp.
- **Label:** colour resolved by the `Text` primitive (`color="inherit"` →
  `--lq-color-label-primary`, ADR-0028); the component hardcodes no label colour.
- **Picker sheet (frosted):** the four-layer glass surface (`--lq-glass-*`) is
  owned by the engine and applied through `Popup`'s `GlassPrimitive`; ColorPicker
  never references `--lq-glass-*` directly. Panel radius `--lq-radius-large`; drop
  shadow `--lq-shadow-ambient-*`; anchoring + motion via `Popup`'s tokens
  (`--lq-popup-*`, `--lq-duration-*`, `--lq-easing-*`). The sheet's spectrum / hue
  / opacity tracks reuse the shared thumb + lens tokens (`--lq-thumb-*`,
  `--lq-lens-*`, engine-written).
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and handled by
  the token cascade — every colour token has an `-ic` sibling and the component
  does nothing; it never hand-names an `-ic` colour.

Any token gap (the rim gradient, the sheet-internal tracks) is closed by adding a
semantic token to `@liquidify/tokens` and amending this section — never by
inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the iOS 44pt
touch clamp on the well and the frosted picker sheet are the iOS defaults; both
light and dark schemes are required). The rainbow rim is theme-invariant across
all platforms; only the disc (the value) and the sheet chrome invert per scheme
via the engine's `light-dark()` tokens.

HIG sources: iOS/iPadOS —
`developer.apple.com/design/human-interface-guidelines/color-wells`; macOS shares
the same Color Wells HIG page (§05 precedence: macOS is the base render,
iOS/iPadOS override). Both this page and
`developer.apple.com/documentation/swiftui/colorpicker` are JS-rendered and
returned no machine-readable body this pass — the API map is reconstructed from
the demo source plus established SwiftUI signatures and flagged for doc-fetcher
confirmation (open question 9).

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `size` prop (ColorPicker has none). The
control renders at its single fixed geometry inside each viewport; the matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default labelled well (closed/rest,
light + dark) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and the open-sheet × `supportsOpacity` × label-form matrix
are a v0.1 follow-up (LQ-tbd), consistent with Picker / Popover.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   labelled well (closed/rest, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤ 0.005.
   Full (label-form × `supportsOpacity` × state × platform) matrix coverage is the
   v0.1 follow-up (LQ-tbd).
4. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`, `viewport_matrix.py`,
   `controlled_props.py`, `shared_props_base.py`, `material_presentational_only.py`,
   `size_sized_controls_only.py`, `restricted_colors.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `token_refs_exist`, `css_namespaced`,
   `padding_symmetry`, `tsdoc_presence.py`, and `mutation_probe.py` all green
   (`ColorPickerProps extends ControlProps<HTMLDivElement>`, declares no
   `material`/`perf`/`size`/`tint`, and forwards `ref` as `Ref<HTMLDivElement>` to
   the outer wrapper root).
7. **Verified.** The shared `Popup` primitive (`src/shared/popup.tsx`) is reused
   for the picker sheet — portal, anchoring, `Escape`/outside-pointerdown
   dismissal, and focus-restore all live there; no hand-rolled overlay, portal, or
   dismissal remains in ColorPicker (audit §8).
8. Controlled iff `value !== undefined` (value axis) and `open !== undefined`
   (presentation axis); no inherited prop is silently discarded (audit §8).

## Out of scope

- **Native `<input type="color">` trigger** — rejected: it strips the alpha
  channel to `#RRGGBB`, and opacity (`supportsOpacity`) is the demo screen's
  headline feature; v1 ships a custom well + `Popup`-composed sheet instead (open
  question 5, resolved to the custom surface).
- **`size` axis** — `ColorPickerProps extends ControlProps` (not
  `SizedControlProps`, ADR-0023); no `size` prop. The demo exercises no
  `.controlSize`.
- **`tint` axis** — no `tint` prop; the rainbow rim is fixed system chrome,
  theme-invariant, and never recoloured.
- **Exact iOS sheet-internal parity** — the three-tab segmented control
  (Grid / Spectrum / Sliders), the eyedropper glyph, the preset-swatch row + "+"
  add button, and the 12×9 grid tab are deferred; v1 ships a spectrum + hue +
  opacity + hex surface adequate to select any colour (with alpha when
  `supportsOpacity`). Full tab parity is a v0.1 follow-up.
- **Nearest-named-colour accessible value** — SwiftUI reports `val=azure`/`red`/
  `green`; the `aria-valuetext` colour→name lookup is deferred (open question 4);
  v1 reports the hex value.
- **Drag-follow motion frames** — the spectrum-puck / RGB / opacity-thumb
  drag-follow was not captured (would mutate shared `@State`); exact durations /
  easing are deferred to a follow-up swipe capture (open question 6); v1 uses the
  engine's standard lens follow.
- **`CGColor` / multi-binding overloads** — collapsed to the single hex-string
  `value`; the SwiftUI `Binding<CGColor>` and any multi-select forms are out of
  scope.
- **`asChild` / Slot composition** — omitted; the control is fixed internal
  elements (well + `Popup` sheet) with engine-driven motion (ADR-0016).
- **GPU shader passes** — CSS/SVG only (ADR-0011); the sheet bloom is `Popup`'s
  custom-property motion, no shader.

---

**Spec status:** DRAFT (unlocked) — awaiting human sign-off · LQ-audit-phase-5
