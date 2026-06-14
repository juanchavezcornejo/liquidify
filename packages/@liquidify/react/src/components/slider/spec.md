# Slider

A horizontal value selector rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Slider(value:in:step:)`.

## Purpose

A user-draggable control for choosing a single number within a bounded
range — the canonical glass slider. The minimum track (left of the thumb)
reads as an accent-filled bar (iOS system blue by default); the maximum
track (right of the thumb) reads as a neutral grey groove; the thumb is a
white glass knob. The signature behaviour is the liquid-lens thumb: on
press the opaque knob grows into a translucent glass magnifier (~1.5×) that
follows the pointer 1:1 while the accent fill tracks it in lockstep, then
contracts back opaque on release — the value is read by thumb position and
fill width, never by colour alone.

Slider reuses the `data-tint` CSS axis Toggle established: the `tint` prop
recolours the fill accent across the system palette. Unlike Toggle (which
diverges its default to green), Slider keeps the `LiquidComponentProps`
default `tint="accent"` (= system blue), matching the HIG slider fill.

## Anatomy

DOM root is a focusable `<div role="slider" tabindex>` — *not* a native
`<input type="range">`, which would forfeit the glass magnifier thumb and
the lens-coupled fill. The root *is* the track and the `useGlass` surface
(`material="clear"`, so the fill is never frosted over). It carries
`aria-valuenow` / `aria-valuemin` / `aria-valuemax`,
`aria-orientation="horizontal"`, an optional `aria-valuetext`, and a
required accessible name (`aria-label` / `aria-labelledby`).

Inside the track, three children:

1. **Neutral rail** — the full-width maximum-track groove.
2. **Accent fill** — the minimum track; its `width: var(--lq-lens-x)`
   is driven directly by the smoothed lens position, never by raw pointer
   samples.
3. **Thumb** — one `GlassPrimitive material="clear" perf="high"` wrapping
   one `aria-hidden` opaque white "coat" knob whose opacity is
   `calc(1 - var(--lq-lens-progress))`, so the knob reads solid at rest and
   reveals the glass magnifier mid-press (identical to Toggle's coat).

The lens is bound to the **track, not the thumb** (the key divergence from
Toggle): because `--lq-lens-*` custom properties inherit, the thumb
transform and the fill width both read the same smoothed `--lq-lens-x` and
can never desync. No nested interactive elements; no native range input.

Storybook page (the existing `Controls/Slider` page is the visual base) —
these are the locked **StorySections**, each rendered light + dark:

| StorySection      | Shows                                                       |
|-------------------|------------------------------------------------------------|
| States            | rest, dragging (magnifier lens), and disabled, side by side.|
| Sizes             | `small` and `regular`, to verify rail/thumb geometry.       |
| Tint palette      | the accent fill across the system-colour `tint` set.        |
| Value extremes    | minimum (fill ≈ 0) and maximum (fill full-width).           |
| Interaction demo  | a live slider showing press → drag → release magnifier spring.|

## Variants

Slider has two variants on a single axis — the presence of a snap grid:

| Variant      | Trigger     | Behaviour                                      |
|--------------|-------------|------------------------------------------------|
| `continuous` | `step = 0`  | Plain slider; value moves freely (default).    |
| `stepped`    | `step > 0`  | Value snaps to the nearest `step` increment.   |

There is no rendered visual difference between the two in v1 (no drawn tick
marks — see Out of scope); `stepped` differs only in the snapping of the
committed value and the keyboard increment. The shared `material` axis
(`frosted · regular · clear`) is inherited from `LiquidComponentProps`, but
the thumb is fixed to `material="clear"` so its glass magnifier reads
through the coat. The accent colour is the orthogonal `tint` axis (see
Tokens), not a variant.

## States

| State        | Behaviour                                                      |
|--------------|---------------------------------------------------------------|
| `idle`       | Opaque pill thumb at value; accent minimum-track, grey groove. `data-state="idle"`. |
| `dragging`   | Thumb grows to the translucent glass magnifier (`grab`); coat fades; fill tracks the lens. `data-state="dragging"`. |
| `focused`    | `:focus-visible` ring; visible only on keyboard.              |
| `disabled`   | Fill dimmed + thumb greyed; `pointer-events: none`; `data-disabled`; removed from tab order. |

State is derived from the resolved `value` (controlled or internal), the
`disabled` prop (`data-disabled` + `aria-disabled`), and runtime
(`:focus-visible`, the in-flight lens drives `data-state`). The value is
conveyed by thumb **position** + fill **width**, not colour (ADR-0019).

## Sizes

`export type SliderSize = Extract<Size, "small" | "regular">`, default
`regular`. Geometry resolves via `data-size` attribute selectors in CSS off
the shared `--lq-space-*` / `--lq-radius-*` scale — never inline px.

| Size      | Track (rail)     | Thumb (rest)     | Notes                       |
|-----------|------------------|------------------|-----------------------------|
| `small`   | thinner rail     | compact pill     | Toolbars / dense list rows. |
| `regular` | iOS standard (~4pt rail) | iOS standard pill | Default; the standard slider.|

`mini` / `large` / `xlarge` are intentionally excluded — Apple ships a
single slider size (ADR-0018). On coarse pointers the rendered hit target
clamps up to `--lq-hit-target-touch` (44pt) via `(pointer: coarse) and
(hover: none)`, so a thin rail never falls below the touch floor.

## Interaction

- **controlled: yes.** VALUE-bearing controlled triad (ADR-0015):
  numeric `value` (controlled), `defaultValue` (uncontrolled seed, default
  `min`), `onChange(next: number)`. Passing `value` switches to controlled;
  otherwise `defaultValue ?? min` seeds internal state. `onChange` always
  fires with the next clamped/snapped number.
- **Value model:** `min` (default `0`), `max` (default `1`), `step`
  (default `0` = continuous). Internal reasoning is a 0..1 track fraction:
  `fraction = (value - min) / (max - min)`; `value = min + fraction *
  (max - min)`; when `step > 0`, snap to `min + round((raw - min) / step) *
  step`, clamped to `[min, max]`. `value` and `defaultValue` clamp into
  range. The track width is measured at runtime (`getBoundingClientRect`),
  so `--lq-lens-x` (px) and the fill width share one basis and follow
  `data-size` without re-encoding px in JS.
- **Pointer drag** → `onPointerDown` captures the pointer + `lens.grab()` +
  maps `clientX` to the value; guarded `onPointerMove` (`e.buttons > 0`)
  calls `lens.moveTo(px, { follow: true })` so the magnifier tracks the
  finger; `onPointerUp` / `onPointerCancel` call `lens.release()`. The fill
  width tracks `--lq-lens-x` 1:1 (instant, no spring).
- **Keyboard** (ARIA-APG slider, ADR-0017): `→`/`↑` increment, `←`/`↓`
  decrement by `step` (or 1% of range when continuous); `Home` → `min`,
  `End` → `max`; `PageUp`/`PageDown` → ±10% of range. Each keypress
  `preventDefault`s, commits the clamped/snapped value, and `lens.moveTo(px)`
  (spring, no `follow`) animates the thumb to the new position.
- **Touch:** 44pt minimum hit target.
- **Disabled:** not focusable (`tabIndex={-1}`); `pointer-events: none`.
- **Motion:** reuse the lab `useLiquidLens` on the **track** (shape
  `"pill"`) verbatim — press grows the thumb into a translucent magnifier
  (~1.5×), drag follows the pointer, the fill tracks the lens 1:1, release
  contracts opaque. ~150–250ms spring (response ≈ 0.30, damping ≈ 0.7). No
  JS layout animation — geometry is pure CSS off `--lq-lens-progress` /
  `--lq-lens-x`. `prefers-reduced-motion: reduce` is honoured by the engine
  idle mode (snap, no grow); no component work.

## Accessibility

- **WAI-ARIA slider pattern:** the interactive root is a focusable
  `<div role="slider" tabindex>` (ADR-0017). A native control's semantics
  are too weak for the glass magnifier, so this is the sanctioned
  `role`-bearing element. It carries `aria-valuenow` (current value),
  `aria-valuemin` (= `min`), `aria-valuemax` (= `max`), and
  `aria-orientation="horizontal"`.
- **`aria-valuetext`** is supplied for stepped / labelled values where a
  bare number is unclear (HIG/APG recommend); the reported value is in the
  real `[min, max]` domain, not a forced 0..100.
- **Keyboard** matches the APG slider pattern (see Interaction): `←`/`→`/
  `↑`/`↓`, `Home`/`End`, `PageUp`/`PageDown`; `Tab` moves focus.
- **Accessible name** is required — supply `aria-label` or
  `aria-labelledby`. The control renders no text of its own.
- **Disabled:** since the root is a `<div role="slider">` (no native
  `disabled`), disabled state uses `aria-disabled` + a `data-disabled`
  styling hook + `pointer-events: none`, and removes the root from tab
  order (`tabIndex={-1}`).
- **Color-only** (ADR-0019): the value is conveyed by thumb *position* and
  fill *width*, not colour alone — satisfied by construction. The `-ic`
  increased-contrast palette is automatic via the token cascade
  (`data-glass-contrast`); the component references only base tokens.
- **Focus ring** meets WCAG 2.2 SC 2.4.13 on `:focus-visible` as the
  two-stop box-shadow stack: a 2px halo of `--lq-color-bg-primary`
  immediately around the control, then a 2px ring of `--lq-color-accent`
  outside it. The accent ring follows the `tint` axis.
- **Contrast** (default system-blue fill vs. content) follows Apple HIG
  system-colour pairings; per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no
raw px or colour literals (the lab source's `218px` / `#007aff` /
`rgba(120,120,128,0.28)` / `34px` are tokenised). Resolution is via
`data-*` attribute selectors in the shared component CSS, not inline
`style` (only the engine's lens custom-prop carve-out via `GlassPrimitive`
is allowed inline).

- **Minimum track (fill) — default accent = system blue:**
  `light-dark(var(--lq-color-system-blue-default-light),
  var(--lq-color-system-blue-default-dark))` (≈ `#0085FC` / `#0090FD`).
  This is the `LiquidComponentProps` default `tint="accent"` (= system
  blue), per HIG (the slider fill is blue, unlike Toggle's green). The
  `tint` prop overrides the fill accent (and focus ring) across the system
  palette via the **`data-tint` CSS** reused from Toggle (`accent`/`gray` →
  `--lq-color-accent`; named tints → `system-<tint>-default-{light,dark}`
  with accent fallback).
- **Maximum track (groove):** neutral systemFill — translucent grey
  (`--lq-color-separator` / `--lq-color-action-secondary`, ≈ `#DFDFDF` /
  `#3D3D3D`).
- **Thumb glass:** `GlassPrimitive material="clear"`; the rest knob is the
  white coat = `--lq-color-bg-primary` + ambient shadow
  (`--lq-shadow-ambient-*`). Disabled greys the thumb and dims the fill.
- **Track / thumb radius:** `--lq-radius-pill`.
- **Geometry:** component-local custom props keyed by `data-size`
  (`--lq-slider-track-w`, `-track-h`, `-thumb-w`/`-h`, `-lens-w`/`-h`),
  composed from `--lq-space-*`; `--lq-hit-target-touch` (44pt clamp).
- **Motion:** the lens custom props (`--lq-lens-progress`, `--lq-lens-x`,
  `--lq-lens-stretch`) are owned/written by the glass engine
  (`useLiquidLens`); CSS only consumes them.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling
  (`system-blue-ic-*`, `separator-ic`, …) and the component does nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and
applied through `useGlass()`; Slider never references glass tokens
directly. Any token gap is closed by adding a semantic token to
`@liquidify/tokens` and amending this section — never by inlining a raw
value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the
iOS-default system-blue fill and 44pt touch clamp are the iOS overrides;
both light and dark schemes are required).

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT the `Sizes` prop. The
component renders at its `data-size` geometry inside each viewport; the
matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default-regular slider (rest, at a
mid value, light + dark) across the five viewports on Chromium per scheme;
device-emulated `ios`/`ipados` projects and size×tint×value parametrisation
are a v0.1 follow-up (LQ-tbd), consistent with Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-regular slider (rest at a mid value, light + dark) is captured
   on Chromium across the 5 viewport widths as full-viewport screenshots,
   with `maxDiffPixelRatio` ≤ 0.005. Full (platform × size × tint × value)
   matrix coverage is the v0.1 follow-up (LQ-tbd), not required for this
   gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on
   the diff returns no Major+ findings, or each is annotated `won't-fix`
   with an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `no_default_export.py`, `no_raw_css_units.py`, `tsdoc_presence.py`,
   `tsdoc_syntax.py`, and `mutation_probe.py` all green.

## Out of scope

- **Min / max bound glyph labels** — the SwiftUI
  `minimumValueLabel` / `maximumValueLabel` slots (the lab's "Small/Large"
  flanking glyphs, the clip's `bounds` volume row); deferred to v0.1.
- **Discrete tick marks** — `step > 0` snaps the committed value, but no
  visible notches are drawn in v1 (the clip showed none at zoom either).
- **Vertical orientation** — horizontal-only for v1; the root still emits
  `aria-orientation="horizontal"`. Vertical sliders are deferred.
- **`mini` / `large` / `xlarge` sizes** — excluded from `SliderSize`
  (ADR-0018); Apple ships a single slider size.
- **Native `<input type="range">`** — rejected: it forfeits the glass
  magnifier thumb and the lens-coupled fill; the `div role="slider"` is the
  deliberate choice (see Anatomy / Accessibility).
- **`asChild` / Slot composition** — omitted: the slider is fixed internal
  elements with engine-driven motion, so merging onto an arbitrary child is
  not meaningful (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011); the lens magnifier is
  the engine's custom-property motion, no shader.

---

**Spec sign-off:** Juan Chavez · 2026-06-14 · LQ-711
