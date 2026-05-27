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

| Variant      | Use                                          |
|--------------|----------------------------------------------|
| `primary`    | Default. The single most-likely action.      |
| `secondary`  | Alternate action; lower visual weight.       |
| `tinted`     | Tinted glass (color-flooded); neutral verbs. |
| `destructive`| Irreversible / data-loss actions.            |
| `plain`      | Text-only glass; inline / list-row actions.  |

Exactly one variant per Button. Default `primary`.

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
visually exhaustive (5 ✗ 6 = 30) and exercised by the test matrix.

## Sizes

| Size      | Height token         | Padding-x token         | Label class           |
|-----------|----------------------|-------------------------|-----------------------|
| `sm`      | `--lq-button-h-sm`   | `--lq-button-px-sm`     | `--lq-typography-sm`  |
| `md`      | `--lq-button-h-md`   | `--lq-button-px-md`     | `--lq-typography-md`  |
| `lg`      | `--lq-button-h-lg`   | `--lq-button-px-lg`     | `--lq-typography-lg`  |

Default `md`. No size below `sm` (44pt hit target floor on touch platforms).

## Interaction

- Pointer: hover/press/release per the State table.
- Keyboard: `Space` / `Enter` activates; `Tab` focuses; arrow keys do nothing.
- Touch: 44pt minimum hit target on iOS/iPadOS; tap activates.
- Loading: clicks suppressed (no-op handler) while `loading=true`.
- Disabled: not focusable; pointer-events: none.
- Motion: all state transitions ≤120ms with `--lq-easing-standard`; honours
  `prefers-reduced-motion: reduce` (durations collapse to 0ms).

## Accessibility

- WAI-ARIA: implicit role `button` via `<button>`. No explicit `role` prop.
- Disabled state uses native `disabled` (not `aria-disabled`); loading uses
  `aria-busy="true"` and keeps focusability.
- Label is the accessible name (`aria-label` overrides when icon-only — not
  this component; see IconButton).
- Focus ring meets WCAG 2.2 SC 2.4.13 minimum thickness via the glass layer.
- Contrast (label vs. resolved glass surface) meets WCAG AA 4.5:1 for `md`
  and above; verified in step-09 visual review.
- Keyboard activation matches the WAI-ARIA Button pattern verbatim.

## Tokens

All styling derived from `@liquidify/tokens` CSS variables — no raw units.

Used: `--lq-button-h-{sm,md,lg}`, `--lq-button-px-{sm,md,lg}`,
`--lq-typography-{sm,md,lg}`, `--lq-radius-button`,
`--lq-color-action-{primary,secondary,tinted,destructive,plain}-{bg,fg}`,
`--lq-color-action-*-disabled-{bg,fg}`, `--lq-duration-fast`,
`--lq-duration-snappy`, `--lq-easing-standard`,
`--lq-glass-{highlight,refraction,tint,shadow}-{standard,cinematic}`.

Tokens are referenced via `var(--lq-…)` only; introduce no new tokens in this
component PR — open a follow-up if a gap is found.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Every cell exercised in the Playwright screenshot matrix (step 08).

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; screenshot diff vs. Figma
   reference < 1.5% macro / 0.5% per-pixel on every (platform, viewport)
   cell of the matrix.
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
- Cinematic-tier (WebGL) shaders — gated behind LQ-407 feature flag, off
  by default in v0.1.
- Custom `as` prop / polymorphic rendering — explicitly rejected; Button
  always renders `<button type="button">`.

---

**Spec sign-off:** Juan Chavez · 2026-05-26 · LQ-412
