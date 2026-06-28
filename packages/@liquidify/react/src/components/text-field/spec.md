# TextField

A single-line or multiline text-input control rendering Apple's Liquid Glass
material via the glass engine, with SwiftUI-grade fidelity across iOS 26,
iPadOS 26, and macOS 26. The web analogue of SwiftUI `TextField` /
`SecureField` with `.textFieldStyle(.roundedBorder)`.

## Purpose

A user-editable control for entering freeform text — the canonical glass input
field. The `rounded` (`.roundedBorder`) and `prominent` (library-extension)
variants draw the glass shell — a translucent refractive rounded-rect (rounded)
or full-pill hero field (prominent) with a thin hairline border; `automatic` and
`plain` render borderless (placeholder text only). The
signature material behaviour is the glass shell itself: the editable surface is
the glass element — unlike Toggle/Slider where glass rides the moving thumb,
a text field's glass rides the field shell (the affordance surface). Tint
governs the caret and selection highlight only; the resting shell is
tint-independent.

The SwiftUI analogue is `TextField(_:text:)` / `SecureField(_:text:)` with
`.textFieldStyle(.automatic | .plain | .roundedBorder)`.

## Anatomy

DOM root is a wrapper `<div data-component="text-field">` that carries the
`data-variant`, `data-disabled`, and `data-tint` attribute axes. It is not
interactive itself; it provides the styling container and glass surface for the
field shell.

Inside the root, two children:

1. **Field shell** — a `GlassPrimitive material="regular"` that wraps the
   native input element. The shell is the glass surface for this component
   (the "moving/affordance element" is the entire editable area, not a thumb).
   It carries the border, fill, and corner radius. For `variant="automatic"`
   or `variant="plain"` the shell draws no border/fill (borderless treatment).
2. **Native input** — `<input type="text">` (single-line), `<input type="password">`
   (when `secure={true}`), or `<textarea>` (when `multiline={true}`). The
   native element provides built-in IME, selection, caret, and platform
   keyboard handling. It carries the `placeholder`, the resolved `value` /
   `defaultValue`, `disabled`, and the accessible name via `aria-label` /
   `aria-labelledby`. The native element is focusable; the wrapper is not.

Storybook page — locked **StorySections** from `STORY_SECTION_VOCAB`:

| StorySection     | Shows                                                                       |
|------------------|----------------------------------------------------------------------------|
| Styles           | `automatic`, `plain`, `rounded`, and `prominent` variants, light + dark.   |
| Content          | single-line, secure (masked dots), and multiline variants, light + dark.   |
| Layout           | `display` (`fill` vs `fit`) and multiline `sizing` (`fixed`/`relative`/`content`). |
| States & Content | enabled and disabled fields, light + dark.                                 |
| Tint palette     | the caret/selection accent across all thirteen `LiquidColor` tints.        |

No `Sizes` section — TextField is non-sizable (see Sizes).

## Variants

`variant?: "automatic" | "plain" | "rounded" | "prominent"`, default
`"rounded"`. Resolved via the `data-variant` attribute selector in CSS (the
SwiftUI `.textFieldStyle` family, mapped to one prop; `prominent` is a library
extension — see below). The orthogonal `tint` axis recolours the caret and
selection; it is not a variant. `secure` and `multiline` are orthogonal
capability props, not variants.

| Variant      | SwiftUI Analogue                | Behaviour                                                                           |
|--------------|---------------------------------|-------------------------------------------------------------------------------------|
| `automatic`  | `.textFieldStyle(.automatic)`   | Borderless: no fill, no border — placeholder text only. In iOS 26 `.automatic` resolves to the plain/borderless treatment. |
| `plain`      | `.textFieldStyle(.plain)`       | Borderless: identical to `automatic` in the reference build (no fill, no border).  |
| `rounded`    | `.textFieldStyle(.roundedBorder)` | Translucent-glass rounded-rect: translucent-fill with a hairline border and continuous corners (less than a full capsule radius). |
| `prominent`  | — (library extension)           | Full-pill glassy "main field", for the one or two hero / main fields per screen — translucent glass, full-capsule shape. **No exact `.textFieldStyle` source**; an emphasis treatment beyond the SwiftUI surface. |

`rounded` and `prominent` draw a glass shell; `automatic` and `plain` are
borderless. `automatic` and `plain` are kept as named variants (per the
reference's three-row Styles section) even though they render identically in
iOS 26 — the names are part of the SwiftUI surface contract. `prominent` is a
deliberate library extension (no SwiftUI `.textFieldStyle(.prominent)` exists);
reserve it for hero fields.

### SwiftUI → React prop map

| SwiftUI `TextField` / `SecureField` | React `<TextField>` | Notes |
|-------------------------------------|---------------------|-------|
| `TextField(_ title:text:)` title arg | `placeholder` | The title string is the field's placeholder/prompt. Demo values: `"Placeholder"`, `"Editable"`, `"Multiline"`. |
| `text: Binding<String>` | `value` (controlled) / `defaultValue` (uncontrolled seed) + `onChange(next: string)` | String-bearing controlled triad (ADR-0015). A `Binding<String>` splits into controlled `value`+`onChange`, or uncontrolled `defaultValue`. `onChange` fires the next string on every edit. Default `defaultValue=""`. |
| `.textFieldStyle(.automatic \| .plain \| .roundedBorder)` + `prominent` (extension) | `variant?: "automatic" \| "plain" \| "rounded" \| "prominent"` | The SwiftUI style family → one `variant` prop, resolved via `data-variant` in CSS. Default `"rounded"`. `prominent` is a library extension (full-pill hero field) with no exact `.textFieldStyle` source. |
| `SecureField(_:text:)` | `secure?: boolean` | Masked-dot rendering; renders as `<input type="password">`. Same rounded shell as the default variant. |
| `TextField(…, axis: .vertical)` | `multiline?: boolean` | Vertical-growing field; renders as `<textarea>`. |
| `.lineLimit(2...4)` | `lineLimit?: { min: number; max: number }` | Row-range bound for `multiline`; demo uses `min: 2, max: 4`. |
| `.lineLimit(_:reservesSpace:)` / CSS `field-sizing` | `sizing?: "fixed" \| "relative" \| "content"` | Multiline height behaviour: `fixed` locks to `lineLimit.min` rows; `relative` grows `min`→`max` then scrolls (default); `content` grows to fit all content. Only affects `multiline`. Resolved via `data-sizing` in CSS. |
| — (web layout axis, no SwiftUI source) | `display?: "fill" \| "fit"` | Root layout: `fill` (default) fills the container width; `fit` hugs its content. The TextField sibling of SegmentedControl's `distribution`. Resolved via `data-display` in CSS. |
| `.disabled(true)` | `disabled?: boolean` | Inherited from `ControlProps`; uses native `disabled` attribute on the inner element. |
| `.tint(color)` | `tint?: LiquidColor` (ADR-0024) | Recolours caret + selection highlight only — not the shell fill/border. The resting field is tint-independent. |
| Accessible name (SwiftUI label / prompt) | `aria-label` / `aria-labelledby` | The demo `LabeledRow` captions are demo chrome; the field's accessible name must be supplied by the caller. |

Advanced SwiftUI forms not in the demo — `keyboardType`, `textContentType`,
`submitLabel`, `autocorrectionDisabled`, `onSubmit`, `prompt` as a styled
`Text` — are out of scope for v1.

## States

| State      | Behaviour                                                                                     |
|------------|-----------------------------------------------------------------------------------------------|
| `idle`     | Field shell at rest: translucent fill + hairline border (rounded), or borderless (automatic/plain). Caret hidden. `data-state="idle"`. |
| `focused`  | Native `:focus-visible` ring on the inner element; caret visible and blinking, tinted by `tint`. Selection highlight tinted by `tint`. `data-state="focused"`. |
| `disabled` | Field fill dimmer/desaturated; text lower-contrast; field shape unchanged; `pointer-events: none`; native `disabled` attribute removes the field from tab order. `data-disabled`. |

State transition matrix (complete):

| From / Event        | To          | Trigger                                                         |
|---------------------|-------------|-----------------------------------------------------------------|
| `idle` → `focused`  | `focused`   | User taps/clicks the field or `Tab` advances focus to it.       |
| `focused` → `idle`  | `idle`      | User moves focus away (`Tab`, click elsewhere, `Escape` in form context). |
| `idle` → `disabled` | `disabled`  | `disabled` prop set to `true` while field is idle.             |
| `focused` → `disabled` | `disabled` | `disabled` prop set to `true` while field is focused (focus lost). |
| `disabled` → `idle` | `idle`      | `disabled` prop cleared.                                       |

The `focused` state is derived from native focus events on the inner element
(`:focus-visible`). The `disabled` state is derived from the `disabled` prop.
State is not colour-only: the focus ring is a visible geometric indicator
(WCAG 2.2 SC 2.4.13), and the disabled fill also lowers text contrast.

## Sizes

**Not sizable.** `TextFieldProps extends ControlProps` (ADR-0023) — no `size`
axis; geometry is fixed. The `size_sized_controls_only` checker is satisfied
because the base is `ControlProps`, which carries no `size`. The reference
(`TextFieldDemo.swift`) contains no `SizeSweep` / `.controlSize(...)` — Apple
ships a single text field geometry. On coarse pointers the hit target clamps up
to `--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`,
so the field shell never falls below the touch floor.

## Interaction

- **controlled: yes.** String-bearing controlled triad (ADR-0015): `value?:
  string` (controlled current text), `defaultValue?: string` (uncontrolled
  seed, default `""`), `onChange?(next: string)`. Passing `value` switches to
  controlled mode; otherwise `defaultValue` seeds internal state. `onChange`
  fires the next string on every edit (the SwiftUI `Binding<String>` write-back
  analogue). The `controlled_props` checker is satisfied because the spec
  declares `controlled: yes` and the component exposes all three props.
- **No liquid-lens** — unlike Toggle/Slider there is no draggable thumb and no
  `useLiquidLens`. The field does not grow a magnifier; the signature motion is
  caret + selection (engine-owned focus styling) and the multiline height
  transition.
- **Pointer / touch:** clicking or tapping the field shell focuses the native
  input element. The native element handles all text-editing pointer events
  (selection, double-click word select, triple-click line select, drag to
  select). 44pt minimum hit target on coarse pointers.
- **Keyboard:** the native `<input>` / `<textarea>` element provides all
  standard text-editing keys: character entry, `←`/`→`/`↑`/`↓`, `Home`/`End`,
  selection with `Shift`, `Cmd/Ctrl`+A/C/V/X, `Backspace`/`Delete`. `Tab`
  moves focus in/out. Multiline `Enter` inserts a newline (textarea default);
  single-line `Enter` submits the enclosing form (input default). No custom key
  handling is added by the component.
- **Multiline grow:** when `multiline={true}` the `<textarea>` grows vertically
  between `lineLimit.min` and `lineLimit.max` rows as content wraps (the
  SwiftUI `.lineLimit(2...4)` analogue). Height transition respects
  `prefers-reduced-motion: reduce` (snap, no transition).
- **Secure:** when `secure={true}` the inner element is `<input type="password">`;
  entered text renders as platform masked dots immediately. No per-character
  reveal is implemented in v1.
- **Disabled:** the native `disabled` attribute removes the field from the tab
  order; `pointer-events: none` on the wrapper.
- **Motion:** the only animated elements are the caret blink (platform-native),
  the focus ring transition, and the multiline height grow. All respect
  `prefers-reduced-motion: reduce` (snap, no transition). The component does not
  use `useLiquidLens`.

## Accessibility

- **Role / element:** the native `<input type="text">` (or `<input type="password">`
  for `secure`, or `<textarea>` for `multiline`) carries the implicit ARIA
  `textbox` role. No `role` override is needed — using native elements is the
  APG-recommended path for text input; native elements provide IME, selection,
  caret, and platform keyboard behaviour that a `div[role=textbox]` cannot
  replicate. `multiline` is conveyed implicitly by the `<textarea>` element.
- **Required accessible name:** supply `aria-label` or `aria-labelledby` on the
  `<TextField>` component; the inner native element inherits it. The demo's
  `LabeledRow` captions are demo chrome, not real `<label>` elements.
- **Keyboard:** all standard text-editing keys are provided by the native
  element (see Interaction). `Tab` moves focus; no custom key handling. `Enter`
  on a single-line field submits the enclosing form (native default).
- **Focus order:** the field is in natural DOM order. `Tab` reaches it when
  enabled. Disabled uses the native `disabled` attribute (removes from tab
  order), consistent with the native element contract.
- **Focus ring:** `:focus-visible` ring per WCAG 2.2 SC 2.4.13 — a 2px halo
  of `--lq-color-bg-primary` immediately around the shell, then a 2px ring of
  `--lq-color-accent` (following the `tint` axis) outside it. Inferred (no
  focus frame was capturable from the sim — ADR-0027).
- **Color-only** (ADR-0019): disabled and content are conveyed by
  text/opacity change, not colour alone; tint affects caret/selection only
  (decorative at rest). Satisfied by construction.
- **Contrast:** placeholder secondary-gray vs background follows Apple HIG
  label pairings (`--lq-color-label-secondary` / `--lq-color-bg-primary`
  pairing); per ADR-0005 the e2e axe gate downgrades `color-contrast` to a
  warning, never a failure.
- **`aria-invalid` / `aria-describedby`:** no error/validation state in the
  v1 reference — out of scope (see Out of scope).

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
`px`/`em`/`pt`/`cm`/`mm`/`pc`/`in` or colour literals anywhere in component
source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute selectors in
component CSS, not inline `style` (only `--lq-*` custom-prop writes via the
`GlassPrimitive` engine surface are permitted inline).

- **`--lq-text-field-pad`** — the one padding token feeding both axes
  (ADR-0026); sets `padding-inline` and `padding-block` of the glass shell.
  Composed from `--lq-space-*`.
- **Field shell fill (rounded variant):** translucent adaptive fill that
  inverts light ↔ dark — near-white translucent in light, near-black
  translucent in dark. Token:
  `light-dark(var(--lq-color-fill-primary-light), var(--lq-color-fill-primary-dark))`.
  `automatic` and `plain` variants suppress the fill (`transparent`).
- **Field shell border (rounded variant):** hairline separator in both schemes.
  Token: `--lq-color-separator`. Suppressed for `automatic` / `plain`.
- **Field corner radius:** `--lq-radius-md` (rounded-rect, continuous corners,
  less than a full capsule — per the reference render).
- **Field glass material:** `GlassPrimitive material="regular"` — the field
  shell reads the regular Liquid Glass material; `material` is NOT a consumer
  prop (TextField extends `ControlProps`, ADR-0023).
- **Content typography (Text `body` parity, ADR-0028):** the native
  `<input>` / `<textarea>` cannot nest the `Text` primitive, so it renders on the
  **same `body` type-ramp token trio** as `<Text variant="body">` —
  `--lq-font-size-body` / `--lq-line-height-body` / `--lq-letter-spacing-body`
  (over `--lq-font-family-sans`). A `LiquidTokenProvider` override of those tokens
  flows into the field exactly as it flows into any `Text` body label, keeping the
  field's text typographically unified with the rest of the catalog.
- **Content text:** primary label token —
  `light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))`.
- **Placeholder text:** secondary label token —
  `light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))`.
  Muted secondary gray in both schemes, lighter than entered content.
- **Caret / selection tint (default = system blue):**
  `light-dark(var(--lq-color-system-blue-default-light), var(--lq-color-system-blue-default-dark))`.
  The `tint` prop overrides via `data-tint` (matching the Toggle/Slider
  `data-tint` axis): `[data-tint="red"]` → `system-red-default-{light,dark}`,
  etc. — all thirteen `LiquidColor` system colours. Tint CSS targets the
  native element's caret colour (`caret-color`) and selection highlight
  (`::selection` background). The shell fill/border are tint-independent.
- **Disabled:** reduced opacity/saturation on fill + text via `[data-disabled]`
  selector, mirroring Toggle/Slider's disabled dimming pattern.
- **Geometry:** `--lq-text-field-pad` (both axes, ADR-0026), `--lq-space-*`
  for row height / min-height, `--lq-hit-target-touch` (44pt coarse-pointer
  clamp), `--lq-radius-md` (corner radius).
- **Focus ring:** `--lq-color-bg-primary` (inner halo) + `--lq-color-accent`
  (outer ring, follows `tint`).
- **Motion:** `--lq-duration-*` / `--lq-easing-*` for the focus ring transition
  and multiline height grow. No lens custom props (`--lq-lens-*`) — TextField
  does not use the lens engine.

There is no four-layer glass surface on the shell directly from the component;
the glass material is owned by the engine through `GlassPrimitive`. TextField
never references `--lq-glass-*` tokens directly. Any token gap is closed by
adding a semantic token to `@liquidify/tokens` and amending this section —
never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt
touch clamp and iOS system-blue caret default are the iOS overrides; both light
and dark schemes are required). The reference is the iPhone 17 Pro (iOS 26)
demo-app (ADR-0027).

**iOS / iPadOS (HIG: Text Fields — iOS):** the `.roundedBorder` field shell
uses the adaptive translucent fill (near-white light / near-black dark) with a
hairline separator border. Touch hit target is 44pt via `--lq-hit-target-touch`.
Secure fields render platform masked dots. Multiline uses `<textarea>` with
`lineLimit`-driven resize.

**macOS (HIG: Text Fields — macOS):** the field shell uses the same token set;
the macOS system renders the caret and focus ring using platform conventions.
No 44pt clamp is applied on fine-pointer (mouse) platforms.

The column headers below are **viewport breakpoints** (Tailwind names —
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (TextField
has none). The matrix asserts every (platform, viewport) cell is visited by the
e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default `rounded` variant (idle, light
+ dark) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and variant × tint parametrisation are a v0.1
follow-up (LQ-tbd), consistent with Toggle and Slider.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   `rounded` field (idle, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤
   0.005. Full (platform × variant × tint) matrix coverage is the v0.1
   follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an
   ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, `padding_symmetry.py`, and
   `mutation_probe.py` all green (TextField extends `ControlProps`, declares
   no `material`/`perf`/`size`, types `tint` as `LiquidColor`, exposes the
   string-bearing controlled triad).

## Out of scope

- **`size` axis** — TextField extends `ControlProps`, not `SizedControlProps`
  (ADR-0023). Apple ships a single text field geometry.
- **`aria-invalid` / error states / validation** — no error state in the
  reference; deferred to a v1 follow-up.
- **`onSubmit` callback** — single-line `Enter` submits the enclosing form via
  native default; a dedicated `onSubmit` prop is deferred.
- **`keyboardType`, `textContentType`, `submitLabel`, `autocorrectionDisabled`**
  — iOS-specific input attributes not exercised in the demo; out of scope for v1.
- **`prompt` as a styled `Text` view** — the SwiftUI 26-era `prompt` parameter
  (a styled prompt `Text`); deferred.
- **Per-character secure reveal** — the secure field shows masked dots on entry;
  a reveal toggle is not in the reference.
- **`useLiquidLens`** — TextField has no draggable thumb; the lens engine is
  not used. There is no press-grows-into-magnifier gesture.
- **GPU shader passes** — CSS/SVG only (ADR-0011); no shader.
- **`asChild` / Slot composition** — the field is a fixed shell+input structure;
  merging onto an arbitrary child is not meaningful (ADR-0016).
- **`div[role=textbox]`** — rejected in favour of native `<input>` / `<textarea>`
  for IME, selection, caret, and platform keyboard fidelity.
