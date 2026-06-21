---
name: spec-authoring
description: >
  Author a component spec.md that passes spec_validate.py first try — the
  EXACT 11 H2 sections in order, the SwiftUI→React API-mapping table under
  Variants, and the right Sizes boilerplate for sizable vs non-sizable
  controls. Use in the plan-spec phase, or whenever writing/reviewing a
  component spec.md.
---

# spec-authoring

## The 11 sections (exact names, exact order — spec_validate enforces this)

`spec_validate.py` requires exactly these 11 `##` H2 sections, in this order,
each with ≥1 non-blank line. Extra H3 (`###`) subsections are allowed.

| # | `## Section` | Content |
|---|---|---|
| 1 | Purpose | What the control is; the SwiftUI analogue it mirrors. |
| 2 | Anatomy | DOM/structure: root element, the moving element, glass surface. |
| 3 | Variants | The visual/behavioural variants **+ the API-mapping table (below)**. |
| 4 | States | Enumerated state machine + the full transition matrix. |
| 5 | Sizes | The size axis (see boilerplate below for sizable vs not). |
| 6 | Interaction | Pointer/keyboard/drag; the controlled triad (ADR-0015). |
| 7 | Accessibility | ARIA role, keyboard map, focus, announcements (ADR-0019). |
| 8 | Tokens | Every `var(--lq-*)` the component reads; the `--lq-<name>-pad`. |
| 9 | Platforms | iOS/iPadOS/macOS differences; the §05 precedence model. |
| 10 | Acceptance criteria | Falsifiable, checkable bullets. |
| 11 | Out of scope | Explicitly deferred surface. |

## API mapping — required H3 under `## Variants` (E1)

Every spec carries a `### SwiftUI → React prop map` table under Variants, so the
public API is a deliberate translation of Apple's. Build it by WebFetching
`developer.apple.com/documentation/swiftui/<component>` (the component-researcher
phase does this) and mapping each SwiftUI initialiser/modifier to our prop:

```
### SwiftUI → React prop map

| SwiftUI `<Control>` | React `<Control>` | Notes |
|---------------------|-------------------|-------|
| `value: Binding<V>` | `value` / `defaultValue` | controlled triad (ADR-0015) |
| `label: () -> Label` | `aria-label` / `aria-labelledby` | accessible name |
| …                   | …                 | … |
```

See `components/slider/spec.md` for the worked exemplar.

## Sizes boilerplate (E2)

- **Sizable** (Segmented, Button): document the supported subset as an
  `Extract<Size, …>` with a Size × geometry table; `regular` default.
- **Not sizable** (a control with fixed geometry): the `## Sizes` section still
  exists (it is required) but states the absence cleanly:
  > **Not sizable.** `<Name>Props extends ControlProps` (ADR-0023) — no `size`
  > axis; geometry is fixed. On coarse pointers the hit target clamps up to
  > `--lq-hit-target-touch` (44pt).

## Rules

- Mirror the **Toggle** exemplar's conventions: `extends ControlProps` /
  `SizedControlProps` (+ `TintableControlProps` when tinted), `tint?: LiquidColor`
  (ADR-0024), one `--lq-<name>-pad` token feeding both axes (ADR-0026), glass on
  the moving element only.
- Every visual value is a `var(--lq-*)` token — no raw units/colours (ADR-0003/0025).
- States list the FULL transition matrix, not a subset.
- After human sign-off, lock the spec (`spec.lock`) and git-track it with the impl
  (`spec_tracked`).

## Validation

Run `python3 scripts/check.py --stage pre-commit --paths <path>/spec.md` —
`spec_validate` checks section presence, exact names, order, and non-empty
content. Green before presenting for human review.
