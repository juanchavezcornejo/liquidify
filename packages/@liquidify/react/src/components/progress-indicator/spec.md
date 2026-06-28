# ProgressIndicator

A non-interactive status display rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `ProgressView` with
`.progressViewStyle(.circular)` (indeterminate spinner) and
`.progressViewStyle(.linear)` (determinate bar).

## Purpose

A read-only status indicator that conveys either ongoing progress of unknown
duration (indeterminate, circular spinner) or a known fraction of completion
(determinate, linear bar). Unlike Toggle and Slider it is **non-interactive**
— the user cannot interact with it; there is no focused state, no pressed
state, and no controlled triad.

The two visual forms mirror SwiftUI's `ProgressView` overloads:

- **Indeterminate circular spinner** (`ProgressView()`) — a spoked ring that
  rotates/fades continuously, signalling ongoing work of unknown duration.
  This is the primary "something is happening" affordance on iOS 26.
- **Determinate linear bar** (`ProgressView(value:)`) — a rounded horizontal
  track whose fill width encodes a `0…1` fraction, signalling measurable
  completion (e.g. download, export, upload).

The indicator carries **no `.glassEffect`** of its own — the glass is the
surrounding section card (the `DemoSection` card in the demo); the indicator
fill and spinner spokes are flat material foregrounds, not a moving glass
lens. This is the key distinction from Toggle (glass thumb) and Slider (glass
magnifier thumb): `ProgressIndicator` is a glass-free presenter.

SwiftUI analogue: `ProgressView` · `ProgressView(value:)`.
HIG reference: https://developer.apple.com/design/human-interface-guidelines/progress-indicators

## Anatomy

The component renders one of two DOM shapes, selected by `variant`.

### `variant="circular"` (default for indeterminate)

DOM root is an `<output role="status">` (or `<div role="progressbar">`) — a
non-interactive landmark the AT can describe without a tab-stop.

Inside: a single **spinner element** (`<span aria-hidden>`) that holds the
spoked ring. The ring is a CSS-animated `conic-gradient` or an SVG circle
with `stroke-dasharray` keyframe animation — one moving element, one CSS
`@keyframes` loop, no JS animation frame. The spinner element is the
**only moving element**; the root draws no glass material.

The optional `children` slot renders beneath or beside the spinner (sibling in
DOM order) through the `Text` primitive — `<span class="lq-progress-label lq-text">`
at `variant="body"`, `color="secondary"`; `.lq-progress-label` keeps only the
flex layout (ADR-0028).

### `variant="linear"` (default for determinate)

DOM root is a `<progress>` element — the native HTML analogue carries an
implicit `role="progressbar"`, maps `value`/`max` semantics directly, and
avoids hand-wiring `aria-valuenow`/`aria-valuemin`/`aria-valuemax` (less ARIA
is safer, mirrors the approach of using `<button>` in Toggle). When `value`
is omitted the native `<progress>` without a `value` attribute signals
indeterminate to AT natively.

Inside: the native `<progress>` is styled to suppress its UA shadow-DOM track
and replaced by two CSS pseudo-elements — a **track** (`::before`, the neutral
groove) and a **fill** (`::after`, the tinted bar), or by a wrapping `<div>`
containing an inner fill `<div>` where pseudo-elements are insufficient.
Neither is a glass surface.

The optional `children` slot renders as a sibling to the bar through the `Text`
primitive; over the linear bar it steps up to `color="primary"` for full-contrast
value text (ADR-0028).

Storybook StorySections (each rendered light + dark):

| StorySection     | Covers                                                          |
|------------------|-----------------------------------------------------------------|
| Styles           | `"Indeterminate"` — circular spinner (+ `children` slot).      |
| States & Content | `"Determinate (linear)"` — `value` at 0/25/50/75/100% + label. |
| Sizes            | `"Sizes (circular)"` — `small`, `regular`, `large` sweep.      |
| Tint palette     | `"Tint palette (linear)"` — 13 `LiquidColor` tints at 60%.     |

## Variants

`variant?: "circular" | "linear"`. Default resolution: when `value` is
`undefined` the default is `"circular"`; when `value` is a number the default
is `"linear"`. An explicit `variant` overrides the default, allowing a
determinate circular variant (a loaded ring) or an indeterminate linear bar
(an animated shimmer).

| Variant    | Trigger                    | Behaviour                                                    |
|------------|----------------------------|--------------------------------------------------------------|
| `circular` | `variant="circular"` or `value` omitted | Spoked spinner ring. Rotates continuously (indeterminate) or fills the ring arc (determinate). The `size` prop controls the diameter (Small / Regular / Large). |
| `linear`   | `variant="linear"` or `value` is a number | Horizontal pill track + fill. Fill width is `value * 100%`. The `size` prop is **not applied** to the linear bar; geometry is fixed (only the circular form is sizable). |

Indeterminate vs determinate is driven by `value` presence:
- `value === undefined` → indeterminate (no fill, spinner rotates or bar shimmers).
- `value ∈ [0, 1]` → determinate (fill encodes the fraction).

Out-of-range `value` is clamped to `[0, 1]` silently.

### SwiftUI → React prop map

| SwiftUI `ProgressView` | React `<ProgressIndicator>` | Notes |
|------------------------|----------------------------|-------|
| `ProgressView()` (no value) | `value` omitted / `undefined` | Indeterminate — mirrors the no-arg overload; renders the circular spinner by default. |
| `ProgressView(value: Double)` | `value?: number` in `[0, 1]` | Determinate fractional; `undefined` ⇒ indeterminate. SwiftUI default `total = 1.0`; React fixes range to `0…1`. |
| `ProgressView(value:total:)` | `value` only — `total`/`max` not exposed | SwiftUI allows a custom `total`; React fixes to `0…1` fractional. Deferred. |
| `.progressViewStyle(.circular)` | `variant="circular"` | The spoked spinner. |
| `.progressViewStyle(.linear)` | `variant="linear"` | The horizontal bar. |
| `.progressViewStyle(.automatic)` | default `variant` resolution | SwiftUI picks by context; React picks by `value` presence — circular for undefined, linear for a number. |
| `ProgressView("Loading")` / `{ Text("…") }` | `children?: ReactNode` | Title or current-value text slot; circular inline + linear trailing collapse to one `children` slot. A string/number renders through the `Text` primitive (`variant="body"`, `color="secondary"` circular / `"primary"` linear); a label *element* passes through unwrapped (ADR-0028). |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography override forwarded to the internal `Text` (token-backed axes only; ADR-0028). Spread last, so an explicit value wins over the computed default. Applies only to string/number `children`. |
| `.controlSize(.small/.regular/.large)` | `size?: Extract<Size, "small" \| "regular" \| "large">` | Applies to the circular spinner only; demo uses only these three sizes (ADR-0023, ADR-0018). |
| `.tint(_:)` | `tint?: LiquidColor` | 13 system colours (ADR-0024); colours the determinate fill and the spinner arc. |
| (no `.disabled`) | — | Not demonstrated; progress is a status display, not an input. |

## States

Progress is a **non-interactive status display** — there is no pressed, hovered,
focused, or disabled state. The state machine has two axes: **mode** (indeterminate
vs determinate) and **value** (the fraction when determinate).

| State / mode       | Condition                   | Behaviour                                                             |
|--------------------|-----------------------------|-----------------------------------------------------------------------|
| `indeterminate`    | `value === undefined`       | Spinner rotates continuously; `aria-valuenow` absent; `data-state="indeterminate"`. |
| `determinate`      | `value ∈ [0, 1]`            | Fill encodes fraction; `aria-valuenow` set; `data-state="determinate"`. |
| `complete`         | `value === 1` (clamped)     | Fill is full-width; `aria-valuenow="100"` (scaled). Visually identical to determinate — no distinct treatment in v1. |

Full transition matrix (all transitions are host-driven — the consumer updates
`value`; the component never self-transitions):

| From           | Event                      | To           | Side-effect                               |
|----------------|----------------------------|--------------|-------------------------------------------|
| `indeterminate`| `value` set to `0…1`       | `determinate`| Fill appears; spinner stops (if linear → circular is also determinate, arc draws). |
| `indeterminate`| `value` set to `0…1 → 1`   | `complete`   | Fill reaches full width.                  |
| `determinate`  | `value` set to `undefined` | `indeterminate` | Fill disappears; spinner resumes.        |
| `determinate`  | `value` changed `0…1`      | `determinate`| Fill width transitions via `--lq-duration-standard` / `--lq-easing-standard`. |
| `complete`     | `value` set to `undefined` | `indeterminate` | Fill disappears; spinner resumes.        |
| `complete`     | `value` set to `<1`        | `determinate`| Fill retracts.                            |

There is no `disabled` state (the control is not interactive). There is no
`focused` state (the control is not in the tab order). There is no `pressed`
or `hovered` state.

## Sizes

`export type ProgressIndicatorSize = Extract<Size, "small" | "regular" | "large">`,
default `regular`. The `size` prop applies **only to the circular spinner** — the
linear bar has a fixed geometry (Apple ships a single bar height). Geometry
resolves via `data-size` attribute selectors in CSS off `var(--lq-space-*)` /
`var(--lq-radius-*)` tokens — never inline px (ADR-0003/0025).

| Size      | Spinner diameter approx. | Notes                                               |
|-----------|--------------------------|-----------------------------------------------------|
| `small`   | `var(--lq-progress-spinner-d-small)`   | Toolbars / dense list rows.                |
| `regular` | `var(--lq-progress-spinner-d-regular)` | Default; the standard spinner.             |
| `large`   | `var(--lq-progress-spinner-d-large)`   | Prominent loading states.                  |

`mini` and `xlarge` are intentionally excluded — the demo's `SizeSweep(only:
["Small","Regular","Large"])` signals Apple does not visually differentiate them
for this control. `ProgressIndicatorProps extends SizedControlProps` (ADR-0023)
with the size narrowed to the `Extract<Size, "small" | "regular" | "large">`
subset; the `size_sized_controls_only` checker is satisfied because
`SizedControlProps` carries `size`. On coarse pointers the rendered hit target
for any surrounding interactive context is governed by `--lq-hit-target-touch`;
the indicator itself is not interactive.

## Interaction

**Non-interactive.** `ProgressIndicator` is a status display — no tap, press,
hover, drag, or keyboard activation does anything. There is no controlled triad
(ADR-0015 applies to user-mutable controls; `value` here is a display input).

- **No `defaultValue`, no `onChange`** — `value` is a one-way display prop.
  The `controlled_props` checker is satisfied vacuously: there is no interactive
  `value`+`onChange` pair (the checker fires on mutable controls only).
- **No focus / tab order** — the indicator is skipped by `Tab`; `tabIndex` is not
  set on the root. The only keyboard interaction is the AT reading the `progressbar`
  role and its live value, not the user activating the control.
- **Indeterminate spinner motion** — a continuous CSS `@keyframes` rotation
  (or spoke-fade loop) that runs from mount until unmount or until `value` is
  supplied. Period is approximately 1 s (standard iOS spoke-fade cycle). No JS
  animation frame — pure CSS loop on the spinner element only.
- **Determinate fill-width transition** — when `value` changes the fill width
  animates via a CSS `transition` on `width`, using `var(--lq-duration-standard)`
  (~250 ms) and `var(--lq-easing-standard)`. No JS layout animation.
- **Reduced-motion** — `prefers-reduced-motion: reduce`: the spinner stops rather
  than hides (the spoke ring remains visible as a static indicator). It is
  collapsed with `animation: none` + `transform: none` so it rests at its authored
  0° pose — **not** `animation-play-state: paused`, which froze it mid-rotation at
  whatever random angle the media query fired (A10); the static spoke-opacity ramp
  still reads as "working". The fill-width transition duration drops to `0s` for
  instant updates. Both are pure CSS; no component JS change.
- **Out-of-range clamping** — `value < 0` is treated as `0`; `value > 1` is
  treated as `1`. Clamping is silent (no warning in production).

## Accessibility

- **WAI-ARIA `progressbar` role** (W3C WAI-ARIA 1.2 §6.6.17). The native
  `<progress>` element carries implicit `role="progressbar"` and maps
  `value`/`max` directly — preferred as the DOM root for the linear variant.
  The circular variant wraps a `<div role="progressbar">` or `<output>`.
- **Determinate** (`value` set):
  - On `<progress>`: set `value` (scaled to `max`; default `max="1"`) and
    `max="1"` — the browser exposes `aria-valuenow` automatically.
  - On `<div>` fallback: set `aria-valuenow` (0–100 percentage scale),
    `aria-valuemin="0"`, `aria-valuemax="100"`.
  - Add `aria-valuetext` when the bare percentage is unclear (e.g. `"Loading 47%"`).
- **Indeterminate** (`value` omitted):
  - On `<progress>`: omit the `value` attribute — the browser signals indeterminate
    natively.
  - On `<div>` fallback: omit `aria-valuenow` — that omission is the indeterminate
    signal per ARIA 1.2.
  - Optionally add `aria-busy="true"` on the **region** the indicator describes,
    not on the indicator itself.
- **Accessible name — required** (the `progressbar` role is "name required" in ARIA
  1.2): supply `aria-label` or `aria-labelledby` on the root, or associate the
  `children` slot text via `id` + `aria-labelledby`. The demo's `"Loading"` / `"NN%"`
  are author-supplied content that double as the accessible name.
- **Keyboard / focus** — `progressbar` is not interactive and not in the tab order.
  No keyboard map. No focus ring. The W3C Meter/progressbar pattern lists
  "Keyboard Interaction: Not applicable."
- **Color-only (ADR-0019)** — determinate progress is conveyed by **fill extent
  (geometry)** + `aria-valuenow`, not colour alone; the tint is decorative.
  The increased-contrast (`-ic`) palette is automatic via the token cascade
  (`data-glass-contrast`) — the component references only base tokens.
- **Live region** — the `<progress>` / `role="progressbar"` is inherently a live
  region for AT; no additional `aria-live` is needed on the indicator itself.

## Tokens

All styling derives from `var(--lq-*)` variables — no raw px, em, pt, cm, mm,
pc, in, or colour literals (ADR-0003 / ADR-0025). The component references
`var(--lq-*)` tokens only; inline `style` is not used.

### Spacing / geometry

- `--lq-progress-pad` — the single padding token feeding both axes of the
  indicator root (ADR-0026 `padding_symmetry`). Both horizontal and vertical
  padding derive from this one token.
- `--lq-progress-spinner-d-small` / `-regular` / `-large` — circular spinner
  diameter for the three sizes; composed from `var(--lq-space-*)`.
- `--lq-progress-bar-h` — linear bar height (fixed, single value);
  composed from `var(--lq-space-*)`.
- `--lq-radius-pill` — track and fill end-cap radius (pill shape).
- `--lq-hit-target-touch` — 44pt touch floor (applied via
  `(pointer: coarse) and (hover: none)` to any interactive ancestor context).

### Colour

- **Determinate fill (default, untinted):** `--lq-color-accent` (maps to
  system blue, `light-dark(var(--lq-color-system-blue-default-light),
  var(--lq-color-system-blue-default-dark))`). This is the default tint
  (`tint="blue"` behaviour), matching the HIG linear bar default.
- **Determinate fill (tinted):** `data-tint="<color>"` → resolved via the
  Toggle-established `data-tint` CSS axis to
  `--lq-color-system-<color>-default-{light,dark}` (ADR-0024). One CSS
  rule-set handles all 13 `LiquidColor` system tints.
- **Track (linear):** `--lq-color-separator` — the neutral low-opacity
  groove line that flips scheme-aware (light: faint dark-on-light;
  dark: faint light-on-dark).
- **Spinner spokes (indeterminate):** `--lq-color-label-secondary` — the
  secondary/material foreground token; scheme-aware mid-grey (light) /
  near-white (dark). The spinner is **not** tinted by default; `tint`
  applies to the indeterminate arc only when `variant="circular"` and
  `value` is set (determinate arc).
- **Label text:** `--lq-color-label-secondary` — secondary grey caption
  matching the sim's `"Loading"` label in both schemes.
- **Increased contrast (`-ic`)** (ADR-0019 / ADR-0024) — every colour token
  has a sibling (`system-<color>-ic-*`, `separator-ic`, `label-secondary-ic`)
  resolved automatically by `data-glass-contrast`; the component does nothing.

### Motion

- `--lq-duration-standard` — fill-width transition duration (~250 ms).
- `--lq-easing-standard` — fill-width transition easing.
- Spinner `@keyframes` period is a component-local CSS custom property
  `--lq-progress-spinner-period` (defaults to `1s`); no external token
  dependency for the cycle time (non-spatial, not a space/radius token).

### Glass

The indicator carries **no glass material** — no `var(--lq-glass-*)` tokens
are read by this component. The glass is the surrounding section card. Any
token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base; iOS/iPadOS override. The
44 pt touch-target floor and the system-blue default fill are iOS/iPadOS
overrides; both light and dark colour schemes are required.

Column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), not a `size` prop axis.
The component renders at its resolved geometry inside each viewport; the
matrix asserts every (platform, viewport) cell is visited by the e2e suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG references:
- Progress Indicators: https://developer.apple.com/design/human-interface-guidelines/progress-indicators
- iOS/iPadOS: same page, platform-specific guidance in the "iOS, iPadOS" tab.
- macOS: same page, "macOS" tab — macOS uses a spinning `NSProgressIndicator`
  for indeterminate and a `NSProgressIndicator` bar for determinate; the React
  component uses a single CSS implementation covering all platforms.

Initial Playwright coverage captures the default-circular indeterminate spinner
and a mid-value (50%) linear bar, light + dark, across the five viewports on
Chromium per scheme. Full (platform × variant × size × tint × value) matrix
coverage is a v0.1 follow-up (LQ-tbd).

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default circular indeterminate spinner and a 50%-filled linear bar (light +
   dark) are captured on Chromium across the 5 viewport widths as full-viewport
   screenshots, with `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe inserted in the test commit was confirmed red before
   being removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review returns no Major+ findings, or each is
   annotated `won't-fix` with an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green.
   (`ProgressIndicatorProps extends SizedControlProps` with `size` narrowed
   to `Extract<Size, "small" | "regular" | "large">` and `tint?: LiquidColor`;
   no `material`/`perf`/`disabled`/`onChange` props; `controlled_props` is
   satisfied vacuously — there is no interactive `value`+`onChange` pair.)
7. The indeterminate spinner stops (does not hide) under
   `prefers-reduced-motion: reduce` — verified in the e2e suite via the
   Playwright `reducedMotion` emulation option.
8. `aria-valuenow` is absent when `value` is `undefined` and present (scaled
   0–100) when `value` is set — verified by a unit test.

## Out of scope

- **`disabled` prop** — not demonstrated; progress is non-interactive. No
  `disabled` / `aria-disabled` in v1.
- **`total`/`max` escape hatch** — SwiftUI's `ProgressView(value:total:)` is
  deferred; React fixes the range to `0…1`.
- **`mini` and `xlarge` sizes** — excluded; Apple does not ship visually
  distinct renders for these two sizes on the circular spinner (per the
  demo's `SizeSweep(only: …)` signal).
- **Determinate circular (ring arc) variant** — the demo shows only indeterminate
  circular + determinate linear; a filled-arc circular ring is a v0.1 addition.
- **Spinner tint for indeterminate** — tint on `variant="circular"` with
  `value=undefined` (i.e. a tinted spinning ring) is not demonstrated. Deferred
  to v0.1 pending HIG confirmation (open Q4).
- **Native `<progress>` styling in Safari/WebKit** — the UA shadow DOM for
  `<progress>` requires `-webkit-appearance: none` and is a known cross-browser
  compatibility concern; addressed in implementation, not spec.
- **Vertical orientation** — linear bar is horizontal-only for v1.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the spinner is a CSS
  animation, no shader.
- **`aria-busy` wiring** — `aria-busy` should be placed on the **region** the
  indicator describes, not the indicator element itself; that is the consuming
  layout's responsibility, not the component's.
- **Advanced SwiftUI 26-era forms** — custom `currentValueLabel`, `ticks`,
  `neutralValue` are deferred.
