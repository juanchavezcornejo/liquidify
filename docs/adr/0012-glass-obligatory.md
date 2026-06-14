# ADR-0012 — Glass is obligatory; solid is the accessible/perf floor

- **Status:** Accepted
- **Date:** 2026-06-12
- **Supersedes:** — extends ADR-0004 (styling intent). Relates to ADR-0010 (material a11y scale).
- **Relates to:** [LQ-511] · §04 D3

## Context

The Liquid Glass material is the library's identity: every surface is glass by default.
The decision this closes is what happens when glass cannot or must not render — and whether
a component may opt out of glass entirely. It may not; this ADR records the why and the floor.

## Decision

**Glass is obligatory and on by default; "solid" is the only sanctioned non-glass render,
and it is a floor, never a style choice.**

- Every component consumes the engine — `useGlass()` or the `.lq-glass` class (D3). There is
  no glass-less component variant in the catalog.
- The solid surface is the irreducible accessible/perf floor, reached only by the automatic
  fallbacks of ADR-0010 (`prefers-reduced-transparency`, `forced-colors`, no
  `backdrop-filter`) and the §04 perf auto-downgrade (animated → static → frosted → solid).
  It is **unnamed** — not a `material` value — so authors cannot select it to defeat the
  material identity.
- Because glass is mandatory, the §04 performance mitigations (region budgeting via
  `<Backdrop>`, one shared filter graph, capped blur radius, `content-visibility`) are
  **mandatory, not optional**.

Enforced by `glass_required` (§17 P1, pre-commit): every
`react/src/components/*/<Name>.tsx` imports `useGlass` **or** applies `lq-glass`.

## Consequences

- The library's identity is non-negotiable per surface; the a11y/perf escape is the solid
  floor, not an opt-out flag.
- The perf governor (§04 · ADR-0011 `<Backdrop>` scope) becomes load-bearing rather than a
  nice-to-have, because there is no "turn glass off" valve to relieve a slow page.

## Rejected alternatives

- **Glass as an opt-in `variant`.** Dilutes the identity that is the adoption wedge (§04);
  invites a generic default and re-creates the "looks like everything else" problem.
- **A named `solid` material.** Modelled as a choice, authors would reach for it and defeat
  the material by hand; solid is the *absence* of glass forced by a11y/perf, not a clarity
  tier (ADR-0010).
