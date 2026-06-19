# Button

The primary action surface of @liquidify/react. Renders Apple's Liquid Glass
material via the four-layer glass engine, with SwiftUI-grade fidelity across
iOS 26, iPadOS 26, and macOS 26.

## Purpose

A user-invokable control that performs an immediate action. Button is the
canonical glass-on-content surface — every other action surface (IconButton,
SegmentedButton, Menu trigger) inherits its variant/state/size taxonomy.

This is the first component shipped by the library; its spec, file layout,
and test shape become the template /scaffold reuses for siblings.

## Anatomy

A single focusable element composed of:

- Glass surface (the four-layer engine: highlight, refraction, tint, shadow)
- Optional leading icon slot
- Label (required, single line)
- Optional trailing icon slot
- Focus ring (rendered by the glass layer; not a sibling outline)

DOM root is `<button type="button">`; no nested interactive elements.

## Variants

`variant` is the SwiftUI `buttonStyle`, names kept 1:1 with Apple
(`~/Projects/demo-app` ButtonDemo "Styles"). Exactly one per Button. The visual
target for each is its row in `refs/sim/button` (the fidelity oracle).

| `variant` (SwiftUI buttonStyle) | Surface                              | Label colour |
|---------------------------------|--------------------------------------|--------------|
| `automatic`         | None (chromeless) — context default          | systemBlue |
| `plain`             | None (chromeless)                            | default label (black/white) |
| `bordered`          | Frosted Liquid-Glass capsule (refracts bg)   | systemBlue |
| `borderedProminent` | Solid systemBlue fill                        | white |
| `borderless`        | None (chromeless)                            | systemBlue |
| `glass`             | Liquid-Glass capsule + specular rim          | systemBlue |
| `glassProminent`    | Solid tint fill + prominent specular         | white |

Default `automatic` (SwiftUI's literal default — chromeless tinted text).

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
| `hover`    | Highlight layer raised; refraction shift; ≤120ms ease.   |
| `pressed`  | Compressed glass; tint deepened; ≤80ms ease.             |
| `focused`  | Glass-rendered focus ring; visible only on keyboard.     |
| `disabled` | Glass desaturated to 40%; pointer-events: none.          |
| `loading`  | Label replaced by spinner; aria-busy=true; click no-op.  |

States are derived from props (`disabled`, `loading`) and from runtime
(`:hover`, `:active`, `:focus-visible`). Variant ✗ state combinations are
visually exhaustive (7 ✗ 6 = 42) and exercised by the test matrix.

## Sizes

| Size | Min-height token  | Padding-x token  | Label font-size token     |
|------|-------------------|------------------|---------------------------|
| `sm` | `--lq-space-32`   | `--lq-space-12`  | `--lq-font-size-callout`  |
| `md` | `--lq-space-40`   | `--lq-space-16`  | `--lq-font-size-body`     |
| `lg` | `--lq-space-48`   | `--lq-space-20`  | `--lq-font-size-title3`   |

Default `md`. Heights compose from the shared `space` scale; no
component-scoped size tokens exist. On touch platforms the rendered hit
target clamps up to `--lq-hit-target-touch` (44pt) so `sm` never falls
below the touch floor; `--lq-hit-target-min` (28pt) is the pointer floor.

## Interaction

- Pointer: hover/press/release per the State table.
- Keyboard: `Space` / `Enter` activates; `Tab` focuses; arrow keys do nothing.
- Touch: 44pt minimum hit target on iOS/iPadOS; tap activates.
- Loading: clicks suppressed (no-op handler) while `loading=true`.
- Disabled: not focusable; pointer-events: none.
- Motion: all state transitions ≤120ms with `--lq-easing-standard`; honours
  `prefers-reduced-motion: reduce` (durations collapse to 0ms).

## Accessibility

- WAI-ARIA: implicit role `button` via `<button>`. The `role` prop is the
  SwiftUI action role (`destructive` / `cancel`), surfaced as `data-role` for
  styling only — it is NOT the ARIA `role` attribute and adds no ARIA semantics;
  the implicit `button` role is unchanged.
- Disabled state uses native `disabled` (not `aria-disabled`); loading uses
  `aria-busy="true"` and keeps focusability.
- Label is the accessible name (`aria-label` overrides when icon-only — not
  this component; see IconButton).
- Focus ring meets WCAG 2.2 SC 2.4.13 minimum thickness on `:focus-visible`
  as a two-stop box-shadow stack: a 2px halo of `--lq-color-bg-primary`
  immediately around the button, then a 2px ring of `--lq-color-accent`
  outside the halo. The halo guarantees ≥3:1 between ring and any variant
  fill regardless of background; the accent ring carries the brand-correct
  focus signal against the page surface. Glass-layer rendering of the ring
  is a v0.1+ follow-up (LQ-tbd); the box-shadow stack is the conformant
  baseline.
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
component-scoped tokens (per the tokens package's flat-scale philosophy and
`docs/components/button/token-vocabulary.md`).

- **Geometry:** `--lq-space-{12,16,20,32,40,48}`, `--lq-radius-10`,
  `--lq-radius-14`, `--lq-hit-target-{min,touch}`.
- **Typography:** `--lq-font-size-{callout,body,title3}`,
  `--lq-line-height-{callout,body,title3}`, `--lq-font-weight-medium`.
- **Color:** `--lq-color-action-primary` / `--lq-color-on-action-primary`
  (prominent solid fills + their white label), `--lq-glass-fill-0` (the
  `bordered` / `glass` capsule fill, via the engine), the `--lq-color-system-blue-*`
  pair (tinted labels), `--lq-color-system-red-*` (the `destructive` role), and
  `--lq-color-label-primary-*` (the `plain` label; the chromeless trio's fill is
  `transparent`).
- **Motion:** `--lq-duration-fast` (hover/focus), `--lq-duration-snappy`
  (press), `--lq-easing-standard`.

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

The Playwright suite (LQ-419) currently runs the default-md button
across the five viewports on Chromium. Platform projects (ios/ipados via
device profiles) + variant ✗ size parametrisation are tracked as a v0.1
follow-up so the matrix isn't a 5-cell single-cell pretender.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-md button is captured on Chromium across the 5 viewport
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

- IconButton (icon-only variant) — separate component, sibling spec.
- SegmentedButton — separate component, group-level state.
- Menu/popover triggers — Menu component owns disclosure semantics.
- GPU shader passes — removed from the engine entirely (CSS/SVG only,
  ADR-0011).
- Custom `as` prop — rejected in favour of `asChild`/Slot composition (D4,
  LQ-521): by default Button renders `<button type="button">`; with `asChild`
  it merges its glass surface onto the single element child (e.g. an `<a>`).

---

**Spec sign-off:** Juan Chavez · 2026-05-26 · LQ-412
