# ColorPicker

A colour-selection control rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `ColorPicker(selection:supportsOpacity:)`.

## Purpose

A single control for choosing one colour — the canonical glass colour well. Its
resting form is a compact **well**: a circular swatch (a fixed full-hue conic
rainbow rim around a solid disc filled with the current colour), optionally
preceded by a label. Activating the well presents **the platform's own colour
picker**: the real control is a native `<input type="color">` stretched
transparently across the well, so the OS renders its full-fidelity picker
(eyedropper, palettes, recent colours, system colour spaces) anchored to the
swatch.

That handoff supersedes the v1 decision (2026-07-16) to ship a bespoke
`Popup`-composed sheet. It rested on the native input stripping the alpha channel
`supportsOpacity` needs; the HTML `alpha` content attribute closed that gap, and
the bespoke sheet's spectrum / hue / opacity tracks had never been more than
presentational placeholders. The full rationale is
`docs/superpowers/specs/2026-07-30-color-picker-native-input-design.md`.

The rainbow rim is **fixed system chrome**: a component-owned conic gradient that
renders identically in light and dark (`refs/sim/color-picker/{light,dark}/overview.png`),
so it is neither a themable token nor `--lq-color-accent`, and it is **not**
tintable. The only theme-variant / value-variant part of the well is the centre
disc — it is the selected colour. The value is read by the disc fill, and the
control always carries a non-colour accessible name (ADR-0019).

This is a **value-bearing control** (the colour), not a boolean, so it uses the
`value` / `defaultValue` / `onChange` string triad (ADR-0015). There is **no**
presentation triad: the OS picker emits no dismissal signal, so an `open` /
`defaultOpen` / `onOpenChange` axis could only ever have lied about the close
edge (see Out of scope).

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
  (see Accessibility). The label carries the control's `id` via `<label htmlFor>`
  — now a genuine native label/control pairing, so activating the label focuses
  the control.

- **Well (decoration + host, trailing)** — a `<span>` (`.lq-color-picker-well`)
  drawing the **conic rainbow rim** (`var(--lq-color-picker-rim)`, fixed chrome)
  around a centre **disc** (its `::after`) whose fill is the current colour,
  serialized into the `--lq-color-picker-value` custom property during rendering (the
  dynamic-value carve-out — see Tokens). It is not interactive itself: it hosts
  the control because an `<input>` is a void element and can carry neither the
  rim's `::after` disc nor a pseudo-element of any kind. On coarse pointers it
  clamps up to `--lq-hit-target-touch` (44pt). The well carries **no glass** —
  the rim is a gradient, the disc is a fill.

- **Control** — a native `<input type="color">` (`.lq-color-picker-input`)
  absolutely inset across the whole well at `opacity: 0`, above the disc so a
  pointer lands on it. It is the sole hit target (matching iOS, where the label
  row is inert), the sole focus stop, and the sole value surface. Overlaying it —
  rather than hiding it behind a `<button>` that calls `showPicker()` — is what
  makes the OS anchor its picker to the swatch and keeps native focus, keyboard
  activation, and `<label for>` pairing working unmodified. `supportsOpacity`
  sets its `alpha` attribute; `disabled` sets its native `disabled`.

The public `ref` is `Ref<HTMLInputElement>` (`ColorPickerProps extends
ControlProps<HTMLInputElement>`, charter §4) and targets the **native color `<input>`** (charter §4). This replaces the
previous wrapper ref; callers needing the wrapper use the input’s DOM ancestry. The well
and control are reachable through the documented internals; there are **no**
secondary refs. No portal, overlay, anchoring, or dismissal logic exists in the
component: the activated surface is the platform's, so there is nothing to
own. The explicitly declared native attributes and focus handlers target the
input; className targets the wrapper. Unsupported props are not advertised.

Storybook page (`Controls/ColorPicker`) — the locked **StorySections** (titles
drawn from `STORY_SECTION_VOCAB`), each rendered light + dark (the dark scheme is
the Storybook global toggle, never an in-story provider wrapper; ADR-0020,
`no_story_styling`):

| StorySection | Owner axis | Shows |
|--------------|------------|-------|
| Labelled row | Variants | the default labelled well (leading label + trailing well), at rest. |
| States & Content | States | `idle`, `disabled`, and `supportsOpacity` true/false (the platform picker offers an opacity axis or not). |
| Content | Content | the custom-label well (leading glyph + text via `Label(systemImage:)`) and the `labelsHidden` well-only form. |
| Controlled | States | a live, controlled well — `value` + `onChange` round-trip through parent `useState`, caption mirrors the hex string as the OS picker is dragged. |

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
| `selection: Binding<Color>` | `value?: string` (controlled) / `defaultValue?: string` (uncontrolled seed) / `onChange(next: string)` | The value triad (ADR-0015); controlled iff `value !== undefined` (audit §8). Colour serialised as a hex string — `#RRGGBB`, or `#RRGGBBAA` when `supportsOpacity`. Fires live during a drag, matching the SwiftUI binding. |
| `Binding<CGColor>` overload | (same `value` string) | Web has one colour representation — the `CGColor` overload collapses to the hex string (inference). |
| `supportsOpacity: Bool = true` | `supportsOpacity?: boolean` (default `true`) | Sets the native control's `alpha` attribute, gating both the platform picker's opacity axis and the alpha channel in the committed value. Default `true` confirmed by render (the opacity-omitted "Stroke" well offers opacity). |
| `.labelsHidden()` | `labelsHidden?: boolean` (default `false`) | Well-only, no visible label text; the accessible name **still** required (Accessibility). A label-presentation axis, independent of `disabled`. |
| `.disabled(true)` | `disabled?: boolean` (default `false`) | Native `disabled` on the control (genuine inertness + removal from tab order) plus the library-standard dimmed treatment — a deliberate fidelity gap vs iOS's no-dimming. |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | `labelProps?: Pick<TextProps, …>` | Per-instance typography override forwarded to the internal `Text` label; token-backed axes only (ADR-0028). String labels only. |
| picker presentation (no SwiftUI counterpart — UIKit owns it) | — | No presentation triad: the platform owns the picker surface and reports neither its open state nor its dismissal (see Out of scope). |
| `.controlSize(_:)` | — | No size axis (see Sizes). |
| `.tint(_:)` | — | No tint axis; the rainbow rim is fixed system chrome, theme-invariant (see Out of scope). |

The controlled-triad split: `selection: Binding<Color>` → `value` (controlled) +
`defaultValue` (uncontrolled seed) + `onChange(next)`, standard React precedence
(ADR-0015). This is a value control, so it uses the `value` / `defaultValue` pair,
not `checked`.

## States

One state axis: the control state (`idle` / `focused` / `disabled`). The
platform picker's own presentation is not a component state — it is neither
observable nor controllable from the page.

| State | Behaviour |
|-------|-----------|
| `idle` | The label row + well render; the control is a single tab stop carrying the current value. |
| `focused` | `:focus-visible` ring on the well (drawn via `:has()`, since the focusable node is the transparent control); visible only on keyboard. |
| `disabled` | Whole-control: `data-disabled` on the wrapper + native `disabled` on the control; well dimmed at reduced opacity (library-standard, non-colour signal per ADR-0019); `pointer-events: none`; removed from tab order. No `aria-disabled` — native `disabled` is the truthful signal. |

Full transition matrix (every edge):

| From | Event | To | Side effect |
|------|-------|----|-------------|
| `idle` | activation (click / `Enter` / `Space`) | `idle` | the OS picker opens; no component state changes |
| `idle` | colour changed in the OS picker | `idle` | `onChange(next)`, live on each drag step |
| `idle` | `value` prop → a new colour (controlled) | `idle` | consumer-owned; no echo |
| `idle` | `Tab` in | `focused` | — |
| `focused` | `Tab` out | `idle` | — |
| `any` | `disabled` prop → `true` | `disabled` | control natively disabled; focus leaves with the tab stop |
| `disabled` | `disabled` prop → `false` | `idle` | — |

State is derived from the resolved `value` (controlled iff `value !== undefined`,
else the `defaultValue` seed) and the `disabled` prop, through the shared
`useControllableState` machine. A same-value commit emits nothing
(`Object.is`-equal request dropped).

## Sizes

**Not sizable.** `ColorPickerProps extends ControlProps<HTMLInputElement>`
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
  (uncontrolled seed, default `#000000`), `onChange(next: string)`. Passing
  `value` switches to controlled; otherwise `defaultValue ?? "#000000"` seeds
  internal state. `onChange` fires on the control's native `input` event — live,
  on every drag step inside the OS picker, matching the SwiftUI `selection:`
  binding and React's controlled-input convention. A same-value change emits
  nothing.
- **Colour serialisation (public API):** the hex string is `#RRGGBB` for an
  opaque colour and `#RRGGBBAA` (8-digit, trailing alpha) for a translucent one,
  so the alpha channel round-trips through the same string prop. `value` /
  `defaultValue` are normalised to this canonical form before use: trimmed,
  `#`-prefixed, lowercased, and shorthand (`#RGB` / `#RGBA`) expanded — the long
  form is what the native control's value-sanitisation algorithm accepts, so an
  unexpanded `#f00` would be silently rewritten to black by the platform. An
  unparseable *consumer* string falls back to the `#000000` seed. When
  `supportsOpacity` is `false` the alpha pair is dropped from the disc too, so
  the swatch never shows an opacity the picker does not offer.
- **Colour serialisation (platform dialect) — the asymmetry:** the control does
  **not** report hex. Setting `alpha` takes a colour input out of its plain-hex
  serialisation mode, so reading `value` yields a CSS colour function —
  `color(srgb 1 0.176471 0.333333)`, with an optional `/ alpha` — even for a
  value written in as hex a moment earlier. The component therefore parses both
  dialects and converts `color(srgb …)` back to canonical hex (components
  clamped to 0–1, quantised to 8 bits per channel). An unmodelled form (a wider
  space such as `display-p3`, unreachable without a `colorspace` attribute this
  component never sets) is **ignored** rather than replaced with the fallback, so
  it can never overwrite a good value with black.

  This asymmetry was the cause of a real regression: hex-only parsing turned
  every selection in Safari 26 into black. It follows the `alpha` attribute, not
  the engine, so it is not a WebKit special case and must not be treated as one.
- **Control binding:** the control is deliberately **not** a React-controlled
  input. Because its report never string-equals the hex written in, a `value`
  prop would look stale to React on every render and be reassigned
  mid-interaction — reaching into a platform picker the user is still dragging.
  It renders `defaultValue` and a layout effect pushes the hex in only when the
  control's colour has genuinely diverged, compared in canonical space.
- **Alpha support:** `supportsOpacity` sets the control's `alpha` content
  attribute, which both offers the opacity axis in the platform picker and
  switches the serialisation described above. On an engine that does not
  implement `alpha` the attribute is ignored, the control stays in plain-hex
  mode, and the value degrades to `#RRGGBB` — a platform limitation, documented
  as such, not a library behaviour. Both dialects are parsed either way, so no
  engine-sniffing is involved.
- **Pointer:** the **control** fills the well and is the sole pointer target
  (matching iOS's swatch-only hit area, not the whole label row). A click / tap
  opens the platform picker; everything inside that surface — spectrum drag,
  eyedropper, palettes, recent colours — is the OS's, and each colour change
  arrives as an `input` event.
- **Keyboard:** `Tab` focuses the control; `Enter` / `Space` open the platform
  picker (native `<input type="color">` activation). Dismissal and in-picker
  keyboard handling belong to the OS. No component key handler exists.
- **Disabled:** native `disabled` — not focusable, not activatable, emits no
  events — plus `pointer-events: none` and the dim. The change handler also
  hard-returns when `disabled` (charter §3), so a control disabled
  mid-interaction commits nothing.
- **Touch:** 44pt minimum hit target on the well (and therefore on the control,
  which fills it).
- **Motion:** none owned by the component. The picker's presentation animation is
  the platform's, outside the page and outside `prefers-reduced-motion`'s reach
  from here. The well itself has no open/close motion to reduce.

## Accessibility

- **Roles (WAI-ARIA):** the control is a native `<input type="color">`, which has
  no ARIA role mapping — it is exposed to assistive technology as the platform's
  own colour-input control, with the platform's own picker semantics. The
  component advertises **no** `aria-haspopup` / `aria-expanded` /
  `aria-controls`: there is no author-owned popup to describe. It is therefore
  never queried by role in tests, only by accessible name.
- **Accessible name:** required — the `label` text names the control via the
  native `<label htmlFor>` association. With `labelsHidden` the visible text is
  gone but the name **persists** as an `aria-label` lifted from a string/number
  `label`; a non-string label has no text to lift, so no name is fabricated from
  it and the consumer supplies `aria-label` / `aria-labelledby` explicitly.
  `labelsHidden` and `disabled` are independent props.
- **Accessible value:** the current colour is the control's own native value (the
  hex string), exposed by the platform. SwiftUI's *nearest-named-system-colour*
  value (`val=azure` / `red` / `green`) via a colour→name lookup remains deferred
  (Out of scope).
- **Keyboard map:** `Tab` to the control; `Enter` / `Space` open the platform
  picker; everything thereafter is the OS's. Disabled removes the control from
  tab order natively.
- **Focus order:** label (activating it focuses the control) → control. A single
  focus stop for the whole component.
- **Disabled:** native `disabled` + `data-disabled` + `pointer-events: none`. No
  `aria-disabled`: it existed to compensate for a `<button>` that stayed
  focusable, and asserting it alongside native `disabled` would be redundant.
- **Color-only (ADR-0019):** the well communicates colour by the disc fill;
  because colour alone is not a sufficient state channel, the **disabled** signal
  is the dimmed (opacity) treatment plus native `disabled`, not a colour shift — a
  deliberate divergence from iOS's no-dimming disabled. The accessible name plus
  the control's native value carry the value non-visually. The `-ic`
  increased-contrast palette is automatic via the token cascade
  (`data-glass-contrast`); the component references only base tokens (ADR-0024 —
  no hand-named `-ic` colour).
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow`: a 2px halo of
  `--lq-color-bg-primary` around the well, then a 2px ring of `--lq-color-accent`
  outside it. Because the focusable node is the transparent control and only the
  well has the swatch's pill geometry, the ring is selected as
  `.lq-color-picker-well:has(.lq-color-picker-input:focus-visible)`.
- **Contrast:** Apple HIG system-colour pairings; per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure. HIG-specific colour-well a11y requirements could not be machine-fetched
  this pass (JS-rendered Color Wells page) — doc-fetcher to confirm.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, and no absolute unit (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`)
anywhere in component source (ADR-0003 / ADR-0025). Resolution is via `data-*`
attribute selectors in the shared component CSS, not inline `style` (only the
runtime dynamic-value carve-out below is written inline).

- **Rainbow rim (fixed chrome):** `var(--lq-color-picker-rim)` — a component-local
  semantic token holding the full-hue conic gradient; it is **theme-invariant**
  (identical light/dark) and **not tintable**. The component references only the
  `var(--lq-color-picker-rim)` name and never inlines hue stops. Rim thickness
  `--lq-color-picker-rim-w`.
- **Centre disc (the selected colour):** filled from the `--lq-color-picker-value`
  custom property, serialized during rendering from the resolved `value` /
  `defaultValue` — the sanctioned **dynamic-value carve-out** (analogous to the
  engine's `--lq-lens-x`): the arbitrary user colour is genuine runtime data, not
  a palette token, so it flows through a `--lq-*` custom prop and never appears as
  a hex literal in a stylesheet. Its normalized `colour` expression is the
  narrowly scoped ADR-0003 SSR style exception. The CSS only reads
  `var(--lq-color-picker-value)`.
- **`--lq-color-picker-pad`:** the single component-local padding token feeding
  **both** block and inline axes (ADR-0026, `padding_symmetry`) — the label↔well
  row gap.
- **Well geometry:** `--lq-color-picker-well-size` (disc diameter),
  `--lq-color-picker-rim-w` (rim thickness), `--lq-radius-pill` (circular),
  composed from `--lq-space-*`; `--lq-hit-target-touch` (44pt) coarse-pointer
  clamp.
- **Control:** no tokens — it is a fully transparent, appearance-reset overlay
  (`appearance: none`, `opacity: 0`, `inset: 0`) whose only job is to be the
  platform's control. Its own platform swatch chrome never paints.
- **Label:** colour resolved by the `Text` primitive (`color="inherit"` →
  `--lq-color-label-primary`, ADR-0028); the component hardcodes no label colour.
- **Glass:** none. The rim is a gradient and the disc a fill, and the activated
  surface is the platform's — so no `--lq-glass-*` is referenced anywhere, and
  the `useGlass` call is the discarded-seam idiom (as `Text` / `Form`) satisfying
  `glass_required` without applying a surface.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and handled by
  the token cascade — every colour token has an `-ic` sibling and the component
  does nothing; it never hand-names an `-ic` colour.

Any token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the iOS 44pt
touch clamp on the well is the iOS default; both light and dark schemes are
required). The rainbow rim is theme-invariant across all platforms; only the disc
(the value) inverts per scheme via the engine's `light-dark()` tokens. The
activated picker is the platform's own on every platform — which is the point of
the design: fidelity to each OS comes free, and is not this library's to render.

HIG sources: iOS/iPadOS —
`developer.apple.com/design/human-interface-guidelines/color-wells`; macOS shares
the same Color Wells HIG page (§05 precedence: macOS is the base render,
iOS/iPadOS override). Both this page and
`developer.apple.com/documentation/swiftui/colorpicker` are JS-rendered and
returned no machine-readable body this pass — the API map is reconstructed from
the demo source plus established SwiftUI signatures and flagged for doc-fetcher
confirmation.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `size` prop (ColorPicker has none). The
control renders at its single fixed geometry inside each viewport; the matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default labelled well (at rest, light +
dark) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and the `supportsOpacity` × label-form matrix are a v0.1
follow-up (LQ-tbd), consistent with Picker / Popover.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   labelled well (at rest, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤ 0.005.
   Full (label-form × `supportsOpacity` × platform) matrix coverage is the v0.1
   follow-up (LQ-tbd).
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
   (`ColorPickerProps extends ControlProps<HTMLInputElement>`, declares no
   `material`/`perf`/`size`/`tint`, and forwards `ref` as `Ref<HTMLInputElement>` to
   the native input).
7. **Verified.** No portal, overlay, anchoring, or dismissal logic remains in the
   component — the activated surface is the platform's, so there is nothing to
   own and nothing to hand-roll (audit §8). The component imports no `Popup`.
8. Controlled iff `value !== undefined`; no inherited prop is silently discarded
   (audit §8).
9. The label/control pairing is native: activating the visible label focuses the
   `<input type="color">`, and the disc, the `data-value` mirror, and the
   control's own value are all driven from one canonicalised colour, so they can
   never disagree.

### Native form integration and ref migration

`ref` now targets `HTMLInputElement`, not the previous wrapper `HTMLDivElement`.
This is a breaking ref-target/type change; there is no `rootRef`. Wrapper access
uses the input's DOM ancestry, while `ref.current.focus()` focuses the control.
Object refs and React 19 callback cleanup are supported.

`id`, `name`, `form`, `autoFocus`, `tabIndex`, `onFocus`, `onBlur`,
`aria-describedby`, `aria-invalid`, and `aria-errormessage` target the native input.
An explicit `id` replaces the generated input ID and the label follows it.
`name` enables native FormData participation; disabled controls are omitted.
`form` supports external association and later reassociation. The public
`onChange(nextColor: string)` callback and naming precedence are unchanged.
Color inputs do not support text `readOnly`, `required`, `pattern` or length
validation; those props and unrestricted `inputProps` are not exposed.

Native form reset silently restores an uncontrolled control's mount-time seed,
ignoring later `defaultValue` changes, and synchronizes its input and swatch.
Disabled inputs reset too. Controlled values remain parent-owned; an app can
reset them through its form handler. Canceled resets do nothing. Reset work is
ignored after unmount or reassociation and never fires `onChange`.

The selected-color custom property is serialized into SSR markup, so the swatch
already paints the selected color before hydration. Native-value reconciliation
continues comparing canonical colors, avoiding writes for accepted live steps.

## Out of scope

- **A bespoke picker surface** — rejected. The v1 `Popup`-composed sheet
  (spectrum + hue + opacity + hex) is removed: its premise was that the native
  control cannot carry alpha, which the HTML `alpha` attribute closed, and its
  three tracks were never more than presentational placeholders. The platform's
  picker is better on every axis the sheet was reaching for. See
  `docs/superpowers/specs/2026-07-30-color-picker-native-input-design.md`.
- **`open` / `defaultOpen` / `onOpenChange`** — removed with the sheet. No engine
  reports that the user dismissed the OS picker, so a presentation triad could
  only ever have lied about the close edge. `showPicker()`-driven programmatic
  opening is likewise out: it requires a user gesture and behaves inconsistently
  across engines.
- **E2E coverage of the activated picker** — the platform picker is browser/OS
  chrome outside the page; Playwright cannot open, read, or dismiss it. E2E
  covers the resting well, value reflection, label pairing, disabled, and the
  screenshot baselines. This coverage loss is inherent to delegating to the
  platform.
- **In-picker parity with iOS** — the three-tab segmented control
  (Grid / Spectrum / Sliders), the eyedropper glyph, and the preset-swatch row
  are the platform's business now, not this library's; whatever the OS ships is
  by definition authentic.
- **`size` axis** — `ColorPickerProps extends ControlProps` (not
  `SizedControlProps`, ADR-0023); no `size` prop. The demo exercises no
  `.controlSize`.
- **`tint` axis** — no `tint` prop; the rainbow rim is fixed system chrome,
  theme-invariant, and never recoloured.
- **Nearest-named-colour accessible value** — SwiftUI reports `val=azure`/`red`/
  `green`; a colour→name lookup is deferred; the platform's own hex value stands.
- **`CGColor` / multi-binding overloads** — collapsed to the single hex-string
  `value`; the SwiftUI `Binding<CGColor>` and any multi-select forms are out of
  scope.
- **`asChild` / Slot composition** — omitted; the control is a fixed native
  input inside a fixed decorative well (ADR-0016).
- **GPU shader passes** — CSS/SVG only (ADR-0011); the component animates
  nothing.

---

**Spec status:** DRAFT (unlocked) — awaiting human sign-off · LQ-audit-phase-5
