# ADR-0010 — Material scale: frosted · regular · clear, with a11y fallbacks

- **Status:** Accepted
- **Clarified:** 2026-12-01 — LQ-903, bounded recipes and accepted normal-mode contrast limits
- **Date:** 2026-06-11
- **Supersedes:** the earlier `regular · interactive · clear` engine scale and the §06
  `regular · thick · chrome` scale.
- **Relates to:** [LQ-511] · §06 · [ADR-0019] (accessibility is colour-only)

## Context

The single visual axis a consumer chooses is glass *clarity*. The engine once shipped two
different enumerations — `regular · interactive · clear` in the engine, `regular · thick · chrome`
in §06 — neither graded for accessibility. `interactive` named an interaction effect, not a clarity level,
so it folds into the graded scale below rather than surviving as a material. Because glass is
obligatory (D3), the scale must carry the accessibility obligation rather than leaving it to each
author.

## Decision

The `material` scale is **`frosted · regular · clear`**, ordered by visual separation:

| value | render | role |
| --- | --- | --- |
| `frosted` | heavy blur, stronger separation | busy backdrops, subject to contrast review |
| `regular` | standard liquid glass | **default** |
| `clear` | transparent + refractive, least readable | the showpiece |

Set the app default via `<Material default>`; override per element via `material`
(chain `prop ?? context ?? default`).

**Automatic accessibility fallbacks** layer on top of the *authored* value — the component never
opts in:

| Condition | Effective material |
| --- | --- |
| `forced-colors: active` | plain **solid** surface (system palette) |
| no `backdrop-filter` support | plain **solid** surface |
| `prefers-reduced-motion` | freeze any animation to the static frame |

`prefers-contrast: more` and app-forced `IncreaseContrast level="on"` remap
semantic colours and add an opaque, scheme-aware readability fill ([ADR-0019]).
Material selection, blur, warp, and geometry remain unchanged.
`prefers-reduced-transparency` is currently unhandled; it does not select the
increased-contrast palette or change the material.

`solid` is the unnamed, irreducible accessible floor — **not** a `material` value — driven by the
media queries in `glass.css`. Content sits as real DOM above the material.
The `--lq-color-contrast-floor` token does not guarantee readable text over
transparent glass. Normal-mode foregrounds depend on the actual backdrop,
text role, tint and consumer overrides. LQ-903 retains the default palette and
transparency as an accepted design limitation, not a contrast pass.

For normal transparent content, the bounded recipe is primary text over white
in light appearance or black in dark appearance. Secondary text and default
blue action text are not covered by that recipe. Use the existing increased-
contrast scope for the measured primary/secondary/default-blue-action recipe;
its opaque fill is intentional. Neither recipe certifies arbitrary tints,
custom tokens, moving imagery or the full component catalog.

Enforced by `material_scale` (§17 P1, pre-commit): the material enum is `⊆ {frosted, regular,
clear}` — `interactive` is banned in `data-glass-material` selectors, `material-tokens.generated.*`,
and the `MaterialName` union.

## Consequences

- One axis controls clarity. Authors must verify the composed foreground and
  background; selecting `frosted` alone does not establish accessibility.
- Breaking change (no back-compat): `button.tsx`, the material tokens, `glass.css` selectors,
  and the tests change together. A codemod maps `interactive`/`thick`/`chrome` → the nearest of
  the new three.

## Rejected alternatives

- **Keep `interactive`.** It named an interaction effect — orthogonal to clarity. Modelling it as
  a material conflated two axes.
- **Name the solid floor a `material` value.** It is the *absence* of glass, forced by a11y;
  exposing it as a choice invites authors to defeat the material identity by hand.
