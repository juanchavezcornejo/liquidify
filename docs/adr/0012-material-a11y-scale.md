# ADR-0012 — Material scale: frosted · regular · clear, with a11y fallbacks

- **Status:** Accepted
- **Date:** 2026-06-11
- **Supersedes:** the era-one `regular · interactive · clear` engine scale and the §06
  `regular · thick · chrome` scale.
- **Superseded in part by:** [ADR-0021] (LQ-534) — the `prefers-contrast` /
  `prefers-reduced-transparency` **material demotion** below is withdrawn:
  accessibility is colour-only and never changes the material, blur, or warp.
  The `forced-colors` and no-`backdrop-filter` solid floors remain in force.
- **Relates to:** [LQ-511] · §24 D6

## Context

The single visual axis a consumer chooses is glass *clarity*. Era one shipped two different
enumerations — `regular · interactive · clear` in the engine, `regular · thick · chrome` in §06 —
neither graded for accessibility. `interactive` named an interaction effect, not a clarity level,
so it folds into the graded scale below rather than surviving as a material. Because glass is
obligatory (D3), the scale must carry the accessibility obligation rather than leaving it to each
author.

## Decision

The `material` scale is **`frosted · regular · clear`**, accessibility-graded:

| value | render | role |
| --- | --- | --- |
| `frosted` | heavy blur, high contrast, most readable | the accessible tier |
| `regular` | standard liquid glass | **default** |
| `clear` | transparent + refractive, least readable | the showpiece |

Set the app default via `<Material default>`; override per element via `material`
(chain `prop ?? context ?? default`).

**Automatic accessibility fallbacks** layer on top of the *authored* value — the component never
opts in:

| Condition | Effective material |
| --- | --- |
| ~~`prefers-reduced-transparency` / `prefers-contrast: more`~~ → demote to `frosted` | **withdrawn — see [ADR-0021]; a11y is colour-only** |
| `forced-colors: active` | plain **solid** surface (system palette) |
| no `backdrop-filter` support | plain **solid** surface |
| `prefers-reduced-motion` | freeze any animation to the static frame |

`solid` is the unnamed, irreducible accessible floor — **not** a `material` value — driven by the
media queries in `glass.css`. Content always sits as real DOM above the material and meets WCAG AA
via `--lq-color-contrast-floor`; translucent fills never drop below it.

Enforced by `material_scale` (§24.14 P1, pre-commit): the material enum is `⊆ {frosted, regular,
clear}` — `interactive` is banned in `data-glass-material` selectors, `material-tokens.generated.*`,
and the `MaterialName` union.

## Consequences

- One graded axis covers both clarity and the a11y obligation; the accessible tier is reached by
  default media queries, not author effort.
- Breaking change (v1, no back-compat): `button.tsx`, the material tokens, `glass.css` selectors,
  and the tests change together. A codemod maps `interactive`/`thick`/`chrome` → the nearest of
  the new three.

## Rejected alternatives

- **Keep `interactive`.** It named an interaction effect — orthogonal to clarity. Modelling it as
  a material conflated two axes.
- **Name the solid floor a `material` value.** It is the *absence* of glass, forced by a11y;
  exposing it as a choice invites authors to defeat the material identity by hand.
