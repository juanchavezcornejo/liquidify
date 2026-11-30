# Button

The primary action surface of @liquidify/react. Renders Apple's Liquid Glass
material via the four-layer glass engine, with SwiftUI-grade fidelity across
iOS 26, iPadOS 26, and macOS 26.

## Purpose

A user-invokable control that performs an immediate action. Button is the
canonical glass-on-content surface — every other action surface (SegmentedButton,
Menu trigger) inherits its variant/state/size taxonomy.

This is the first component shipped by the library; its spec, file layout,
and test shape become the template /scaffold reuses for siblings.

## Anatomy

A single focusable element composed of:

- Glass surface (the four-layer engine: highlight, refraction, tint, shadow)
- Content slot — a single normalized wrapper (`.lq-button-content`, an
  `inline-flex` row) holding the `children`: text, an icon, or both (with a `gap`
  between them). The wrapper is the element the glass engine lifts above the
  material (a bare text node cannot be z-indexed). `children` is optional;
  `leadingIcon` and `trailingIcon` typed props place an icon at the start or
  end of the slot (or solo, if `children` is omitted). Icon-only mode (no text
  `children`, one icon, no `trailingIcon` alone) requires an accessible name via
  `aria-label` to satisfy the required public naming contract. `aria-labelledby` remains supported with native naming precedence.
- Optional loading spinner (replaces interaction, not the content slot)
- Focus ring (a CSS `outline` with an `outline-offset` transparent gap)

Minimum footprint is a circle: each size enforces `min-width` ≥ its total height
(a square), which the pill radius renders as a circle, so an empty / icon-only
button is never narrower than a circle.

DOM root is `<button type="button">`; no nested interactive elements.

`children` role: `label` (charter §8) — token parity (see Tokens); it is the
control's accessible label text, not free-form content.

Public `ref` target (charter §4): the native `<button>` (`Ref<HTMLButtonElement>`)
by default; with `asChild` it is the merged child's own element instead (the
type follows the `asChild` discriminant — see the SwiftUI → React prop map in
Variants below).

### Explicit native elements

`as="button"` is the default and accepts native button attributes and `HTMLButtonElement` refs. `as="a"` requires `href`, accepts native anchor attributes, and uses `HTMLAnchorElement` refs/events. Anchor buttons retain content and icon slots; disabled or loading anchors prevent navigation and activation, exposing ARIA state while staying focusable. `onClick.preventDefault()` cancels navigation, the glass pop and the slotted child click; held-state observations are independent. `asChild` remains supported and cannot be combined with `as`.

## Variants

`variant` is the SwiftUI `buttonStyle`, names kept 1:1 with Apple
(`~/Projects/demo-app` ButtonDemo "Styles"). Exactly one per Button. The visual
target for each is its row in `refs/sim/button` (the fidelity oracle).

| `variant` (SwiftUI buttonStyle) | SwiftUI `ButtonStyle` protocol | Surface                              | Label colour |
|---------------------------------|---------------------------------|--------------------------------------|--------------|
| `automatic`         | `ButtonStyle.automatic`        | None (chromeless) — context default          | systemBlue |
| `plain`             | `ButtonStyle.plain`            | None (chromeless)                            | default label (black/white) |
| `bordered`          | `ButtonStyle.bordered`         | Frosted Liquid-Glass capsule (refracts bg)   | systemBlue |
| `borderedProminent` | `ButtonStyle.borderedProminent`| Solid systemBlue fill                        | white |
| `borderless`        | `ButtonStyle.borderless`       | None (chromeless)                            | systemBlue |
| `glass`             | `ButtonStyle.glass`            | Live Liquid-Glass capsule (shared engine rim) | systemBlue |
| `glassProminent`    | `ButtonStyle.glassProminent`   | Solid tint fill (shared engine rim)          | white |
| `translucent`       | *(no SwiftUI analogue — see below)* | Tint fill mixed 40% toward transparent (glass refracts through) | tint accent |

Default `automatic` (SwiftUI's literal default — chromeless tinted text).

`translucent` is not a SwiftUI `buttonStyle`; it surfaces the SwiftUI
`.toggleStyle(.button)` "on" capsule (see Toggle `variant="button"`, checked
state) as a standalone Button style — a tint-accent capsule mixed toward
transparent so the engine glass refracts through it, with a matching accent
label. `tint` recolours both the fill and the label across the full palette
(`gray` pins to system-gray-1; unmapped in the tint palette otherwise).

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `Button(action:) { label }` | `children` | children role: `label`, token parity (see Tokens). The action maps to `onClick` below; its React event can be ignored. |
| `action: () -> Void` | `onClick` | Primary action; receives the native React event, which may be ignored. |
| Pressed-state observation | `onPress` | `(pressed: boolean) => void`; held state, independent of completed activation. Element blur ends observation while native pointer activation remains available. |
| `onHover(perform:)` | `onHover` | `(hovered: boolean) => void`; pointer entry/exit, excluding touch. |
| `.buttonStyle(_:)` | `variant` | `ButtonVariant`, 1:1 with Apple's `ButtonStyle` values; `translucent` is the one style with no direct Apple analogue (see above). |
| `Button(role:)` | `role` | Orthogonal to `variant`; recolours the label (and prominent fill) only. |
| `.controlSize(_:)` | `size` | `small \| regular \| large` — the canonical 3-step button-shaped-control subset (charter §7). |
| `.tint(_:)` | `tint` | Restricted `LiquidColor` (13 system colours); orthogonal to `variant`. |
| `.disabled(_:)` | `disabled` | Shape N (native `<button disabled>`, no `aria-disabled`) by default; Shape A (`aria-disabled` + `data-disabled` + hard suppression, stays focusable) when `asChild` (charter §3). |
| *(web-only, no SwiftUI analogue)* | `loading` | `aria-busy="true"` + spinner; suppresses activation like `disabled` but stays focusable. |
| *(web-only, no SwiftUI analogue)* | `className` | Inherited surface axis (`LiquidBaseProps`) — merges into the glass class. |
| *(web-only — D4 Slot composition)* | `asChild` | Discriminant: `false`/omitted renders `<button>`; `true` merges the surface onto the single element child instead (e.g. an `<a>`). |
| *(no SwiftUI analogue — refs)* | `ref` | Typed to the charter-declared target: `Ref<HTMLButtonElement>` when `asChild` is `false`/omitted (native `<button>`); the child's own element type via Slot merge when `asChild` is `true` (charter §4). |
| `Label(_:systemImage:)` | `leadingIcon` / `trailingIcon` | Icon placement either side of the label; every Button requires `aria-label`, including icon-only mode (ADR-0019). |
| *(web-only, accessibility)* | `aria-label` / `aria-labelledby` | Required `aria-label` for every Button; optional `aria-labelledby` retains native naming precedence. |

**Controlled-triad splits:** none (ADR-0015). Button has no `value` / `checked`
and no `onChange` — it is a stateless command control, not a value control.

### Roles

`role` is **orthogonal** to `variant` (SwiftUI `Button(role:)`): it states the
action's purpose and recolours the label (and, on the prominent variants, the
fill) without changing the chrome. Surfaced as `data-role`; omit for a neutral
button. Per the sim Roles row a role changes label colour only.

| `role`        | Treatment |
|---------------|-----------|
| `destructive` | Red label; red fill on `borderedProminent` / `glassProminent`. |
| `cancel`      | Rendered like a neutral button (semantic / styling hook only). |

## States

| State      | Behaviour                                                |
|------------|----------------------------------------------------------|
| `default`  | Resting glass; pointer cursor.                           |
| `hover`    | Subtle scale-up (`--lq-motion-hover-scale`); no shadow change; ≤120ms ease. |
| `pressed`  | "Clear fade" — fill + label fade toward transparent (`--lq-motion-press-clarity`); brisk `--lq-motion-press-duration` ease. On `glass` / `glassProminent`, a click also fires a one-shot swell to `--lq-motion-press-scale` and back (the lensing "pop"). |
| `focused`  | Glass-rendered focus ring; visible only on keyboard.     |
| `disabled` | Glass desaturated to 60%. Shape N (default): native `disabled`, removed from tab order, no `aria-disabled`. Shape A (`asChild`): stays focusable, `aria-disabled="true"` + `data-disabled` + hard suppression of activation (own `onClick` and, via Slot cancellation, the child's own click handler); active state observations close with false. See charter §3. |
| `loading`  | Label replaced by spinner; aria-busy=true; click no-op.  |

States are derived from props (`disabled`, `loading`) and from runtime
(`:hover`, `:active`, `:focus-visible`). Variant ✗ state combinations are
visually exhaustive (8 ✗ 6 = 48 — `ButtonVariant` has 8 values including
`translucent`) and exercised by the test matrix.

## Sizes

| Size      | Min-height token  | Padding-x token  | Label font-size token     |
|-----------|-------------------|------------------|---------------------------|
| `small`   | `--lq-space-32`   | `--lq-space-12`  | `--lq-font-size-callout`  |
| `regular` | `--lq-space-40`   | `--lq-space-16`  | `--lq-font-size-body`     |
| `large`   | `--lq-space-48`   | `--lq-space-20`  | `--lq-font-size-title3`   |

Default `regular`. Heights compose from the shared `space` scale; no
component-scoped size tokens exist. On touch platforms the rendered hit
target clamps up to `--lq-hit-target-touch` (44pt) so `small` never falls
below the touch floor; `--lq-hit-target-min` (28pt) is the pointer floor.

The button is `box-sizing: border-box` (pinned; also the `<button>` UA default).
Each size sets a **square minimum** `min-width` equal to its `min-height` (the size
token) so an empty / icon-only button is at least square and renders as a circle
through the pill radius; a label wider than the square leaves the floor inert. The
touch clamp sets both `min-height` and `min-width` to the 44pt floor so the circle
holds on touch.

## Interaction

- Activation: `onClick(event)` is the sole primary action callback. Native pointer,
  keyboard, assistive and programmatic clicks share the existing click path.
  `preventDefault()` cancels navigation, the glass pop and the slotted child's
  click handler; it does not undo prior held-state observations.
  pointer down and applicable keyboard down report true; release/cancellation
  reports false. Leaving the bounds reports false and re-entering while held
  reports true. Secondary pointers and keyboard repeats do not duplicate starts.
  Touch cancellation, lost capture, blur, hidden documents, detach and unmount
  terminate active observations. Click-only activation invents no held phase.
- Keyboard: native buttons retain Space/Enter activation, anchors retain Enter,
  and Tab focus stays native. `asChild` does not synthesize custom activation.
- Hover: `onHover(hovered: boolean)` reports pointer entry/exit; touch and
  emulated touch hover are excluded. No callback controls built-in CSS states.
- Disabled/loading: no new press/hover observations or click activation. An
  active observation ends with false. If unavailable during a hold, that gesture
  cannot activate after re-enabling before release. Loading remains focusable;
  native disabled buttons leave the tab order; disabled anchors/asChild retain
  ARIA semantics and hard cancellation. The existing pointer-events CSS stays.
- Touch: existing 44pt minimum hit target on iOS/iPadOS; native tap activation.
- Motion: CSS-driven. Hover scales by `--lq-motion-hover-scale` and the focus
  ring eases at `--lq-duration-fast`; the press "clear fade" (fill + label →
  transparent by `--lq-motion-press-clarity`) eases at the `--lq-motion-press-duration`
  tempo. The `glass` / `glassProminent` variants add a one-shot click "pop" —
  a swell to `--lq-motion-press-scale` and back over `--lq-motion-press-duration`,
  driven by a CSS `@keyframes` that the click handler arms via a `data-pop`
  attribute (no `Element.animate()` / WAAPI). All use `--lq-easing-standard` and
  collapse under `prefers-reduced-motion: reduce`.

## Accessibility


### Consumer-owned text contract
The built-in loading status requires consumer loadingLabel whenever it can render. The existing explicit aria-label contract is retained.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

### Required accessible names

Every public Button requires `aria-label: string`, including native, anchor and `asChild` forms and controls with visible text. Include the visible action text in the accessible name. `aria-labelledby` retains native naming precedence but does not replace the required prop. This is a breaking TypeScript contract; no new runtime exception is introduced. The loading status remains unfocusable and retains its existing label.

- WAI-ARIA: implicit role `button` via `<button>`. The `role` prop is the
  SwiftUI action role (`destructive` / `cancel`), surfaced as `data-role` for
  styling only — it is NOT the ARIA `role` attribute and adds no ARIA semantics;
  the implicit `button` role is unchanged.
- Disabled state (charter §3): Shape N (default) uses native `disabled` (not
  `aria-disabled`) and drops out of the tab order. Shape A (`asChild`, no
  native `disabled` on a non-form child) uses `aria-disabled="true"` instead
  and STAYS focusable, so assistive tech can still perceive and reach the
  disabled control. Loading uses `aria-busy="true"` and keeps focusability in
  every mode.
- Every Button requires `aria-label`, including visible-text, anchor and Slot
  forms. The name includes the visible action text; `aria-labelledby` retains
  native naming precedence without replacing the required prop.
- Focus ring meets WCAG 2.2 SC 2.4.13 minimum thickness on `:focus-visible`
  as a CSS `outline` with an `outline-offset` gap: a 2px transparent gap (the
  page shows through, a small margin) then a 2px ring — 4px total outside the
  button perimeter. The offset gap separates the ring from the surface without
  an opaque halo. Contrast is ring-vs-page (the accent/tint ring against the page
  surface); per ADR-0005 (Apple HIG authoritative) the e2e axe `color-contrast`
  check is a warning, not a failure, so tint rings that fall short at body size
  do not block. The ring colour is tint-aware: a tinted prominent button draws
  its ring in the tint colour (via `--lq-button-ring`); untinted buttons keep
  `--lq-color-accent`. Glass-layer rendering of the ring is a v0.1+ follow-up
  (LQ-tbd); this outline is the conformant baseline.
- Contrast (label vs. resolved glass surface) follows Apple HIG system color
  pairings (systemBlue / systemRed / systemFill); some default pairings fall
  short of WCAG AA 4.5:1 at body size. Per ADR-0005 (Apple HIG +
  design tokens are authoritative) the e2e axe gate downgrades
  `color-contrast` to a warning, never a failure. AA-strict palettes are a
  consumer override responsibility for v0.1.
- Keyboard activation matches the WAI-ARIA Button pattern verbatim.

## Tokens

All styling derived from `@liquidify/tokens` CSS variables — no raw units.
Button composes from the shared **semantic** scale; it owns no
component-scoped **design** tokens (per the tokens package's flat-scale
philosophy and `docs/components/button/token-vocabulary.md`). Its only local CSS
custom properties are `--lq-button-fill` / `--lq-button-label` / `--lq-button-ring`
— internal plumbing (not design tokens) so the press "clear fade" can mix whatever
fill + label a variant/role/tint resolves to, and the focus ring can follow the
tint (`--lq-button-ring` reuses the resolved tint fill on prominent variants,
falling back to `--lq-color-accent`).

- **Geometry:** `--lq-space-{12,16,20,32,40,48}`, `--lq-radius-10`,
  `--lq-radius-14`, `--lq-hit-target-{min,touch}`.
- **Typography (Text ramp parity, ADR-0028):** `--lq-font-size-{callout,body,title3}`,
  `--lq-line-height-{callout,body,title3}`, `--lq-font-weight-medium`. Button's
  label font is **size-driven on the root** (`small`→callout, `regular`→body,
  `large`→title3) and inherited by `children`, so the label is deliberately **not**
  nested in the `Text` primitive — wrapping it would pin one variant and break the
  size ramp (the MUI-Button rationale). Instead Button renders on the same
  `Text` callout/body/title3 ramp tokens directly; a `LiquidTokenProvider`
  override of those tokens flows into the label exactly as it flows into `Text`.
  A consumer who needs explicit per-label typography can pass their own `<Text>`
  as `children` (it is rendered verbatim). **Button is a documented `labelProps`
  token-parity case (charter §2 rules 1 & 5, ADR-0028 rule 3):** it exposes
  **no** `labelProps` prop; ramp parity is achieved via the callout/body/title3
  token trio directly, not the structured per-instance seam.
- **Color:** `--lq-color-action-primary` / `--lq-color-on-action-primary`
  (prominent solid fills + their white label), `--lq-glass-fill-0` (the
  `bordered` / `glass` capsule fill, via the engine), the `--lq-color-system-blue-*`
  pair (tinted labels), `--lq-color-system-red-*` (the `destructive` role), and
  `--lq-color-label-primary-*` (the `plain` label; the chromeless trio's fill is
  `transparent`).
- **Motion:** `--lq-duration-fast` (hover/focus), `--lq-duration-snappy`
  (press), `--lq-easing-standard`; plus the shared interaction-motion tokens
  `--lq-motion-hover-scale` (hover lift), `--lq-motion-press-clarity` (the press
  clear-fade alpha), `--lq-motion-press-duration` (the press clear-fade tempo +
  the glass click-pop duration), and `--lq-motion-press-scale` (the glass /
  glassProminent click-pop swell peak).

The four-layer glass surface (`--lq-glass-*`) is owned by the glass engine
and applied through `useGlass()` → `glass.css`; Button never references glass
tokens directly. The `disabled` state is rendered as reduced opacity in CSS
(no dedicated disabled token).

Tokens are referenced via `var(--lq-…)` only. Any future gap is closed by
adding a semantic token to `@liquidify/tokens` and amending this section
plus `docs/components/button/token-vocabulary.md` — never by inlining a
raw value or minting a component token.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT the component's `Sizes`
prop. The component renders at its `data-size` geometry inside each
viewport; the matrix asserts that every (platform, viewport) cell is visited
by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

The Playwright suite (LQ-419) currently runs the default-regular button
across the five viewports on Chromium. Platform projects (ios/ipados via
device profiles) + variant ✗ size parametrisation are tracked as a v0.1
follow-up so the matrix isn't a 5-cell single-cell pretender.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-regular button is captured on Chromium across the 5 viewport
   widths (sm, md, lg, xl, 2xl) as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. Full (platform × variant × size) matrix
   coverage — device-emulated `ios`/`ipados` projects and the variant×size
   parametrisation declared in `## Platforms` — is the v0.1 follow-up
   (LQ-tbd) and is not required for this acceptance gate. No live Figma
   reference exists yet (`tmp/refs/button.md` distils HIG); the current
   render is the accepted baseline per LQ-419.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on
   the diff returns no Major+ findings, or each is annotated `won't-fix`
   with an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `waapi_present.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green.

## Out of scope

- SegmentedButton — separate component, group-level state.
- Menu/popover triggers — Menu component owns disclosure semantics.
- GPU shader passes — removed from the engine entirely (CSS/SVG only,
  ADR-0011).
- Custom `as` prop — rejected in favour of `asChild`/Slot composition (D4,
  LQ-521): by default Button renders `<button type="button">`; with `asChild`
  it merges its glass surface onto the single element child (e.g. an `<a>`).

---

**Spec sign-off:** Juan Chavez · 2026-05-26 · LQ-412
