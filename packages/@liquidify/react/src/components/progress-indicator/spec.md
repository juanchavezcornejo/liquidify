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

Both variants share a single DOM root shape: a `<div role="progressbar">` with
hand-wired `aria-valuenow`/`aria-valuemin`/`aria-valuemax` (present only when
the resolved variant is `linear` AND `value` is a finite number —
"determinate") and `aria-label`/`aria-labelledby` forwarded from the props. A
native `<progress>` element was evaluated and rejected: it cannot host the SVG
spoked spinner (`variant="circular"`) or the tokens-only tint axis uniformly
across both variants, so `<progress>` is not used anywhere — the
`<div>`+`aria-*` path below is the chosen implementation, not a fallback.

`ref` forwards to the root `<div role="progressbar">` (`HTMLDivElement`);
`ProgressIndicatorProps extends SizedControlProps<HTMLDivElement>`.

### `variant="circular"` (default for indeterminate)

Inside the shared `<div role="progressbar">` root: a single **spinner
element** (`<svg aria-hidden="true" class="lq-progress-spinner">`) holding 12
radial spoke `<rect>`s at 30° intervals with a per-spoke opacity ramp, rotated
via a CSS `@keyframes steps(12) infinite` loop — one moving element, one CSS
animation, no JS animation frame. The spinner element is the **only moving
element**; the root draws no glass material.

`variant="circular"` is **always indeterminate** — `aria-valuenow` /
`aria-valuemin` / `aria-valuemax` are never set on the circular root, and
`data-state` is always `"indeterminate"`, regardless of whether a numeric
`value` was supplied. See § Variants for the resolved contract.

The optional `children` slot renders beneath or beside the spinner (sibling in
DOM order) through the `Text` primitive — `<span class="lq-progress-label lq-text">`
at `variant="body"`, `color="secondary"`; `.lq-progress-label` keeps only the
flex layout (ADR-0028).

### `variant="linear"` (default for determinate)

Inside the shared `<div role="progressbar">` root: a track (`.lq-progress-track`
→ shared `StatusBar`/`Track` primitive) containing a **rail** (`.lq-progress-rail`,
the neutral groove) and a **fill** (`.lq-progress-fill`, the tinted bar) whose
width is driven by `--lq-sb-fill-w`, serialized by `StatusBar` on the fill span
during rendering (ADR-0003 runtime-geometry exception). Server output therefore
shows the supplied fraction before hydration. Undefined/nonfinite values omit
that property and use a clipped quarter-width segment sweeping from the leading
to trailing edge; `aria-valuenow` is absent. A finite value is determinate.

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
| Controlled       | a live, parent-driven bar — `value` has no internal state (one-way display input), so a button advances it through parent `useState`. |

## Variants

`variant?: "circular" | "linear"`. Default resolution: when `value` is
`undefined` the default is `"circular"`; when `value` is a number the default
is `"linear"`. An explicit `variant` overrides which shape renders, but
**does not** grant a circular indicator determinacy — see the resolved
contract below.

| Variant    | Trigger                    | Behaviour                                                    |
|------------|----------------------------|--------------------------------------------------------------|
| `circular` | `variant="circular"` or `value` omitted | Rotates continuously — always indeterminate. The `size` prop controls the diameter (Small / Regular / Large). |
| `linear`   | `variant="linear"` or `value` is a number | Horizontal pill track + fill. Fill width is `value * 100%`. The `size` prop is **not applied** to the linear bar; geometry is fixed (only the circular form is sizable). |

**Resolved contract: `variant="circular"` is always indeterminate.**
Determinacy is a property of `variant="linear"` only. An explicit
`variant="circular"` combined with a numeric `value` renders the spinner and
ignores `value` for ARIA/state purposes — `data-state="indeterminate"`,
`aria-valuenow`/`aria-valuemin`/`aria-valuemax` are all omitted (audit §7 P2
CONFIRMED: a determinate ARIA state over a perpetually-spinning visual made
ARIA and the eyes disagree). For a determinate readout use `variant="linear"`
(or omit `variant` so a numeric `value` auto-resolves to `"linear"`).

Indeterminate vs determinate, scoped to the resolved `variant`:
- `variant="circular"` → always indeterminate, unconditionally.
- `variant="linear"` and undefined/nonfinite `value` → indeterminate (a moving quarter-width segment, no completion fraction).
- `variant="linear"` and `value ∈ [0, 1]` → determinate (fill encodes the fraction).

Out-of-range `value` is clamped to `[0, 1]` silently (linear only).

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
| `.tint(_:)` | `tint?: LiquidColor` | 13 system colours (ADR-0024); colours the linear fill and its indeterminate segment; circular spinners remain neutral. |
| (no `.disabled`) | — | Not demonstrated; progress is a status display, not an input. |

## States

Progress is a **non-interactive status display** — there is no pressed, hovered,
focused, or disabled state. The state machine has two axes: **mode** (indeterminate
vs determinate) and **value** (the fraction when determinate).

`data-state="determinate"` and `aria-valuenow` appear **only** when the
resolved `variant` is `"linear"`. A `variant="circular"` indicator stays
`data-state="indeterminate"` (no `aria-valuenow`) unconditionally, even with a
numeric `value` — see § Variants.

| State / mode       | Condition                                    | Behaviour                                                             |
|--------------------|-----------------------------------------------|-----------------------------------------------------------------------|
| `indeterminate`    | `variant="circular"`, OR `variant="linear"` with `value === undefined` | Spinner rotates continuously (circular) / quarter-width segment sweeps across the bar (linear); `aria-valuenow` absent; `data-state="indeterminate"`. |
| `determinate`      | `variant="linear"` with `value ∈ [0, 1]`       | Fill encodes fraction; `aria-valuenow` set; `data-state="determinate"`. |
| `complete`         | `variant="linear"` with `value === 1` (clamped)| Fill is full-width; `aria-valuenow="100"` (scaled). Visually identical to determinate — no distinct treatment in v1. |

Full transition matrix (all transitions are host-driven — the consumer updates
`value`; the component never self-transitions):

| From           | Event                      | To           | Side-effect                               |
|----------------|----------------------------|--------------|-------------------------------------------|
| `indeterminate`| `value` set to `0…1` (linear only) | `determinate`| Fill appears. Determinacy applies to the linear bar **only**; a circular indicator stays indeterminate and keeps spinning regardless of `value`. |
| `indeterminate`| `value` set to `0…1 → 1` (linear only) | `complete`   | Fill reaches full width.                  |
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
for this control. `ProgressIndicatorProps extends SizedControlProps<HTMLDivElement>`
(ADR-0023, charter §4) with the size narrowed to the
`Extract<Size, "small" | "regular" | "large">` subset; the
`size_sized_controls_only` checker is satisfied because `SizedControlProps`
carries `size`. On coarse pointers the rendered hit target for any surrounding
interactive context is governed by `--lq-hit-target-touch`; the indicator
itself is not interactive.

`ProgressIndicatorSize` is its **own** `Extract<Size, …>` and deliberately
does **not** alias `ButtonSize`, even though their value sets currently
coincide (`"small" | "regular" | "large"`). The two are unrelated axes on
unrelated components; the sizable signal a checker or consumer should read is
`extends SizedControlProps`, not a cross-component type alias (charter §7.4,
cross-component audit item 5 — resolved: no alias).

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
  still reads as "working". The linear indeterminate segment remains visible and stationary at the track
  midpoint. The fill-width transition is removed for instant determinate updates.
  These preference adaptations use CSS.
- **Out-of-range clamping** — `value < 0` is treated as `0`; `value > 1` is
  treated as `1`. Clamping is silent (no warning in production).

## Accessibility


### Consumer-owned text contract
The progressbar requires aria-label or aria-labelledby; visible children do not replace that explicit naming contract.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **WAI-ARIA `progressbar` role** (W3C WAI-ARIA 1.2 §6.6.17). Both variants
  share one DOM root shape: `<div role="progressbar">` with hand-wired
  `aria-*`. A native `<progress>` element was evaluated and rejected — it
  cannot host the SVG spoked spinner or the tokens-only tint axis uniformly
  across both variants — so the `<div>`+`aria-*` path is the chosen
  implementation, not a fallback.
- **Determinate** (`variant="linear"` with `value` set): set `aria-valuenow`
  (0–100 percentage scale), `aria-valuemin="0"`, `aria-valuemax="100"`.
- **Indeterminate** (`variant="circular"` unconditionally, OR
  `variant="linear"` with `value` omitted): omit `aria-valuenow` /
  `aria-valuemin` / `aria-valuemax` — that omission is the indeterminate
  signal per ARIA 1.2. A `variant="circular"` root omits these three
  attributes even when a numeric `value` is supplied (§ Variants resolved
  contract) — ARIA must agree with the perpetually-spinning visual.
  Optionally add `aria-busy="true"` on the **region** the indicator
  describes, not on the indicator itself.
- **Accessible name — required** (the `progressbar` role is "name required" in ARIA
  1.2): supply `aria-label` or `aria-labelledby` on the root. Visible `children`
  do not automatically name it. For rich content, the caller can assign an ID
  to its own label element and reference that ID with `aria-labelledby`.
  Primitive children have no caller-owned ID seam; use `aria-label` or an
  external labelled element. Explicit `aria-labelledby` follows native naming
  precedence over `aria-label`. Keep each indicator's IDs unique.
- **Keyboard / focus** — `progressbar` is not interactive and not in the tab order.
  No keyboard map. No focus ring. The W3C Meter/progressbar pattern lists
  "Keyboard Interaction: Not applicable."
- **Color-only (ADR-0019)** — determinate progress is conveyed by **fill extent
  (geometry)** + `aria-valuenow`, not colour alone; the tint is decorative.
  The increased-contrast (`-ic`) palette is automatic via the token cascade
  (`data-glass-contrast`) — the component references only base tokens.
- **Live region** — `role="progressbar"` is inherently a live region for AT;
  no additional `aria-live` is needed on the indicator itself.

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
- **Spinner spokes (indeterminate):** `--lq-color-label-primary` — the
  primary-label foreground token; scheme-aware near-black (light) /
  near-white (dark). The full-opacity leading spoke reads at maximum
  contrast against the sim reference; the per-spoke opacity ramp handles
  the fade toward the trailing spoke independently of the base colour. The
  spinner is **not** tinted — `variant="circular"` never carries a
  determinate arc (§ Variants resolved contract), so there is no tinted
  arc state to describe here.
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
   (`ProgressIndicatorProps extends SizedControlProps<HTMLDivElement>` with
   `size` narrowed to `Extract<Size, "small" | "regular" | "large">` and
   `tint?: LiquidColor`; no `material`/`perf`/`disabled`/`onChange` props;
   `controlled_props` is satisfied vacuously — there is no interactive
   `value`+`onChange` pair.)
7. The indeterminate spinner stops (does not hide) under
   `prefers-reduced-motion: reduce` — verified in the e2e suite via the
   Playwright `reducedMotion` emulation option.
8. `aria-valuenow` is absent when `value` is `undefined` and present (scaled
   0–100) when `value` is set — verified by a unit test.


### Regression behavior

- Ordinary and rich labels are bounded by the available inline size and wrap by
  default; explicit `labelProps.wrap` remains authoritative. The track retains
  its token width when space permits and shrinks in narrower containers.
- Linear indeterminate motion travels from leading to trailing, reversing in RTL.
  Reduced motion retains a centered 25% segment without implying a completion
  fraction. Undefined, NaN and either infinity share the unknown-duration state.
- The internal `--lq-sb-fill-w` property moves from the Track wrapper to its
  decorative fill span. Existing clamping, rounding and finite-to-unknown cleanup
  remain covered, with added server-render and delayed-hydration checks. Tests
  tied to the old internal property location migrate to the fill span; no public
  prop/type changes or generic style seam are introduced. Slider still omits
  `value` and retains its engine-owned `--lq-lens-x` geometry and Track ref.
- Tint affects the linear fill only; circular tint remains deliberately deferred.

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
  Resolved: `variant="circular"` is now always indeterminate by type AND by
  implementation (§ Variants) — there is no determinate-arc render path to
  invent, closing the prior spec-vs-impl gap without taking on new scope.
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
