# ADR-0006 · Button spec amendment — semantic token vocabulary

Date: 2026-05-26 · Status: Accepted · LQ-417

## Context

The locked Button spec (LQ-412, ADR-0005) referenced a component-scoped
token vocabulary that did not exist in `@liquidify/tokens` and contradicted
the package's stated design philosophy:

- It named `--lq-button-h-*`, `--lq-button-px-*`, `--lq-typography-*`,
  `--lq-radius-button`, `--lq-color-action-*-{bg,fg}`, and
  `--lq-glass-*` tokens. None were emitted by the tokens build.
- The tokens package is deliberately a **flat semantic scale** ("Adding a
  needed value resolves by adding a token, not by inlining" — package
  TSDoc). Component-scoped tokens were never part of that model.

Implementing Button against the locked spec produced a component whose
`data-variant` / `data-size` attributes were set but visually inert: no
token vocabulary backed them and no stylesheet consumed them. The unit
suite passed (it asserts attribute presence), but the visual contract in
`## Variants` / `## Sizes` was unrealised.

The §11 amendment protocol requires that any change to a locked spec be
accompanied by an ADR and a re-signed `spec.lock`. This ADR is that record.

## Decision

1. **Semantic, not component-scoped, tokens.** Button composes its styling
   from the shared scale. The genuinely-missing semantic primitives were
   added to `@liquidify/tokens` (LQ-417): two motion durations —
   `duration.fast` (120ms) and `duration.snappy` (80ms) — and the
   role-based action color set
   `color.action-{primary,secondary,tinted,destructive,plain}` plus their
   `color.on-action-*` labels (10 colors). Geometry reuses the existing
   `space`, `radius`, `font-size`, and `hit-target` scales — no button
   tokens.

2. **`spec.md` amended** (this commit) so `## Sizes` and `## Tokens` name
   only tokens the build emits. `spec.lock` is re-signed against the new
   byte stream.

3. **Component CSS lives in a shared package stylesheet.** Because the
   5-file-per-component rule has no room for a `button.css`, variant/size
   styling that consumes `[data-variant]` / `[data-size]` lives in
   `packages/@liquidify/react/src/styles.css` — the react-package analogue
   of the engine's `glass.css`. This keeps the 5-file rule intact while
   giving the data attributes real visual substance.

## Consequences

- The Button spec is now implementable against real tokens; variants and
  sizes are visually distinct.
- Sibling components inherit the semantic-composition pattern: they reach
  for shared tokens and add their selectors to the shared stylesheet rather
  than minting component tokens or co-located CSS.
- ADR-0005's "spec is the template" still holds; this ADR corrects the
  template's token vocabulary before further components copy it.
- Follow-up: dark-mode and per-platform action-color overrides are out of
  scope for v0.1 and tracked separately.
