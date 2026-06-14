# ADR-0010 — Material scale: frosted · regular · clear, with a11y fallbacks

- **Status:** Accepted
- **Date:** 2026-06-11
- **Supersedes:** the era-one `regular · interactive · clear` engine scale and the §06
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
| `forced-colors: active` | plain **solid** surface (system palette) |
| no `backdrop-filter` support | plain **solid** surface |
| `prefers-reduced-motion` | freeze any animation to the static frame |

`prefers-contrast: more` and `prefers-reduced-transparency` never change the
material: accessibility is colour-only and leaves blur, warp, and specular
untouched ([ADR-0019]). Those preferences remap each colour token to its
increased-contrast (`-ic`) sibling; the glass engine is never demoted.

`solid` is the unnamed, irreducible accessible floor — **not** a `material` value — driven by the
media queries in `glass.css`. Content always sits as real DOM above the material and meets WCAG AA
via `--lq-color-contrast-floor`; translucent fills never drop below it.

Enforced by `material_scale` (§17 P1, pre-commit): the material enum is `⊆ {frosted, regular,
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
