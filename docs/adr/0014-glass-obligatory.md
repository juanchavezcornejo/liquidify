# ADR-0014 — Glass is obligatory; solid is the accessible/perf floor

- **Status:** Accepted
- **Date:** 2026-06-12
- **Supersedes:** — extends ADR-0004 (styling intent). Relates to ADR-0012 (material a11y scale).
- **Relates to:** [LQ-511] · §24 D3

## Context

Era one treated glass as one styling option among others. §24 makes the Liquid Glass
material the library's identity: every surface is glass by default. The decision a charter
must close is what happens when glass cannot or must not render — and whether a component
may opt out of glass entirely. D3 says it may not; this ADR records the why and the floor.

## Decision

**Glass is obligatory and on by default; "solid" is the only sanctioned non-glass render,
and it is a floor, never a style choice.**

- Every component consumes the engine — `useGlass()` or the `.lq-glass` class (D3). There is
  no glass-less component variant in the catalog.
- The solid surface is the irreducible accessible/perf floor, reached only by the automatic
  fallbacks of ADR-0012 (`prefers-reduced-transparency`, `forced-colors`, no
  `backdrop-filter`) and the §24.8 perf auto-downgrade (animated → static → frosted → solid).
  It is **unnamed** — not a `material` value — so authors cannot select it to defeat the
  material identity.
- Because glass is mandatory, the §24.8 performance mitigations (region budgeting via
  `<Backdrop>`, one shared filter graph, capped blur radius, `content-visibility`) are
  **mandatory, not optional**.

Enforced by `glass_required` (§24.14 P1, pre-commit): every
`react/src/components/*/<Name>.tsx` imports `useGlass` **or** applies `lq-glass`.

## Consequences

- The library's identity is non-negotiable per surface; the a11y/perf escape is the solid
  floor, not an opt-out flag.
- The perf governor (§24.8 · ADR-0013 `<Backdrop>` scope) becomes load-bearing rather than a
  nice-to-have, because there is no "turn glass off" valve to relieve a slow page.

## Rejected alternatives

- **Glass as an opt-in `variant`.** Dilutes the identity that is the adoption wedge (§24.1);
  invites a generic default and re-creates the "looks like everything else" problem.
- **A named `solid` material.** Modelled as a choice, authors would reach for it and defeat
  the material by hand; solid is the *absence* of glass forced by a11y/perf, not a clarity
  tier (ADR-0012).
