# Button as the canonical component spec template

Authored: 2026-05-26 · LQ-412

## Context

Button is the first component shipped by `@liquidify/react`. Per CLAUDE.md
§10, a "first component of a new category" spec is authored by the Opus
tier — its 11-section shape is reused verbatim by every sibling component
via `/scaffold` and the spec-writer subagent's template loader.

## Decision

- `packages/@liquidify/react/src/components/button/spec.md` is the canonical
  spec template. New component specs copy its section ordering, voice, and
  table conventions.
- The viewport matrix in `## Platforms` (3 platforms × 5 viewports) is the
  minimum bar; siblings may add platforms but cannot drop cells.
- The acceptance-criteria block enumerates every pre-push checker the
  component must pass. Siblings extend it; never shrink it.

## Consequences

- Future `/spec` runs for siblings (Sonnet tier) load this spec as their
  template, narrowing scope to component-specific deltas.
- Changes to the template require an amendment note (in this file) plus a
  re-signed `spec.lock` — keeps the family coherent without consuming a
  library-wide ADR slot.
