# Gauge

A read-only value-within-a-range display rendering flat vector arcs/bars —
**no Liquid Glass material** — with SwiftUI-grade fidelity across iOS 26,
iPadOS 26, and macOS 26. The web analogue of SwiftUI `Gauge(value:label:)`
across its `linearCapacity` / `accessoryCircularCapacity` / `accessoryLinear`
/ `accessoryCircular` styles.

## Purpose

Show a scalar `value` positioned inside a bounded range (default `0…1`) as an
arc or bar — a speedometer, a battery, a load meter. Gauge is **pure display**:
there is no gesture, no focus, no edit affordance, and no controlled/
uncontrolled duality (see Interaction). The one-liner from the demo-app header
is the mission statement: *"Shows a value within a range — radial and linear
styles, across tints."*

Apple ships no dedicated HIG page for gauges (unlike Progress Indicators or
Sliders); design intent here is distilled from the SwiftUI API docs
(`developer.apple.com/documentation/swiftui/gauge`,
`…/gaugestyle`) per ADR-0005, plus the WAI-ARIA meter pattern for the
accessibility contract (see Accessibility). SwiftUI availability: iOS 16+ /
macOS 13+ (gauge.json).

The headline fidelity finding, confirmed at `refs/sim/gauge/{light,dark}/styles--top.png`
in both themes: **Gauge carries no `.glassEffect` of its own.** Every style is
a flat SwiftUI vector arc or bar; the enclosing `DemoSection` card is an
outline-only stroke, no fill, no glass — the diagonal test background shows
straight through. This makes Gauge material-less, joining `EmptyState` and
`Text` as a plain presentational-shaped primitive rather than a glass surface.

## Anatomy

DOM root is a single non-interactive `<div role="meter" data-gauge-style="…">`
carrying `aria-valuenow` / `aria-valuemin` / `aria-valuemax` and the accessible
name (see Accessibility). A native `<meter>` element is not used as the root:
its rendering model is a single horizontal bar and cannot express the three
arc/tick geometries the accessory styles require, so — mirroring Slider's
`role="slider"` `<div>` rationale — one consistent role-bearing `<div>` root
is used across all four `variant` values instead of switching HTML tags.

The root calls the glass engine seam (`useGlass`) to satisfy the obligatory
glass contract (ADR-0012 D3) but **never applies `lq-glass`** — identical to
EmptyState's posture as a plain presentational primitive. There is no
`GlassPrimitive`, no glass thumb, no glass lens anywhere in the component.

The **moving element** — the part that repositions/resizes when `value`
changes — is style-dependent: the capacity fill (`linearCapacity`,
`accessoryCircularCapacity`) or the tick marker (`accessoryLinear`,
`accessoryCircular`). There is no draggable thumb; nothing responds to
pointer/keyboard input (see Interaction).

**`children` role: none** (charter §8) — Gauge takes structured content only
through its `label` / `currentValueLabel` / `minimumValueLabel` /
`maximumValueLabel` props; it declares no `children` prop and renders no
`children`.

### `variant="linearCapacity"` anatomy (`styles--top.png`, row `linear`)

1. **`label`** (`.lq-gauge-label`) — centred **above** the bar, via `Text`.
2. **Track** (`.lq-gauge-track`) — full-width rounded-rect groove.
3. **Fill** (`.lq-gauge-fill`) — the moving element; width = `fraction * 100%`,
   left-anchored, tint-coloured, fully rounded (pill) end-cap.

### `variant="accessoryCircularCapacity"` anatomy (`styles--top.png`, row `circular`; also the Tint palette ring)

A `conic-gradient` **full-donut ring, 360° sweep with no gap** (shipped
geometry, `styles.css:5284`; supersedes the pre-implementation ≈300°-with-gap
estimate — the committed visual baseline is the fidelity oracle):

1. **Track arc** (`.lq-gauge-ring-track`) — the full 360° sweep at low alpha.
2. **Fill arc** (`.lq-gauge-ring-fill`) — the moving element; sweep angle =
   `fraction * ringSweep`, tint-coloured (or monochrome-primary when untinted).
3. **`label`** (`.lq-gauge-ring-label`) — centred inside the ring, via `Text`.

### `variant="accessoryLinear"` anatomy (`styles--top.png`, row `accLinear`)

1. **`currentValueLabel`** (`.lq-gauge-current`) — bold, **leading** of the line.
2. **Track** (`.lq-gauge-line-track`) — a thin full-width line, monochrome primary.
3. **Tick** (`.lq-gauge-tick`) — the moving element; a small round marker
   positioned at `fraction * 100%` along the line. No fill segment is drawn —
   this is the marker/accessory sub-family, not a capacity fill (see Variants).
4. **`label`** — not rendered visually in the reference row (folded into the
   accessible name only; see Accessibility) — the demo supplies `label:
   { Text("Load") }` but the render shows only the tick + `currentValueLabel`.

### `variant="accessoryCircular"` anatomy (`styles--top.png`, row `bounded`)

A speedometer-style open arc, **~230° sweep with a gap at the bottom**
(shipped geometry, `styles.css:5285`; supersedes the pre-implementation
≈270° estimate — the committed visual baseline is the fidelity oracle):

1. **Track arc** (`.lq-gauge-arc-track`) — the full ~230° sweep, monochrome
   primary, no fill segment (marker sub-family, like `accessoryLinear`).
2. **Tick** (`.lq-gauge-arc-tick`) — the moving element; a dot positioned at
   `fraction * arcSweep` along the arc.
3. **`currentValueLabel`** (`.lq-gauge-arc-current`) — large, centred.
4. **`minimumValueLabel`** / **`maximumValueLabel`** (`.lq-gauge-arc-min` /
   `.lq-gauge-arc-max`) — flanking below the current-value label.

Storybook page (`Presentational/Gauge`) — the locked **StorySections**
(drawn from `STORY_SECTION_VOCAB`), each rendered light + dark:

| StorySection  | Shows                                                                 |
|---------------|------------------------------------------------------------------------|
| Styles        | The four `variant` rows verbatim from the demo: `linearCapacity` ("Speed"), `accessoryCircularCapacity` ("CPU"), `accessoryLinear` ("Load" + "68%"), `accessoryCircular` ("BPM", bounded `0…220`, value `120`). |
| Tint palette  | 13 `accessoryCircularCapacity` rings, one per `LiquidColor`, empty visual `label` (see Accessibility for the required `aria-label` obligation this imposes). |

## Variants

`variant?: "linearCapacity" | "accessoryCircularCapacity" | "accessoryLinear"
| "accessoryCircular"`, default `"linearCapacity"`. Resolved via the
`data-gauge-style` attribute selector — each value switches both the DOM shape
(Anatomy) and the label-slot placement rules (see per-style anatomy above).
The style axis maps SwiftUI's `.gaugeStyle(_:)` modifier onto the library-wide
`variant` prop (the same translation Toggle/Picker/Progress apply to their
`.<control>Style(_:)` modifiers) — the **values** stay verbatim to Apple's
`GaugeStyle` member spelling, so a Swift developer's mental model still
transfers directly (reactify convention).

Ship-set decision: only the **4 styles the demo exercises** ship in v1.
SwiftUI's other 4 members (`.automatic`, `.circular`, `.linear`,
`.accessoryLinearCapacity`) have no live render and are deferred (see Out of
scope) rather than extrapolated into shipped geometry.

The meaningful sub-family split, cited from the render (`styles--top.png`):

| Style | Family | Fill semantics | Colour |
|---|---|---|---|
| `linearCapacity` (default) | capacity | Filled bar, leading→trailing | Tint (default accent blue) |
| `accessoryCircularCapacity` | capacity | Filled arc sweep | Tint (default monochrome primary when untinted; full palette on the Tint palette ring) |
| `accessoryLinear` | marker/accessory | Tick at value position, no fill | Monochrome primary always — **not tintable** |
| `accessoryCircular` | marker/accessory | Tick at value position, no fill | Monochrome primary always — **not tintable** |

`tint` is meaningful **only** on the two capacity styles; on the two
marker/accessory styles it has no visual effect (the render shows monochrome
primary regardless of any `.tint(_:)` call — inference from the absence of a
tinted accessory-style row in the reference, flagged for confirmation with a
live capture if Apple ships one).

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `Gauge(value:label:)` | `value: number` (required) + `label: ReactNode` (required) | Display-only — no `onChange` (ADR-0015 does not apply; see Interaction). |
| `in: lower...upper` | `min?: number` / `max?: number` | Default `min=0, max=1` (SwiftUI implicit `0...1`). |
| `label: () -> Label` | `label: ReactNode` (required) | Primary descriptor; accessible name (see Accessibility). String/number renders through the `Text` primitive; a `ReactNode` passes through the `TextLabel` guard unwrapped (ADR-0028). |
| `currentValueLabel: () -> View` | `currentValueLabel?: ReactNode` | Formatted current value. Placement is `variant`-dependent: leading of the line (`accessoryLinear`), centred on `accessoryCircular`; visually omitted by both capacity styles, while plain content still supplies accessible value text. |
| `minimumValueLabel: () -> View` | `minimumValueLabel?: ReactNode` | Rendered only by `accessoryCircular` in the reference (flanks below the current-value label). |
| `maximumValueLabel: () -> View` | `maximumValueLabel?: ReactNode` | Same placement rule as `minimumValueLabel`. |
| `.gaugeStyle(.linearCapacity)` etc. | `variant?: "linearCapacity" \| "accessoryCircularCapacity" \| "accessoryLinear" \| "accessoryCircular"` | `.<control>Style(_:)` → library-wide `variant` (Toggle/Picker/Progress convention); values are verbatim SwiftUI member spelling; default `"linearCapacity"` (SwiftUI's `.automatic` resolves to this on iOS). |
| `.tint(Color)` | `tint?: LiquidTintValue` (via `TintableControlProps`) | Drives the capacity-fill hue; the restricted 13-colour palette plus the `"accent"` system-default sentinel (ADR-0023/0024). No effect on `accessoryLinear` / `accessoryCircular` (see above). |
| `.tint(Gradient)` | — (Out of scope) | Not authored in the demo; Apple's built-in per-tint arc gradient (desaturated→saturated) is likewise not reproduced — ship a solid fill (see Tokens, Out of scope). |
| `markedValueLabels:` | — (Out of scope) | Not exercised; omitted from v1. |
| `Text(value, format:)` inside a label closure | (caller's responsibility) | Value formatting is a *label content* concern, not a Gauge prop — the caller formats `currentValueLabel`'s content itself. |
| *(no analogue — web-only)* | `labelProps?: LabelProps` | Per-instance typography override seam (ADR-0028, charter §2), spread **last** onto the primary `label` `Text` (`linearCapacity`'s `.lq-gauge-label`, `accessoryCircularCapacity`'s `.lq-gauge-ring-label`) so an explicit value wins over the component's computed default. |
| *(no analogue — web-only)* | `valueProps?: LabelProps` | Secondary typography-override seam (charter §2 rule 3), spread **last** onto the `currentValueLabel` `Text` (`accessoryLinear`'s `.lq-gauge-current`, `accessoryCircular`'s `.lq-gauge-arc-current`). `minimumValueLabel`/`maximumValueLabel` intentionally have **no** override seam — the charter names only `labelProps` + `valueProps` for Gauge. |

`GaugeProps extends TintableControlProps<HTMLDivElement>` (ADR-0023): a
control base, so no `material` / `perf` (material-less, confirmed above) and
no `size` (see Sizes); `tint` rides the inherited `TintableControlProps` axis,
typed `LiquidTintValue` (`LiquidColor | "accent"`, `restricted_colors`
checker).

## States

Gauge has **no interactive states** — no hover/press/focus/disabled affordance
is exercised or meaningful (not focusable, see Accessibility). Its only
"state" is the resolved fraction of `value` within `[min, max]`:

| State         | Condition               | Behaviour                                                                 |
|---------------|--------------------------|----------------------------------------------------------------------------|
| `in-range`    | `min ≤ value ≤ max`      | `fraction = (value − min) / (max − min)`; the moving element (fill/tick) is positioned at `fraction`; `aria-valuenow` reports `value` verbatim. |
| `clamped-low` | `value < min`            | `fraction` clamped to `0`; moving element renders at the start of its track/arc; `aria-valuenow` reports the clamped `min`, not the raw prop (inference — HIG/SwiftUI clamp out-of-range input; never invent overflow rendering). |
| `clamped-high`| `value > max`            | `fraction` clamped to `1`; moving element renders at the end of its track/arc; `aria-valuenow` reports the clamped `max`. |

Full transition matrix: because Gauge holds no internal state, every
transition is prop-driven only — any state above may go to any other on the
next render (e.g. `in-range` → `clamped-high` when a live `value` prop
overshoots `max`). Each transition drives the (inferred, not render-derived —
the reference is entirely static) settle animation on the moving element (see
Interaction → Motion); there is no state to persist across a re-render.

**Inverted bounds (`min > max`):** a caller may pass an inverted range (e.g.
`min={10} max={0}`). Rather than propagating a negative span into invalid ARIA
(`aria-valuemin > aria-valuemax`) or a poisoned `--lq-gauge-fraction`, the
bounds are normalized before ARIA and geometry are derived: `lo = min(min,
max)`, `hi = max(min, max)`. `aria-valuemin`/`aria-valuemax` report the sorted
`lo`/`hi` (so `aria-valuemin ≤ aria-valuemax` always holds), `value` is clamped
into `[lo, hi]`, and `fraction` is computed from the sorted pair — staying
finite and in `[0, 1]`. This is the resolved behaviour for the previously
undocumented `min > max` case (audit §7 B-finding).

For extreme opposite-sign finite endpoints whose subtraction overflows,
fraction normalization halves the operands before subtracting. Ordinary finite
spans retain the existing arithmetic. Endpoints remain exactly 0 and 1, zero
spans remain 0, and nonfinite prop coercion is unchanged. ARIA continues to
report the clamped numeric value rather than the normalized fraction.

## Sizes

**Not sizable.** `GaugeProps extends TintableControlProps<HTMLDivElement>`
(ADR-0023) — non-sizable; does **not** extend `SizedControlProps` (charter
§7 conforms), so no `size` axis. The `<HTMLDivElement>` parameter narrows the
inherited `ref` to the concrete `role="meter"` root `<div>` Gauge renders
(charter §4) — every `variant` shares the same root element, so one concrete
type covers all four styles. The demo exercises no `SizeSweep`; SwiftUI's
`controlSize` is undemonstrated for `Gauge` (no reference render at a second
size), so no `GaugeSize` type or `SIZE_SCALE` mapping is authored
(ADR-0018/0020). Gauge has no interactive hit target of its own to clamp — it
is not focusable (see Accessibility) — so `--lq-hit-target-touch` does not
apply to it directly.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). Gauge has no `defaultValue`, no
  `onChange`, and no internal value state — a single required `value: number` prop
  is fully owned by the consumer with nothing to change back. This is the
  ADR-0017 read: the controlled triad reconciles a widget's *self-driven*
  state with a parent's; Gauge has no self-driven state, so it collapses to a
  one-way display prop. The `controlled_props` checker does not fire (no
  `checked`/`value`+`onChange` pair is asserted on a non-interactive display).
- **Pointer / keyboard / drag:** none. Gauge is not actionable — no gesture,
  no `tabindex`, no keys do anything (confirmed: the demo's four rows and 13
  tint rings are all constant-`value` renders, no `Stateful` wrapper).
- **Motion** (inferred — HIG intent, not render-derived; `styles--top.png` and
  `tint-palette--gray.png` are static, no live `value` change was capturable):
  a `value`/`min`/`max` change should animate the moving element (fill
  width, arc sweep, or tick position) via a brief settle transition —
  `var(--lq-duration-standard)` / `var(--lq-easing-standard)` — rather than
  jumping instantly. Under `prefers-reduced-motion: reduce` the transition
  duration drops to `0s` (snap to the final value), mirroring
  ProgressIndicator's fill-width precedent. No JS layout animation — pure CSS
  `transition` on `width` / `stroke-dashoffset` / `transform`.

## Accessibility


### Consumer-owned text contract
A string currentValueLabel or explicit aria-valuetext is required. Rich/numeric value labels need aria-valuetext. The forced-colors fallback displays that consumer text without formatting a numeric range.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **WAI-ARIA meter pattern** (WAI-ARIA 1.2 §6.6.16): `role="meter"` — "a
  graphical display of a numeric value within a defined range." Meter is
  correct over `progressbar`/`slider` because Gauge represents a *steady-state*
  level (speed, load, BPM), not task completion and not a user-adjustable
  input.
- **Required properties:** `aria-valuenow` (current, clamped value),
  `aria-valuemin` (= `min`), `aria-valuemax` (= `max`).
- **`aria-valuetext`:** set from `currentValueLabel`'s rendered text when
  supplied (recommended — mirrors the demo a11y read-back, e.g. `"68%"`,
  `"120"`), so AT announces the formatted value rather than a bare number.
- **Accessible name:** from the required `label` prop, via
  `aria-labelledby` (preferred, when `label` renders visible text with an
  `id`) or `aria-label`. The demo a11y tree validates the composed contract:
  `"Speed" val=68%`, `"CPU" val=68%`, `"Load, 68%" val=68%`, `"BPM, 120"
  val=55%` (120/220) — label text and current value are read together.
- **Decorative/empty labels (Tint palette obligation):** the Tint palette
  story supplies an empty visual `label` (`Text("")`) purely to demo the tint
  sweep. A meter with no accessible name is a11y noise (13 nameless "meter"
  announcements). Gauge does **not** synthesize a name from `tint` or
  `variant` — a caller passing a visually-empty `label` **must** supply an
  explicit `aria-label` (e.g. the tint's name, "Red", "Orange", …) so each
  ring remains independently identifiable to AT. This is the spec's resolved
  position on the open question the reference left ambiguous.
- **Keyboard map:** none. Meter is not focusable/operable — no `tabindex`, no
  keys, consistent with the W3C meter pattern's "Keyboard Interaction: Not
  applicable."
- **Focus order:** excluded from the tab sequence entirely.
- **Color-only (ADR-0019):** the value is conveyed by fill extent / tick
  position + `aria-valuenow`/`aria-valuetext`, never by colour alone; `tint`
  is decorative only on the two capacity styles. The `-ic` increased-contrast
  palette is automatic via the token cascade (`data-glass-contrast`); the
  component references only base tokens.
- **Contrast:** follows Apple system-colour pairings; per ADR-0005 the e2e
  axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning,
  never a failure.

### SSR, preferences, and expanded labels

- The sanitized finite fraction is serialized as the root's
  `--lq-gauge-fraction` input (ADR-0003's exact Gauge runtime-data exception).
  The linear fill, circular sweep and markers therefore paint the supplied
  reading before hydration; the linear `StatusBar` is used only for its shared
  track anatomy and consumes Gauge's fraction directly.
- `aria-valuetext` is an optional public string override, taking precedence
  over a plain string/number `currentValueLabel`. Rich value content uses this
  explicit override; Gauge does not extract text from arbitrary React nodes.
- `IncreaseContrast` passes its resolved `data-glass-contrast` hook to the root
  without introducing a glass surface. Nested `off` cancels app-level forcing;
  the OS increased-contrast media query remains independent.
- Circular capacity uses one registered numeric fraction transition for both
  the gradient sweep and cap. Reduced motion disables the root transition and
  the cap; they cannot animate independently.
- The capacity ring sizes to its primary label, with token-based stroke inset
  and wrapping at the available width. When enlarged content cannot fit a
  square ring, its label becomes a separate caption below the graphic. A
  ResizeObserver updates this layout and disconnects on variant change or
  unmount; SSR uses the safe external-caption layout before enhancement.
  Its diameter token is the minimum, not a clipping box. Circular minimum/maximum captions use independent wrapping
  columns below the arc rather than sharing the narrow open gap.
- Forced colors uses a visible textual reading plus numeric bounds in place
  of background graphics, preserving the data when the browser removes fills
  and gradients. This alternate presentation is decorative to AT because the
  meter's existing ARIA value/range remain authoritative.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via `data-gauge-style`
attribute selectors, never inline `style` (except the value-driven `fraction`
custom property itself, which is a computed geometry input, not a styling
literal).

### Spacing / geometry

- `--lq-gauge-pad` — the single padding token feeding both axes of the root
  container (ADR-0026 `padding_symmetry`), composed from `--lq-space-*`.
- `--lq-gauge-bar-h` — `linearCapacity` bar height (fixed, single value).
- `--lq-gauge-ring-d` — minimum capacity-ring diameter and accessory arc diameter.
- `--lq-gauge-ring-stroke` — ring/arc stroke width (both circular styles).
- `--lq-gauge-ring-sweep` — the `accessoryCircularCapacity` sweep angle —
  **360° (full donut, no gap)**, the shipped geometry (`styles.css:5284`); a
  component-local fixed geometry constant (non-spatial, like
  ProgressIndicator's spinner period token), not composed from
  `--lq-space-*`.
- `--lq-gauge-arc-sweep` — the `accessoryCircular` (bounded) sweep angle —
  **~230°**, the shipped geometry (`styles.css:5285`), same fixed-constant
  treatment.
- `--lq-gauge-tick-d` — the accessory-style tick marker diameter.
- `--lq-gauge-line-h` — `accessoryLinear` track line thickness.
- `--lq-radius-pill` — `linearCapacity` bar end-cap radius.

### Colour

- **`linearCapacity` fill (default, untinted):** `--lq-color-accent`
  (system blue) — visually stable across schemes in the reference
  (`styles--top.png` light vs dark), resolved the same way as every other
  tint via `light-dark(var(--lq-color-system-blue-default-light),
  var(--lq-color-system-blue-default-dark))` (ADR-0024); the near-identical
  light/dark blue values are why the render reads "stable."
- **`linearCapacity` / `accessoryCircularCapacity` fill (tinted):**
  `data-tint="<color>"` → `--lq-color-system-<color>-default-{light,dark}`
  (ADR-0024), the Toggle-established `data-tint` axis.
- **`linearCapacity` track:** `--lq-color-separator` — neutral groove,
  scheme-aware (light neutral grey / dark neutral grey, `styles--top.png`).
- **`accessoryCircularCapacity` / `accessoryLinear` / `accessoryCircular` fill
  or tick (untinted):** `--lq-color-label-primary` — monochrome, inverts
  black↔white light/dark (`styles--top.png`).
- **Accessory track (all three accessory/marker styles):**
  `--lq-color-label-secondary` at low opacity — faint primary groove.
- **Tint ring track (`accessoryCircularCapacity`, tinted):** a low-alpha tint
  token — very light tint in light mode, dark desaturated tint in dark mode
  (`tint-palette--gray.png`). Ships as a **solid** low-alpha fill, not
  Apple's built-in desaturated→saturated arc gradient (see Out of scope).
- **Label text:** `Text` primitive tokens. The `variant="footnote"`/`"body"`
  `color="secondary"` treatment belongs to the **Storybook row caption**
  (story-kit's `<Caption>` element, e.g. "linearCapacity" under each Styles
  row) — it is never rendered by Gauge itself; the prior wording
  misattributed it to Gauge's `label`. Gauge's own treatments: `label` →
  `variant="body"` (`accessoryLinear`/`accessoryCircular`, visually-hidden)
  or `variant="title2"` (`accessoryCircularCapacity` ring label), both
  `color="primary"`; `currentValueLabel` → `color="primary"` (`weight`
  inherits the `Text` default; `accessoryCircular`/`accessoryCircularCapacity`
  use `variant="title2"`); `minimumValueLabel`/`maximumValueLabel` at
  `variant="caption"` `color="primary"`.
- **`-ic` increased contrast** (ADR-0019/ADR-0024) is colour-only and
  automatic via the token cascade — every colour token referenced here has an
  `-ic` sibling; the component does nothing extra.

### Motion

- `--lq-duration-standard` / `--lq-easing-standard` — the inferred
  value-change settle transition on the moving element (see Interaction).

### Glass

Gauge references **no** `var(--lq-glass-*)` tokens — it renders no glass
material of its own (confirmed material-less, `styles--top.png` both
themes). `useGlass()` is called only to satisfy the obligatory-glass contract
(ADR-0012 D3), never to apply `lq-glass`. Any token gap is closed by adding a
semantic token to `@liquidify/tokens` and amending this section — never by
inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both light
and dark schemes are required (both cited above for every colour token).
Gauge carries no component-owned interactive platform delta (it is not
focusable, has no touch hit-target of its own to clamp) — the only platform
axis exercised is typography/colour scheme, resolved uniformly via
`light-dark()`.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT the `variant` prop.
The matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `Gauge`: https://developer.apple.com/documentation/swiftui/gauge
- SwiftUI `GaugeStyle`: https://developer.apple.com/documentation/swiftui/gaugestyle
- No dedicated Apple HIG page exists for gauges (unlike Progress Indicators /
  Sliders); design intent is distilled from the SwiftUI API docs (ADR-0005),
  the same posture EmptyState takes for `ContentUnavailableView`.

Initial Playwright coverage captures the four `Styles` rows (light + dark) on
Chromium across the five viewport widths as full-viewport screenshots. Full
(`variant` × tint × viewport) matrix coverage, including the 13-ring Tint
palette sweep, is a v0.1 follow-up (LQ-tbd), consistent with the rest of the
catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the four
   `Styles` rows (light + dark) are captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio`
   ≤ 0.005. Full `variant` × tint matrix coverage (incl. the 13-ring Tint
   palette sweep) is the v0.1 follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on
   the diff returns no Major+ findings, or each is annotated `won't-fix` with
   an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `restricted_colors.py`,
   `size_sized_controls_only.py`, `padding_symmetry.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green. (`GaugeProps extends
   TintableControlProps<HTMLDivElement>`; no `material`/`perf`/`size` props;
   `tint?: LiquidTintValue`; `useGlass()` called without ever applying
   `lq-glass`.)
7. `role="meter"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax` is
   present on every `variant`, and the root carries no `tabindex` —
   verified by a unit test.
8. Out-of-range `value` (`< min` or `> max`) renders clamped (`clamped-low` /
   `clamped-high`) and reports the clamped bound, not the raw prop, on
   `aria-valuenow` — verified by a unit test (States).
9. An inverted range (`min > max`) is normalized before ARIA + geometry are
   derived — `aria-valuemin ≤ aria-valuemax` always holds and
   `--lq-gauge-fraction` stays finite in `[0, 1]` — verified by a unit test
   (States).
10. `ref` forwards to the `role="meter"` root `<div>` typed `HTMLDivElement`
    (charter §4) — verified by a unit test (ref).

## Out of scope

- **`.automatic`, `.circular`, `.linear`, `.accessoryLinearCapacity` styles**
  — SwiftUI ships these four additional `GaugeStyle` members; none has a live
  demo render, so none ships in v1 `variant` (extrapolation would invent
  un-cited geometry). Candidates for a v0.1 addition once captured.
- **Gradient tint (`.tint(Gradient(...))`)** — not authored in the demo;
  `tint` accepts only a single `LiquidColor` in v1.
- **Built-in arc desaturation gradient** — the Tint palette rings show
  Apple's default `.accessoryCircularCapacity` desaturated→saturated arc
  gradient; v1 ships a **solid** tint fill instead (see Tokens). Revisit with
  a design call once a canonical gradient token exists.
- **`markedValueLabels:`** — SwiftUI's tick-mark annotation API; not
  exercised by the demo, omitted from v1.
- **Value formatting helpers** — `Text(value, format: .percent…)` is the
  caller's responsibility inside `currentValueLabel`'s content; Gauge exposes
  no formatting prop.
- **`size` axis** — non-sizable; no `controlSize` reference render exists
  (ADR-0018).
- **`asChild` / Slot composition** — omitted: Gauge's DOM shape varies by
  `variant` and carries no single mergeable root semantics (ADR-0016
  applies `asChild` "where meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011); the settle transition is a
  CSS `transition`, no shader.
- **Vertical orientation** — all four styles are horizontal/radial as
  captured; no vertical bar variant in v1.

---

**Spec sign-off:** Juan Chavez · 2026-07-06 · LQ-tbd
