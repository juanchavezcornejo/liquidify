# Stepper

A discrete-step value control rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Stepper(value:in:step:)`.

## Purpose

A user-tappable control for incrementing or decrementing a numeric value by a
fixed step — the canonical glass stepper. The control renders as a single
**horizontal glass capsule** holding two equal-width segments: a `−` (decrement)
segment on the left and a `+` (increment) segment on the right, split by one
thin vertical hairline divider. Tapping a segment moves the value by `step`,
clamped to the configured `[min, max]` range. When a bound is reached the
corresponding segment's glyph dims to signal it is inert; disabling the whole
control dims both segments uniformly.

The SwiftUI analogue is `Stepper(value:in:step:label:)` (value-bound range form)
and `Stepper(_:onIncrement:onDecrement:)` (callback-only form). The authentic
render source is the iOS-26 simulator (`refs/sim/stepper/{light,dark}/`,
ADR-0027): a single frosted/regular glass capsule with no tint accent,
dark-glyph/light-capsule in the light scheme, white-glyph/dark-capsule in the
dark scheme.

Unlike Slider (which has a sliding thumb), Stepper has **no moving glass element**
inside the capsule — the glass material is on the **capsule itself**. Press
feedback is a per-segment tap highlight + spring settle (via `GlassPrimitive`),
not a sliding lens.

## Anatomy

In value mode the root is a focusable `<div role="spinbutton">` carrying the accessible value
attributes and keyboard handler — mirroring Slider's choice of a role-bearing
`<div>` over a native element, which would forfeit the glass capsule rendering.
`ref` is typed `Ref<HTMLDivElement>` (charter §4) and attaches to this
root — the semantic root, not the glass capsule, in both modes.
The root carries `aria-valuenow` (= current value), `aria-valuemin` (= `min`),
`aria-valuemax` (= `max`), optional `aria-valuetext`, `aria-disabled` when
disabled, and a required accessible name (`aria-label` or `aria-labelledby`).
Callback-only mode uses the same root div as a labelled `role="group"` with
`tabIndex={-1}`. No numeric value attributes are announced. Its available native
segment buttons receive Tab focus and Enter/Space activation; a segment whose
callback is absent is disabled and excluded from Tab order.

An optional **visible label** (`children`) renders first, as a
`<span class="lq-stepper-label lq-text">` produced by the `Text` primitive
(`variant="body"` / `color="primary"`); `.lq-stepper-label` keeps only the
non-typographic concerns (`white-space` / `user-select` / `pointer-events`) while
`Text` owns the type ramp and colour (ADR-0028). A label *element* passed as
`children` is rendered verbatim (no double-wrap).

Inside the root there is exactly one **capsule** element — a single `GlassPrimitive`
hosting both segments:

1. **Decrement segment** (`<button aria-label={decrementLabel}>`) — the
   left half of the capsule; pressing fires the decrement action. Carries
   `aria-disabled` and `data-at-min` when the value has reached `min`. The
   `−` glyph is `aria-hidden`.
2. **Divider** — one `<div aria-hidden>` thin vertical hairline rendered via
   `--lq-color-separator` splitting the two segments.
3. **Increment segment** (`<button aria-label={incrementLabel}>`) — the
   right half; pressing fires the increment action. Carries `aria-disabled` and
   `data-at-max` when the value has reached `max`. The `+` glyph is `aria-hidden`.

The capsule is a `GlassPrimitive material="regular"` (the Stepper reads as a
frosted/regular material pill, not the thin-coat `clear` Toggle uses). The
two segments are **not** separate `GlassPrimitive` elements — only one glass
layer wraps both. The root `<div role="spinbutton">` draws no glass of its own;
it is the geometry basis, value bearer, and keyboard target only.

Storybook page — locked **StorySections** (from `STORY_SECTION_VOCAB`), each
rendered light + dark:

| StorySection    | Maps to demo-app section | Shows |
|-----------------|--------------------------|-------|
| States & Content | `"States"` + value/label content of `"Variants"` | Enabled / Disabled / at-min (+ at-max inferred) / live-label content (`"Quantity: 3"` → `"Quantity: 4"`). |
| Styles          | `"Variants"` | value-bound (`Quantity: \(qty)`), bounded-range (`Bounded 0–10`), callback-only (`Custom actions`). |
| Controlled      | value/onChange round-trip | a live, controlled stepper — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed count. |

No in-story provider wrappers — dark scheme is the Storybook global toggle
(ADR-0020, `no_story_styling`).

## Variants

Stepper exposes **no** `variant` (presentation-style) axis. Per the API charter
(`docs/api-conventions.md` §6), `variant` is reserved exclusively for the Apple
style-vocabulary axis (SwiftUI's `.xxxStyle(_:)` modifier family); Stepper's
value/callback split is a **behavioural mode**, not a style, so it is not a
`variant` value. The two SwiftUI initialiser families instead map onto a
**discriminated props union**, `StepperProps = StepperValueProps |
StepperCallbackProps`, with the active mode **inferred from the props
supplied** — never a discriminant prop:

| Mode                          | Trigger                    | Behaviour |
|-------------------------------|-----------------------------|-----------|
| `StepperValueProps` (default) | no `onIncrement`/`onDecrement` | Value-bound form: the controlled-numeric triad (ADR-0015) drives the displayed value. Clamped to `[min, max]`; at a bound, the corresponding segment dims. The SwiftUI analogue of `Stepper(value:in:step:label:)`. |
| `StepperCallbackProps`        | `onIncrement` / `onDecrement` supplied | Callback-only form: no value binding; both segments are always active; pressing fires the callback only. The SwiftUI analogue of `Stepper(_:onIncrement:onDecrement:)`. The iOS a11y tree exposes `val=null` for this form. |

The two arms share the same single glass capsule rendering; only the value
wiring and segment-disable logic differ. Each arm types the OPPOSITE arm's
props `never` (the value-binding props on the callback arm, and
`onIncrement`/`onDecrement` on the value arm), so a props object combining
both modes — e.g. `value` alongside `onIncrement` — is a compile-time error,
not a runtime ambiguity. `tint` is not a supported axis for Stepper (the demo
renders no accent; see Tokens).

### SwiftUI → React prop map

| SwiftUI `Stepper` | React `<Stepper>` | Notes |
|-------------------|-------------------|-------|
| `value: Binding<V>` | `value` (controlled) / `defaultValue` (uncontrolled seed) | The controlled-numeric triad (ADR-0015), on the `StepperValueProps` arm. A `Binding` splits into controlled `value` + `onChange`, or uncontrolled `defaultValue`. Presence selects the value arm — the default when neither `onIncrement` nor `onDecrement` is supplied. |
| `in: ClosedRange<V>` | `min` / `max` | Inclusive range bounds, `StepperValueProps` only. Demo uses `0...10`, `0...5`. Omitting both defaults to unbounded (`-Infinity` / `Infinity`). |
| `step: V.Stride` | `step` | Increment/decrement magnitude, `StepperValueProps` only. SwiftUI default `1`; demo never sets it explicitly. React default `1` — a zero, `NaN`, non-finite, or **negative** `step` also coerces to `1` (a negative step no longer reverses direction). |
| `init(_ titleKey:)` / `label: () -> Label` | `children` (ReactNode / string) | Leading visible label content rendered next to the capsule **through the `Text` primitive** (default `variant="body"` / `color="primary"`) when `children` is a string/number; a label *element* the consumer passes is rendered as-is (no double-wrap, ADR-0028). The accessible name is sourced from `aria-label` / `aria-labelledby`, not `children`. Demo: `"Quantity: \(qty)"`, `Text("Bounded 0–10")`, `"Custom actions"`. |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography override forwarded to the internal `Text` (token-backed axes only — `variant`/`weight`/`color`/`tint`/`tracking`/…; ADR-0028). Spread last, so an explicit value wins over the `body`/`primary` default. Applies only to string/number `children`. |
| `onIncrement: (() -> Void)?` | `onIncrement?` | Callback mode (`StepperCallbackProps`), the discriminant. Fires on each `+` press. |
| `onDecrement: (() -> Void)?` | `onDecrement?` | Callback mode (`StepperCallbackProps`), the discriminant. Fires on each `−` press. |
| `onEditingChanged: (Bool) -> Void` | `onEditingChanged?(editing: boolean)` | Fires `true` on segment press-start, `false` on release. Optional; shared by both arms; mirrors Slider's adoption of this pattern. |
| `.disabled(true)` | `disabled` (from `ControlProps`) | Whole-control dim; both segments inert. Shared by both arms. |
| `format:` (FormatStyle variants) | (out of scope v1) | Deferred number-formatting forms. |
| `.tint(_:)` | (not present) | No tint axis for Stepper (demo renders no accent). |

### Localized action labels and responsive labels

incrementLabel and decrementLabel are required complete names, used verbatim. The root aria-label/aria-labelledby is independent; no suffix, comma or referenced-label chain is appended to the segment names.

The root fits its available inline size and permits its label and capsule to
wrap onto separate lines. Primitive labels wrap by default; rich label roots
are constrained without inserting a wrapper or replacing the caller's node.
Short labels remain beside the capsule. The capsule never shrinks its segments
to fit an expanded label, preserving desktop geometry and coarse-pointer hit
targets. Explicit consumer typography such as `labelProps.wrap` is preserved.

## States

Stepper state is derived from the `value` (controlled or internal), the
`disabled` prop, and the `min`/`max` bounds. The full state machine has these
states plus the segment-level dim as a derived overlay:

| State | Visual | `data-*` attributes |
|-------|--------|---------------------|
| `idle` | Both segments active; full-opacity glyphs; capsule reads material (light or dark). | `data-state="idle"` |
| `at-min` | Decrement (`−`) segment glyph dims to `--lq-color-label-tertiary`; increment (`+`) stays full strength; capsule geometry/material unchanged. | `data-state="idle" data-at-min` on root; `data-at-min` on decrement segment |
| `at-max` | Increment (`+`) segment glyph dims to `--lq-color-label-tertiary`; decrement (`−`) stays full strength; capsule geometry/material unchanged. | `data-state="idle" data-at-max` on root; `data-at-max` on increment segment |
| `at-both` | Both bounds hit simultaneously (`min === max`); both glyphs dim; functionally identical to `disabled` but structurally distinct. | `data-at-min data-at-max` on root |
| `focused` | `:focus-visible` ring on the root; visible on keyboard nav only. | native `:focus-visible` |
| `disabled` | Both segments dimmed uniformly by `opacity: var(--lq-opacity-muted)` on the capsule; both inert; `pointer-events: none`. | `data-disabled` on root; `aria-disabled="true"` |

**Full transition matrix:**

| From \ To | `idle` | `at-min` | `at-max` | `at-both` | `disabled` |
|-----------|--------|----------|----------|-----------|------------|
| `idle` | — | `value` decrements to `min` | `value` increments to `max` | `min === max` | `disabled` prop set |
| `at-min` | `value` increments above `min` | — | impossible (value can't be at both without `at-both`) | `value` increments to `max` | `disabled` prop set |
| `at-max` | `value` decrements below `max` | `value` decrements to `min` | — | `value` decrements to `min` | `disabled` prop set |
| `at-both` | `min`/`max` widen (consumer changes bounds) | `min` raised but gap remains | `max` lowered but gap remains | — | `disabled` prop set |
| `disabled` | `disabled` prop cleared, value not at a bound | `disabled` cleared, value at `min` | `disabled` cleared, value at `max` | `disabled` cleared, `min === max` | — |

State is derived purely from props + value — it is never stored separately. A
`value` prop change always re-derives the state. The per-segment dim overlays
(`at-min`, `at-max`) co-exist with `focused` (`:focus-visible` ring is visible
regardless of bound state). `disabled` overrides all bound states visually
(uniform dim wins).

## Sizes

**Not sizable.** `StepperProps extends ControlProps` (ADR-0023) — no `size` axis;
geometry is fixed at a single `regular` form matching the iOS simulator render.
The demo-app screen has no `SizeSweep` for Stepper; Apple ships one iOS stepper
geometry. The `size_sized_controls_only` checker is satisfied because the base is
`ControlProps`, which carries no `size`.

On coarse pointers the tap hit targets for each segment clamp up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`, so the
thin capsule never falls below the touch floor.

## Interaction

Arithmetic overflow never emits a non-finite value. Increment/PageUp saturates
to a finite maximum when supplied; decrement/PageDown saturates to a finite
minimum. Without that directional bound, overflow leaves the current value
unchanged and emits no change. Ordinary finite clamping remains unchanged.


Disabling during an active pointer press cancels that press. Re-enabling before
the same pointer is released does not revive its eventual native click. A new
pointer press or keyboard activation works normally. Every pointer editing
start is balanced on release, cancellation, disable, or unmount; keyboard
changes do not emit pointer editing callbacks.


- **controlled: yes.** VALUE-bearing controlled triad (ADR-0015):
  numeric `value` (controlled), `defaultValue` (uncontrolled seed, default = `min`
  when bounded, or `0` when unbounded), `onChange(next: number)`. Passing `value`
  switches to controlled; otherwise `defaultValue` seeds internal state. `onChange`
  always fires with the next clamped/snapped value in BOTH controlled and
  uncontrolled modes. The controlled/uncontrolled state itself is driven by the
  shared `useControllableState` machine (audit §6.1): mode is
  `value !== undefined`, resolved every render; a same-value/at-bound request
  emits nothing via its `shouldNotify` no-op policy; and a post-mount
  controlled↔uncontrolled switch is unsupported and warns in dev (§8 controlled
  contract).
- **Value model:** `min` (default `undefined` / `-Infinity` for unbounded),
  `max` (default `undefined` / `Infinity` for unbounded), `step` (default `1`).
  Every produced value is clamped: `Math.min(max, Math.max(min, value))`. When `min`
  and `max` are both `undefined`, no clamping is applied. The `value` and
  `defaultValue` props are themselves clamped into `[min, max]` on mount.
  `step` must be POSITIVE: a zero, `NaN`, non-finite, OR NEGATIVE `step`
  coerces to the default `1` (a negative `step` no longer reverses which
  direction a press moves the value — every resolved value stays finite).
- **Decrement press** → value decreases by `step`; if the result equals `min` the
  decrement segment becomes inert (`data-at-min`). If value is already `min` (or
  `disabled`), the tap is a no-op.
- **Increment press** → value increases by `step`; if the result equals `max` the
  increment segment becomes inert (`data-at-max`). If value is already `max` (or
  `disabled`), the tap is a no-op.
- **Callback-only mode** (`StepperCallbackProps`, inferred from `onIncrement`/
  `onDecrement`): `onIncrement` fires on `+` press, `onDecrement` fires on `−`
  press; no internal value or bound-clamping applies. Each supplied action is a
  native Tab stop activated once by Enter or Space. An absent callback disables
  its segment without changing capsule geometry, tokens, or appearance.
- **Press feedback** (HIG design intent, ADR-0005): a brief per-segment press
  highlight + spring settle driven by `GlassPrimitive` on the capsule. The pressed
  segment's glass layer activates the engine's press-state idle mode.
  `prefers-reduced-motion: reduce` is honoured by engine idle mode (snap, no grow);
  no component-specific motion work.
- **Autorepeat (press-and-hold):** not shipped in v1 (deferred; see Out of scope).
  Single-step-per-press only.
- **Value-mode keyboard** (WAI-ARIA APG spinbutton pattern, ADR-0017): on the `role="spinbutton"`
  root, `↑` increments by `step`; `↓` decrements by `step`; `Home` sets to the
  COERCED-FINITE lower bound (if bounded — a no-op when `min` is undefined,
  `NaN`, or non-finite); `End` sets to the coerced-finite upper bound (if
  bounded, same no-op rule); `PageUp` increments by `step × 10`
  (the macOS Shift-click quick-change analogue); `PageDown` decrements by `step × 10`.
  Each key press `preventDefault`s, clamps the result, fires `onChange`, and updates
  `aria-valuenow`. Home/End resolving against the coerced-finite bound (rather
  than the raw `min`/`max` prop) preserves the invariant that every resolved
  value is finite — an unbounded axis's Home/End never jumps to `±Infinity`.
- **Touch:** 44pt minimum hit target per segment (coarse-pointer media query).
- **Disabled:** neither segment nor root is focusable (`tabIndex={-1}` on root,
  `disabled` on segment buttons); `pointer-events: none` on root; `aria-disabled`
  on root + both segments.
- **`onEditingChanged`** (optional): fires `true` on segment `pointerdown`, `false`
  on `pointerup`/`pointercancel`, mirroring the Slider / SwiftUI shape.

## Accessibility


### Consumer-owned text contract
incrementLabel and decrementLabel are required complete names, used verbatim. The root aria-label/aria-labelledby is independent; no suffix, comma or referenced-label chain is appended to the segment names.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **Value-mode WAI-ARIA spinbutton pattern** (ADR-0017): the interactive root is a focusable
  `<div role="spinbutton" tabIndex={0}>`. Choosing `role="spinbutton"` over two
  literal `<button>` elements provides keyboard arrow-key value editing consistent
  with Slider's `role="slider"` precedent (Option A from the a11y brief). The root
  carries `aria-valuenow` (= value), `aria-valuemin` (= `min`), `aria-valuemax`
  (= `max`), and optional `aria-valuetext` for clearer announcements when a bare
  number is ambiguous.
- **Segment buttons** (`<button aria-label={decrementLabel}>` /
  `<button aria-label={incrementLabel}>`) mirror the iOS a11y tree
  (`"<label>, Decrement"` / `"<label>, Increment"` paired button nodes). They are
  pointer-operable and screen-reader-pressable; keyboard value editing goes through
  the root `spinbutton` arrow-key handler.
- **Accessible name** is required on the root — supply `aria-label` or
  `aria-labelledby`. The control renders its own visible text if `children` is
  provided; the accessible name still comes from `aria-label` /
  `aria-labelledby`, which is mandatory.
- **Segment accessible name derivation:** when `aria-label` is supplied, each
  segment carries the iOS a11y literal `aria-label={decrementLabel}` /
  `aria-label={incrementLabel}` (unchanged). When ONLY `aria-labelledby`
  is supplied (no `aria-label`), each segment instead chains
  `aria-labelledby` to the root's labelled element ID PLUS a local
  visually-hidden `"Decrement"` / `"Increment"` suffix node's ID — computing an
  accessible name equivalent to `"<label> Decrement"` / `"<label> Increment"`.
  This never produces the malformed leading-comma string (`", Decrement"`) an
  empty-label fallback would; `aria-labelledby` always wins over `aria-label`
  per the HTML accessible-name algorithm, so the chain is applied only when
  `aria-label` is absent.
- **Keyboard map** (APG spinbutton, normative):

  | Key | Action |
  |-----|--------|
  | `↑` Up Arrow | Increment by `step` |
  | `↓` Down Arrow | Decrement by `step` |
  | `Home` | Set to `min` (if defined) |
  | `End` | Set to `max` (if defined) |
  | `PageUp` | Increment by `step × 10` |
  | `PageDown` | Decrement by `step × 10` |
  | `Tab` | Move focus to / from the control |

- **Callback-only mode:** the labelled root uses `role="group"` rather than a
  value-less spinbutton, and has no numeric ARIA attributes. Each supplied
  callback has one native button Tab stop. Enter/Space invokes that callback
  once. A missing callback makes only its own segment disabled and untabbable;
  whole-control `disabled` removes both actions. The root div ref is unchanged.
  The same existing capsule focus ring appears while either segment has
  keyboard-visible focus, including forced-colors mode.
- **Disabled:** `aria-disabled="true"` on the root; `tabIndex={-1}` on the root;
  `disabled` attribute on each segment button; `data-disabled` styling hook;
  `pointer-events: none`. Both segments are inert.
- **Per-segment limit:** `aria-disabled="true"` + `data-at-min`/`data-at-max` on
  the appropriate segment button when that bound is reached; `pointer-events: none`
  on that segment.
- **Color-only (ADR-0019):** the at-limit state is conveyed by the segment becoming
  inert (pointer/keyboard non-response) AND glyph dimming — not colour alone. The
  value is conveyed by `aria-valuenow` and the consumer's `children` text; the capsule
  material change is supplementary.
- **Focus ring** (WCAG 2.2 SC 2.4.13): the Toggle/Slider two-stop `box-shadow`
  stack on `:focus-visible` — a 2px halo of `--lq-color-bg-primary` immediately
  around the root, then a 2px ring of `--lq-color-accent` outside it.
- **Contrast** follows Apple HIG system pairings; the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a failure
  (ADR-0005).
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is automatic via the token
  cascade (`data-glass-contrast`); the component references only base tokens and
  never hand-names an `-ic` colour.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
`px`, `em`, `pt`, `cm`, `mm`, `pc`, or `in` anywhere in component source
(ADR-0003 / ADR-0025). Resolution is via `data-*` attribute selectors in the
component CSS, not inline `style` (only engine-owned custom-property write-back
via `GlassPrimitive` is allowed inline).

- **Capsule glass material:** `GlassPrimitive material="regular"` — the capsule
  reads as a frosted/regular pill (not Toggle's `clear` lens). The engine's
  `--lq-glass-*` surface tokens are owned by `useGlass()`; the component never
  references them directly.
- **Glyph foreground:** `--lq-color-label-primary` (resolves dark-on-light in the
  light scheme, white-on-dark in the dark scheme, via `light-dark()`).
- **At-limit glyph dim:** `--lq-color-label-tertiary` for the inert segment glyph
  (the reduced-opacity/secondary-label colour); replaces `--lq-color-label-primary`
  on the bound-hit segment.
- **Whole-control disabled opacity:** `opacity: var(--lq-opacity-muted)` applied
  to `.lq-stepper-capsule` under `.lq-stepper[data-disabled]` — a uniform
  whole-capsule fade over the glyphs, divider, AND glass fill together (not a
  component-local `--lq-stepper-disabled-opacity` custom property; there is no
  such token). Distinct from the per-segment at-limit dim, which uses
  `--lq-opacity-faint` + `--lq-color-label-secondary` on the individual segment.
- **Centre divider:** `--lq-color-separator` (the tertiary-stroke hairline
  colour).
- **Capsule radius:** `--lq-radius-pill` (fully rounded ends).
- **Capsule geometry:** component-local custom props composed from `--lq-space-*`:
  - `--lq-stepper-capsule-h` — capsule height (fixed geometry).
  - `--lq-stepper-segment-w` — width of each half-segment.
  - `--lq-stepper-pad` — the single padding token feeding BOTH axes (ADR-0026,
    `padding_symmetry` check). Feeds both the inline (horizontal) and block
    (vertical) padding of the capsule.
  - `--lq-stepper-divider-w` — hairline divider width (a token reference, not a
    raw `1px`).
- **Hit target:** `--lq-hit-target-touch` (44pt) — the min tap target on coarse
  pointers.
- **Focus ring:** composed from `--lq-color-bg-primary` (inner halo) and
  `--lq-color-accent` (outer ring).
- **Motion:** the engine-owned `--lq-glass-*` press-state custom props are
  consumed by `GlassPrimitive`; the component does not reference them directly.

The Stepper capsule has **no tint/accent colour axis** (the demo renders an
untinted frosted pill in both schemes). Any token gap is closed by adding a
semantic token to `@liquidify/tokens` — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base; iOS/iPadOS override where the HIG
or sim render differs.

- **iOS 26 / iPadOS 26** (primary sim reference, `refs/sim/stepper/{light,dark}/`,
  ADR-0027): single horizontal glass capsule, `regular` material, 44pt coarse-pointer
  hit target, both schemes. The `−`/`+` glyph size and capsule height follow
  `--lq-space-*` tokens.
  Source: [Human Interface Guidelines — Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers)
  (iOS section).
- **macOS 26**: macOS native Stepper renders two separate arrow buttons, not a
  glass capsule. For the web component on macOS, the single-capsule iOS form is used
  (it is the Liquid Glass design language). The macOS Shift-click ×10 quick-change
  (HIG: "consider supporting Shift-click to change the value quickly … by 10 times
  the default") is mapped to `PageUp`/`PageDown` keyboard shortcuts and the optional
  `step × 10` magnitude — deferred as a platform enhancement.
  Source: [Human Interface Guidelines — Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers)
  (macOS section).
- **iPadOS 26**: same glass capsule as iOS, larger viewport. No platform-specific
  override beyond the shared touch/pointer coarse-pointer hit-target rule.

The viewport/platform matrix (Tailwind breakpoint labels):

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default-value Stepper (idle at a
mid-value, light + dark) across the five viewports on Chromium per scheme;
device-emulated `ios`/`ipados` projects and variant × state parametrisation are
a v0.1 follow-up (LQ-tbd), consistent with Slider.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥ 85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   Stepper (idle, mid-value, light + dark) captured on Chromium across the 5
   viewport widths as full-viewport screenshots, `maxDiffPixelRatio` ≤ 0.005.
   Full (platform × variant × state) matrix coverage is the v0.1 follow-up
   (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`, `viewport_matrix.py`,
   `controlled_props.py`, `shared_props_base.py`, `material_presentational_only.py`,
   `size_sized_controls_only.py`, `restricted_colors.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green (Stepper extends `ControlProps`, declares no
   `material`/`perf`/`size`, types no `tint`).
7. Both the decrement and increment segment buttons pass axe with
   `"<label>, Decrement"` / `"<label>, Increment"` accessible names (matching the
   iOS a11y tree literal form).
8. The per-segment at-limit state (glyph dim + `aria-disabled` on the segment) and
   the whole-control `disabled` state (uniform dim + `pointer-events: none`) are
   visually and programmatically distinct from each other.

## Out of scope

- **`size` axis** — not sizable; `StepperProps extends ControlProps` (ADR-0023).
  Apple ships one iOS stepper geometry; the demo has no `SizeSweep`.
- **Tint / accent** — no `tint?: LiquidColor` prop; the demo renders an untinted
  capsule. Adding a tint axis is a follow-up (would require a `TintSweep` evidence
  basis, ADR-0024).
- **Autorepeat (press-and-hold)** — SwiftUI Stepper autorepeats while held; v1
  ships single-step-per-press only. Autorepeat is deferred as a HIG-guided
  follow-up.
- **macOS Shift-click ×10 quick-change** — the HIG recommends it; it is mapped to
  `PageUp`/`PageDown` keyboard semantics in v1 but no pointer-Shift modifier
  detection is implemented (macOS platform enhancement, deferred).
- **Number formatting (`format:`)** — the SwiftUI `FormatStyle` variants
  (`Stepper(_:value:in:step:format:)`) are deferred. v1 exposes the raw numeric
  value only; consumer formats the label string.
- **Vertical orientation** — capsule is horizontal-only for v1, matching the
  demo render.
- **`asChild` / Slot composition** — omitted: the capsule is fixed internal
  elements with engine-driven press feedback, so merging onto an arbitrary child
  element is not meaningful (ADR-0016 "where meaningful").
- **Glass container box on the row** — the glass material is on the capsule only,
  not on the surrounding row/card. No `useGlass` surface wrapping the row.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the glass capsule is the
  engine's material surface, no shader.
- **`neutralValue` / `enabledBounds` / advanced 26-era SwiftUI Stepper forms** —
  deferred.
