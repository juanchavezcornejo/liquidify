# Slider

A horizontal value selector rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Slider(value:in:step:)`.

## Purpose

A user-draggable control for choosing a single number within a bounded
range — the canonical glass slider. There is **no glass container box**:
the slider is just a thin **track** (a neutral groove line), a tinted
**minimum-track fill** (left of the thumb), and a **thumb**. The minimum
track reads as a `LiquidColor`-tinted bar (app accent by default); the
maximum track reads as a neutral grey groove; the thumb is a white pill at
rest and a glassy magnifier while pressed. The value is read by thumb
position and fill width, never by colour alone (ADR-0019).

The signature behaviour is the liquid-lens thumb: at rest the opaque white
pill sits **fully within** the track; on press it grows into a translucent
glass magnifier (the same pill→lens geometry Toggle ships) that follows the
pointer 1:1 while the tinted fill tracks it in lockstep, then contracts back
opaque on release. While glassy the magnifier **may extend past the bar
end**; at rest it is clamped back inside.

Slider draws its accent from the restricted `LiquidColor` palette (ADR-0024)
via the `data-tint` CSS axis; the default is `"accent"`, matching prominent
buttons and following the app-configurable accent color.

## Anatomy

The slider is **not** a glass surface box — the previous `useGlass` track
surface is removed. There is no frosted container; the control is three
plain primitives layered on a focusable root.

DOM root is a focusable `<div role="slider" tabindex>` — *not* a native
`<input type="range">`, which would forfeit the glass magnifier thumb and
the lens-coupled fill. The root is the geometry/measurement basis and the
event target only; it draws no glass material of its own. It carries
`aria-valuenow` / `aria-valuemin` / `aria-valuemax`,
`aria-orientation="horizontal"`, an optional `aria-valuetext`, and a
required accessible name (`aria-label` / `aria-labelledby`).

The public `ref` is `Ref<HTMLDivElement>` (charter §4 rules 1–2) and
targets this `role="slider"` root — the geometry/measurement basis and the
single forwarded node. There are **no** secondary refs; the inner track and
thumb are internal.

Inside the root, three children:

1. **Track (neutral rail)** — the maximum-track groove: a thin neutral
   line. For the `bounds` variant the track is *shortened* to seat the
   flanking icons (see Variants).
2. **Accent fill** — the minimum track; its `width: var(--lq-lens-x)` is
   driven directly by the smoothed lens position, never by raw pointer
   samples. Tinted via `data-tint` (default accent).
3. **Thumb** — one `GlassPrimitive material="clear" perf="high"` wrapping
   one `aria-hidden` opaque white "coat" pill whose opacity is
   `calc(1 - var(--lq-lens-progress))`, so the pill reads solid at rest and
   reveals the glass magnifier mid-press (identical to Toggle's coat). The
   thumb is the **only** glass element in the component.

The lens is bound to the **track, not the thumb**: because `--lq-lens-*`
custom properties inherit, the thumb transform, the thumb clamp, and the
fill width all read the same smoothed `--lq-lens-x`/`--lq-lens-progress` and
can never desync. No nested interactive elements; no native range input.

For the `bounds` variant the root also renders a leading `minLabel` slot and
a trailing `maxLabel` slot (the SwiftUI `minimumValueLabel` /
`maximumValueLabel` analogue) — each a `<Icon>` / `ReactNode` flanking the
shortened track (see Variants). A string/number bound is routed through the
`Text` primitive (`variant="footnote"`, `color="secondary"`); the `.lq-slider-bound`
box stays the icon-sized layout host and an `<Icon>` bound passes through it
unwrapped (ADR-0028).

Storybook page (the existing `Controls/Slider` page is the visual base) —
these are the locked **StorySections** (each title is drawn from the
`STORY_SECTION_VOCAB`), every section rendered light + dark. The owner's
four axes map onto the sanctioned vocabulary as follows:

| StorySection      | Owner axis        | Shows                                                       |
|-------------------|-------------------|------------------------------------------------------------|
| States & Content  | States            | **rest** and **disabled** side by side (one States section only). Disabled = dimmed fill + **grey** thumb, like Toggle. |
| Styles            | Variants          | `plain` (continuous, full-width), `stepped` (discrete via `step`, showing the step count), and `bounds` (start/end volume icons flanking a shortened track). |
| Tint palette      | Tint palette      | the accent fill across the thirteen `LiquidColor` tints.    |
| Controlled        | States            | a live, controlled track — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed percentage (LQ-audit-phase-5 gap-closure; reinstated as its own scoped section, distinct from the earlier mixed-in interaction demo dropped below). |

The previous duplicated "States & Content" / "Sizes" / "Layout" sections
and the earlier live interaction-demo section (which mixed a controlled
example into the States section rather than owning its own) are dropped:
the static "States & Content" section stays exactly **one** section, and
there is no Sizes section (Slider is not sizable — see Sizes). The
`Controlled` section above is a distinct, single-purpose story added later.

## Variants

`variant?: "plain" | "stepped" | "bounds"`, default `"plain"`. Resolved via
the `data-variant` attribute selector in CSS (the SwiftUI init-form family,
mapped to one prop). The orthogonal `tint` axis recolours the fill; it is
not a variant.

| Variant   | Trigger             | Behaviour                                                                 |
|-----------|---------------------|--------------------------------------------------------------------------|
| `plain`   | default             | Continuous, full-width track; value moves freely. The web analogue of `Slider(value:in:)`. |
| `stepped` | `variant="stepped"` | Discrete: the value **snaps** to the nearest `step` increment, and the keyboard increment is `step`. Requires a positive `step` prop; the step **count** (`(max − min) / step`) is surfaced in stories / `aria-valuetext`. The analogue of `Slider(value:in:step:)`. |
| `bounds`  | `variant="bounds"`  | The track is **shortened** to seat a leading `minLabel` and a trailing `maxLabel` (`<Icon>` / `ReactNode`) flanking the bar. The analogue of `Slider(value:in:minimumValueLabel:maximumValueLabel:)`. The bounds glyphs are decorative (`aria-hidden`); the accessible name still comes from `aria-label`/`aria-labelledby`. |

There are **no drawn tick marks** for `stepped` in v1 (the snap is on the
committed value + keyboard step only); discrete notches are deferred (see
Out of scope). The thumb is fixed to `material="clear"` so its glass
magnifier reads through the coat; `material` is *not* a consumer prop
(Slider extends `ControlProps`, ADR-0023).

### SwiftUI → React prop map

| SwiftUI `Slider` | React `<Slider>` | Notes |
|------------------|------------------|-------|
| `value: Binding<V>` | `value` (controlled) / `defaultValue` (uncontrolled seed) | The controlled-value triad (ADR-0015); a `Binding` splits into the controlled `value` + `onChange`, or the uncontrolled `defaultValue`. |
| `in: ClosedRange<V>` | `min` / `max` | The closed range's bounds (defaults `0` / `1`). |
| `step: V.Stride` | `step` (+ `variant="stepped"`) | Snap increment; presence of a positive `step` drives the `stepped` variant. |
| `label: () -> Label` | accessible label (`aria-label` / `aria-labelledby`) | SwiftUI's label is the accessible name; Slider renders no visible label text of its own. |
| `minimumValueLabel: () -> ValueLabel` | `minLabel` | Leading bound label for `variant="bounds"`; an `<Icon>` / `ReactNode`. A string/number renders through the `Text` primitive (`variant="footnote"`, `color="secondary"`); an `<Icon>`/element passes through unwrapped (ADR-0028). |
| `maximumValueLabel: () -> ValueLabel` | `maxLabel` | Trailing bound label for `variant="bounds"`; an `<Icon>` / `ReactNode` (same `Text` routing as `minLabel`). |
| `.font(_:)` / `.foregroundStyle(_:)` on the bounds | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography override forwarded to the internal `Text` of both bound labels (token-backed axes only; ADR-0028). Applies only to string/number bounds. |
| `onEditingChanged: (Bool) -> Void` | `onChange(next: number)` + optional `onEditingChanged?(editing: boolean)` | `onChange` fires the next clamped/snapped value on every move; `onEditingChanged` (optional) fires `true` on press / drag start and `false` on release, mirroring SwiftUI exactly. |

The advanced 26-era SwiftUI forms (`neutralValue`, `enabledBounds`,
`currentValueLabel`, `ticks`/`tick`) are out of scope for v1.

### `<Icon>` companion component (new)

The `bounds` variant needs glyphs, so this spec introduces a **new minimal
`<Icon name="…" />` component** at
`packages/@liquidify/react/src/components/icon/`. It is a **presentational**
component: `IconProps extends PresentationalProps` (ADR-0023 — the only base
permitted to set `material`/`perf`; an icon is a glass-eligible surface, not
an interactive control).

| Prop | Type | Purpose |
|------|------|---------|
| `name` | `string` (a small named set, e.g. `"volume"` / `"volume-high"`) | Selects which glyph to render. |
| `tint` | `LiquidColor` (inherited from `LiquidBaseProps`) | Accent of the glyph. |
| `className` / `ref` / `asChild` | inherited | Standard surface seam. |
| `material` / `perf` | inherited from `PresentationalProps` | The glass-material knob (icons may render on glass). |

For v1 `<Icon>` renders a **placeholder SVG** — a basic square / glyph keyed
by `name` (a `<rect>` for unknown names) — with a `// TODO: real icon set`
marker. It carries `role="img"` + `aria-label` when standalone, or
`aria-hidden` when purely decorative (as in the bounds flanks). No raw px or
colour literals — sizing/stroke are `var(--lq-*)` tokens (ADR-0003/0025),
`currentColor`/`data-tint`-resolved fill.

The slider's `minLabel` / `maxLabel` props accept any `<Icon>` / `ReactNode`,
so a consumer can pass a custom node; the stories pass `<Icon name="volume" />`
and `<Icon name="volume-high" />` (the reference's start/end volume icons).

## States

| State        | Behaviour                                                      |
|--------------|---------------------------------------------------------------|
| `idle`       | Opaque white pill thumb at value, fully **within** the track (inset, cannot pass the bar end); tinted minimum-track fill, grey groove. `data-state="idle"`. |
| `dragging`   | Thumb grows to the translucent glass magnifier (`grab`); coat fades; fill tracks the lens; the magnifier **may extend past the bar end** while glassy. `data-state="dragging"`. |
| `focused`    | `:focus-visible` ring; visible only on keyboard.              |
| `disabled`   | Fill **dimmed** + thumb **greyed** (like Toggle's disabled); `pointer-events: none`; `data-disabled`; removed from tab order. |

State is derived from the resolved `value` (controlled or internal), the
`disabled` prop (`data-disabled` + `aria-disabled`), and runtime
(`:focus-visible`, the in-flight lens drives `data-state`). The value is
conveyed by thumb **position** + fill **width**, not colour (ADR-0019).
Disabled mirrors Toggle exactly: the fill loses saturation/opacity and the
thumb coat resolves to a neutral grey rather than white.

## Sizes

**Slider is not sizable.** `SliderProps extends TintableControlProps<HTMLDivElement>`
(NOT `SizedControlProps`, ADR-0023): there is **no `size` prop and no
`SliderSize` type** — the previous `Extract<Size, "small" | "regular">`
axis is removed entirely. Apple ships a single slider geometry, so Slider
has one fixed track/thumb geometry, resolved from component-local
`var(--lq-*)` tokens (never inline px, ADR-0003/0025). The
`size_sized_controls_only` checker is satisfied because the base is a
tint-only control base, which carries no `size`. The `<HTMLDivElement>`
type argument (charter §4) narrows the forwarded `ref` to the concrete
`role="slider"` root instead of the widened `Ref<HTMLElement>` default.

The thumb reuses **Toggle's exact pill + magnifier geometry** — the rest
pill is the same box as `--lq-toggle-thumb-w`/`-thumb-h` and the pressed
magnifier the same `--lq-toggle-lens-w`/`-lens-h`, lifted into shared thumb
tokens (see Tokens) so the two controls' knobs are identical at rest and at
full lens. On coarse pointers the rendered hit target clamps up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`, so
the thin track never falls below the touch floor.

## Interaction

- **controlled: yes.** VALUE-bearing controlled triad (ADR-0015):
  numeric `value` (controlled), `defaultValue` (uncontrolled seed, default
  `min`), `onChange(next: number)`. Passing `value` switches to controlled;
  otherwise `defaultValue ?? min` seeds internal state. `onChange` always
  fires with the next clamped/snapped number. Optional
  `onEditingChanged?(editing: boolean)` fires `true` on press / drag start
  and `false` on release (the SwiftUI `onEditingChanged` analogue).
- **Value model:** `min` (default `0`), `max` (default `1`), `step`
  (default `0`; a positive value + `variant="stepped"` snaps). Internal
  reasoning is a 0..1 track fraction: `fraction = (value - min) /
  (max - min)`; `value = min + fraction * (max - min)`; when stepped, snap
  to `min + round((raw - min) / step) * step`, clamped to `[min, max]`.
  `value` and `defaultValue` clamp into range. The track width is measured
  at runtime (`getBoundingClientRect`), so `--lq-lens-x` (px) and the fill
  width share one basis without re-encoding px in JS. **Continuous
  precision:** continuous (`step=0`) commits are quantised to a finite
  precision derived from the range span before they reach
  `onChange` / `aria-valuenow`, so a value never carries floating-point
  noise (e.g. `0.30000000000000004` is emitted as `0.3`); stepped commits
  already snap to `step`. **Bound-update re-clamp:** when `min` / `max` /
  `step` change while a value is held, the stored value is re-clamped and
  committed into the new range — shrinking the range **commits** the clamp
  (an uncontrolled slider fires `onChange` with the clamped value), so a
  later re-expansion of the bounds does **not** resurrect a stale
  pre-clamp value; `value` / `aria-valuenow` stay at the clamped value.
- **Clamp (rest vs. glassy):** the thumb's allowed travel depends on the
  lens-progress state. At **rest** (`--lq-lens-progress` ≈ 0, not glassy)
  the thumb is clamped so its full pill stays **inside** the track bounds —
  its centre is inset by half the pill width from each end, and it can never
  visually pass the bar end. While **glassy** (`--lq-lens-progress` > 0,
  pressed / dragging, magnifier active) the clamp **relaxes**: the magnifier
  centre may reach the bar end and the grown lens **may extend past** the
  track limit (matching `slider glass thumb.png` / `slider finish bound.png`,
  where the pressed magnifier bulges beyond the end). The clamp is a pure
  CSS interpolation off `--lq-lens-progress` between the rest inset and the
  glassy (zero-inset / overhang-allowed) bound — no JS layout animation.
- **Pointer drag** → `onPointerDown` captures the pointer + `lens.grab()` +
  maps `clientX` to the value + `onEditingChanged?(true)`; guarded
  `onPointerMove` (`e.buttons > 0`) calls `lens.moveTo(px, { follow: true })`
  so the magnifier tracks the finger; `onPointerUp` / `onPointerCancel` call
  `lens.release()` + `onEditingChanged?(false)`. The fill width tracks
  `--lq-lens-x` 1:1 (instant, no spring). The pointer-to-value mapping
  resolves against the **effective document direction** (the nearest
  `[dir]` ancestor, else `<html dir>`): under `dir="rtl"` the track axis
  mirrors — the **left** edge maps to `max` and the leading (right) edge to
  `min`, so a reading-forward (leftward) drag raises the value — reusing the
  shared `resolveDirection` RTL convention (`shared/direction.ts`, the same
  reader `positioning.ts` uses for logical `start`/`end`).
- **Balanced editing signal + keyboard dedup:** `onEditingChanged(false)`
  is **guaranteed** on unmount/teardown if a gesture was in flight (so the
  begin/end pair is always balanced, matching SwiftUI). Keyboard commits
  share the pointer commit's cross-mode `lastEmitted` dedup, so a held key
  at a bound — or against a controlled parent that rejects the request —
  fires `onChange` at most **once per distinct value** rather than on every
  key-repeat tick.
- **Keyboard** (ARIA-APG slider, ADR-0017): `→`/`↑` increment, `←`/`↓`
  decrement by `step` (or 1% of range when `plain`/continuous); `Home` →
  `min`, `End` → `max`; `PageUp`/`PageDown` → ±10% continuously or
  a whole-step page increment of at least two steps when stepped. Each keypress
  `preventDefault`s, commits the clamped/snapped value, and `lens.moveTo(px)`
  (spring, no `follow`) animates the thumb to the new position.
- **Touch:** 44pt minimum hit target.
- **Disabled:** not focusable (`tabIndex={-1}`); `pointer-events: none`;
  dimmed fill + grey thumb. Every pointer and key handler hard-suppresses
  when `disabled` — including `onPointerMove`, so a slider disabled
  mid-gesture commits no stray moves (charter §3 Shape-W "every handler").
  Toggling `disabled` **true** while the root is focused **blurs** it, so
  focus leaves the control alongside its removal from the tab order.
- **Motion:** reuse the lab `useLiquidLens` on the **track** (shape
  `"pill"`) verbatim — press grows the thumb into a translucent magnifier,
  drag follows the pointer, the fill tracks the lens 1:1, release contracts
  opaque and re-clamps inside the track. ~150–250ms spring (response ≈ 0.30,
  damping ≈ 0.7). No JS layout animation — geometry is pure CSS off
  `--lq-lens-progress` / `--lq-lens-x`. `prefers-reduced-motion: reduce` is
  honoured by the engine idle mode (snap, no grow); no component work.

### Value geometry and form ownership

The resolved numeric value seeds a normalized CSS fraction during server
rendering. Before hydration, the thumb and fill already represent that value.
After hydration, track resize recalculates the pixel position without emitting
`onChange`. A controlled request can animate during interaction, but pointer
termination and keyboard-burst completion settle on the current parent value,
including when the parent rejects the request.

Page Up/Down use 10% of the range for continuous input. With a positive step,
that distance rounds upward to whole steps, with a minimum of two steps, then
clamps and quantizes using the ordinary value rules. This clarifies the former
coarse-step no-op behavior without changing the numeric callback API.

OS/app increased contrast uses the respective light/dark increased-contrast
palette tokens, including the rail and visible thumb boundary. Forced colors
uses the system palette and preserves the visible enabled control and position.
Nested contrast on/off/auto scopes retain their existing ownership rules.

Slider is a div-based numeric control, not a native successful form control.
It exposes no name, form, required, readOnly or automatic native reset contract.
An application submitting FormData owns a hidden input synchronized with a
controlled Slider and an onReset handler restoring its controlled seed. Use
onChange or an explicit Save action for persistence: onEditingChanged describes
pointer editing, not keyboard edits. Slider does not support asChild.

## Accessibility


### Consumer-owned text contract
The custom control root requires aria-label or aria-labelledby.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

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
  `aria-labelledby`. The control renders no text of its own; the `bounds`
  glyphs (`minLabel`/`maxLabel`) are decorative (`aria-hidden`) and do not
  supply the name.
- **RTL:** pointer-to-value mapping resolves against the effective document
  direction, so under `dir="rtl"` the axis mirrors — the **left** edge maps
  to `max` and a reading-forward (leftward) drag raises the value, matching
  the platform RTL slider. The keyboard arrows keep their APG physical
  meaning.
- **Disabled:** since the root is a `<div role="slider">` (no native
  `disabled`), disabled state uses `aria-disabled` + a `data-disabled`
  styling hook + `pointer-events: none`, and removes the root from tab
  order (`tabIndex={-1}`). Every pointer/key handler additionally
  hard-returns when `disabled` (Shape-W every-handler suppression,
  including `onPointerMove`), and disabling a focused slider **blurs** the
  root so focus does not linger on a control that has left the tab order.
- **Color-only** (ADR-0019): the value is conveyed by thumb *position* and
  fill *width*, not colour alone — satisfied by construction. The `-ic`
  increased-contrast palette is automatic via the token cascade
  (`data-glass-contrast`); the component references only base tokens
  (ADR-0024 — no hand-named `-ic` colour).
- **Focus ring** meets WCAG 2.2 SC 2.4.13 on `:focus-visible` as the
  two-stop box-shadow stack: a 2px halo of `--lq-color-bg-primary`
  immediately around the control, then a 2px ring of `--lq-color-accent`
  outside it. The accent ring follows the `tint` axis.
- **Contrast** (default accent fill vs. content) follows Apple HIG
  system-colour pairings; per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no
raw px or colour literals, and no absolute unit (`px`/`pt`/`em`/`cm`/`mm`/
`pc`/`in`) anywhere in component source (ADR-0003 / ADR-0025). Resolution is
via `data-*` attribute selectors in the shared component CSS, not inline
`style` (only the engine's lens custom-prop carve-out via `GlassPrimitive`
is allowed inline).

- **Minimum track (fill) — default tint = app accent:**
  `var(--lq-color-accent)` via `tint="accent"`, matching prominent buttons.
  Explicit named tints override the fill and focus ring through the shared
  `data-tint` axis (`system-<tint>-default-{light,dark}`).
- **Maximum track (groove):** neutral systemFill — translucent grey
  (`--lq-color-separator` / `--lq-color-action-secondary`, ≈ `#DFDFDF` /
  `#3D3D3D`).
- **Thumb glass (shared with Toggle):** `GlassPrimitive material="clear"`;
  the rest knob is the white coat = `--lq-color-bg-primary` + ambient shadow
  (`--lq-shadow-ambient-*`). The pill + magnifier geometry is **shared thumb
  tokens** promoted from Toggle's `--lq-toggle-{thumb,lens}-*`:
  `--lq-thumb-pill-w` / `--lq-thumb-pill-h` (rest pill) and
  `--lq-thumb-lens-w` / `--lq-thumb-lens-h` (full magnifier), with Toggle's
  values as the canonical source so the two controls are pixel-identical at
  rest and at full lens. Disabled greys the thumb and dims the fill.
- **Track / thumb radius:** `--lq-radius-pill`.
- **Geometry:** component-local custom props
  (`--lq-slider-track-w`, `-track-h`, the shared `--lq-thumb-*`,
  `--lq-slider-lens-clamp-rest` / `-lens-clamp-glassy` for the rest-vs-glassy
  thumb inset), composed from `--lq-space-*`; `--lq-hit-target-touch` (44pt
  clamp). The `bounds` variant adds `--lq-slider-bounds-gap` (icon↔track gap)
  and shortens the track to seat the flanking icons.
- **Clamp tokens:** the rest inset (`--lq-slider-lens-clamp-rest`, half a
  pill width) and the glassy overhang (`--lq-slider-lens-clamp-glassy`, 0 /
  overhang) are interpolated by `--lq-lens-progress` in CSS, so the thumb
  stays inside at rest and may overhang while glassy (Interaction §Clamp).
- **Motion:** the lens custom props (`--lq-lens-progress`, `--lq-lens-x`,
  `--lq-lens-stretch`) are owned/written by the glass engine
  (`useLiquidLens`); CSS only consumes them.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and
  handled by the token cascade — every colour token has an `-ic` sibling
  (`system-blue-ic-*`, `separator-ic`, …) and the component does nothing; it
  never hand-names an `-ic` colour.

There is **no four-layer glass surface** on the slider (the glass container
is removed): the only glass in the component is the thumb's `GlassPrimitive`,
which owns `--lq-glass-*` through the engine. Slider never references glass
surface tokens directly. Any token gap is closed by adding a semantic token
to `@liquidify/tokens` and amending this section — never by inlining a raw
value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the
platform token values and the 44pt touch clamp follow the iOS overrides;
both light and dark schemes are required).

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (Slider
has none). The component renders at its single fixed geometry inside each
viewport; the matrix asserts every (platform, viewport) cell is visited by
the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default-plain slider (rest at a mid
value, light + dark) across the five viewports on Chromium per scheme;
device-emulated `ios`/`ipados` projects and variant×tint×value
parametrisation are a v0.1 follow-up (LQ-tbd), consistent with Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-plain slider (rest at a mid value, light + dark) is captured
   on Chromium across the 5 viewport widths as full-viewport screenshots,
   with `maxDiffPixelRatio` ≤ 0.005. Full (platform × variant × tint ×
   value) matrix coverage is the v0.1 follow-up (LQ-tbd), not required for
   this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on
   the diff returns no Major+ findings, or each is annotated `won't-fix`
   with an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green
   (Slider extends `TintableControlProps<HTMLDivElement>`, declares no
   `material`/`perf`/`size`, types `tint` as `LiquidTintValue`, and forwards
   `ref` as `Ref<HTMLDivElement>` to the `role="slider"` root).

## Out of scope

- **`size` axis** — removed entirely; Slider extends `ControlProps`, not
  `SizedControlProps` (ADR-0023). Apple ships a single slider geometry.
- **Glass container surface** — removed; the slider is a track + fill +
  thumb, and only the thumb is glass (a `GlassPrimitive`). No `useGlass`
  surface box.
- **Discrete tick marks** — `stepped` snaps the committed value + keyboard
  step, but no visible notches are drawn in v1 (the reference showed none).
- **Advanced 26-era SwiftUI forms** — `neutralValue`, `enabledBounds`,
  `currentValueLabel`, custom `ticks`/`tick` builders are deferred.
- **A real icon set** — `<Icon>` renders a placeholder SVG keyed by `name`
  for v1 (`// TODO: real icon set`); a full glyph library is a follow-up.
- **Vertical orientation** — horizontal-only for v1; the root still emits
  `aria-orientation="horizontal"`. Vertical sliders are deferred.
- **Native `<input type="range">`** — rejected: it forfeits the glass
  magnifier thumb and the lens-coupled fill; the `div role="slider"` is the
  deliberate choice (see Anatomy / Accessibility).
- **`asChild` / Slot composition** — omitted on Slider: it is fixed internal
  elements with engine-driven motion, so merging onto an arbitrary child is
  not meaningful (ADR-0016 applies `asChild` "where meaningful"). `<Icon>`
  keeps `asChild` as a presentational surface.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the lens magnifier is
  the engine's custom-property motion, no shader.

---

**Spec sign-off:** Juan Chavez · 2026-06-14 · LQ-711
**Phase 3 pass:** 2026-07-14 · LQ-audit-phase-3-4 — ref narrowed to
`Ref<HTMLDivElement>` (charter §4); keyboard/pointer commit dedup unified;
`onPointerMove` disabled-suppressed; blur-on-disable; RTL pointer mapping;
continuous-precision quantise; balanced `onEditingChanged` on unmount;
bound-update re-clamp semantics.
