# ADR-0002 — Coverage floors: 100% line / 85% branch on components, mutation probe mandatory

- **Status:** Accepted
- **Date:** 2026-05-20
- **Supersedes:** — (establishes the coverage floors for §12)

## Context

The bible's §12 set component coverage at 75% branch and glass-engine at 90%
branch, alongside a mandatory mutation probe per new test (the Meiklejohn
coverage-theater defence).

The intent of the original floors was to avoid forcing tautological tests by
keeping the bar reachable. With the mutation probe in place as the actual
quality gate, the floor number is no longer the primary defence against
coverage theater — the probe is. Raising the floor therefore costs less than
it would without the probe.

A flat 100% branch was considered and rejected: a typical React component
has 40–80 branches across nullish-coalescing, optional-chains, ternary
prop-passing, and defensive guards. 100% branch forces a test per defensive
branch, many of which are uninteresting and invite tautology even with the
probe.

## Decision

| Package | Line coverage | Branch coverage |
|---|---|---|
| `@liquidify/glass` | 100% | 90% |
| `@liquidify/motion` | 100% | 90% |
| `@liquidify/react` and any future component package | 100% | 85% |
| `@liquidify/tokens` | 100% | 85% |

`@liquidify/motion` (LQ-audit §6.11) is held to the same floor as
`@liquidify/glass` — both are engine-layer packages driving the render loop,
not component surface — and `fresh_coverage` (P0.B3) enforces the same
`scripts/checks/coverage_floor.FLOORS` table this ADR documents; the two
never drift independently.

**Every new test ships with a mutation probe** — a one-line patch to the
implementation that should make the test fail. The probe is captured in the
commit body under a `Mutation-Probe:` trailer. The `commit-msg` hook enforces
its presence for any commit that adds or modifies `*.test.tsx`, `*.test.ts`,
or `*.e2e.spec.ts`.

Coverage is measured by Vitest's v8 provider, output as JSON. As of
LQ-audit P0.B3, `scripts/checks/fresh_coverage.py` is the sole authoritative
generator: one `test:coverage` command per pre-push, writing to a run-
specific directory keyed by the current tree's content hash, executed
immediately before floors are read — stale run directories from earlier
trees are purged first, so a report can never outlive the tree it was
measured against. `scripts/checks/coverage_floor.py` reads the same
`FLOORS` table against whatever summary is already on disk (used outside
the pre-push freshness path, e.g. ad-hoc local runs); both are enforced at
`pre-push`.

## Consequences

- The 100% line floor catches dead code without forcing tautological branch
  tests.
- The 85% / 90% branch floors leave headroom for defensive code that doesn't
  need its own test. `@liquidify/tokens` was originally 80% (straight-line
  config); raised to 85% to establish a single per-package minimum across the
  monorepo. Actual tokens branch coverage is 100% so the bump is free.
- The mutation probe is the load-bearing falsifiability check, not the
  coverage number.
- Missing the floor at pre-push blocks the push; CI (when it arrives)
  enforces the same number with the same script.

## Rejected alternatives

- **Flat 100% branch.** Forces tautological tests; mutation probe load
  doubles; refactors-to-avoid-branches become rational, which is exactly the
  inversion §12 warns about.
- **Keep bible §12 numbers (75% / 90%).** Mutation probe already raises the
  per-test bar; the floor can rise to match without new pain.
