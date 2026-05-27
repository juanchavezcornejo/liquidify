# ADR-0005 · Button as the canonical component spec template

Date: 2026-05-26 · Status: Accepted · LQ-412

## Context

Button is the first component shipped by @liquidify/react. Per CLAUDE.md
§10, a "first component of a new category" spec must be authored by the
Opus tier — its 11-section shape is reused verbatim by every sibling
component via /scaffold and the spec-writer subagent's template loader.

§09 requires every Opus escalation to commit a pointer to its rationale.

## Decision

- `packages/@liquidify/react/src/components/button/spec.md` is the
  canonical spec template. New component specs copy its section ordering,
  voice, and table conventions.
- The viewport matrix in `## Platforms` (3 platforms ✗ 5 viewports) is the
  minimum bar; siblings may add platforms but cannot drop cells.
- The acceptance-criteria block in this spec enumerates every pre-push
  checker the component must pass. Siblings extend it; never shrink it.

## Consequences

- Future /spec runs for siblings (Sonnet tier) load this spec as their
  template, narrowing scope to component-specific deltas.
- Changes to the template require an ADR amendment, not a one-off spec
  rewrite — keeps the family coherent.
