# ADR-0022 — Enforcement hardening: five new deterministic checkers

- **Status:** Accepted
- **Date:** 2026-06-14
- **Relates to:** [LQ-700] · cleanup harness · ADR-0001 (hook architecture), ADR-0002 (coverage floors), ADR-0011 (provider surface), ADR-0013 (npm distribution), ADR-0016 (API surface), ADR-0021 (shared props base)

## Context

The project's standing principle (ADR-0001, CLAUDE.md) is that a rule which
*can* be deterministically enforced should be — a checker in `scripts/checks/`,
not an item of agent intent that erodes the moment attention lapses. The repo
cleanup surfaced five rules that were either convention-only or asserted at
runtime alone, each of which had already (or could plausibly) regress silently.
This ADR records promoting all five to deterministic pre-commit checkers.

## Decision

**Five new pre-commit checkers are added; each closes a gap where a rule was not
deterministically enforced.** Each entry below summarises the rule from the
checker's own module docstring (the authoritative source).

| Checker | Scope | Rule |
| --- | --- | --- |
| `shared_props_base` | `packages/@liquidify/react/src/components/<name>/<name>.tsx` | Every `<Name>Props` must expose the shared surface props (`className`, `material`, `perf`, `ref`) — directly, via a same-file base, or by `extends`-ing the imported `LiquidComponentProps` (ADR-0021). Heritage resolves across one relative import hop. |
| `token_category` | `packages/@liquidify/tokens/src/raw/<platform>/*.json` | A raw token file may declare only a *known* category, by both filename stem and top-level JSON key — drawn from `CATEGORIES` in `style-dictionary.config.ts` (plus codegen-only `material`/`vibrant`). Stops a typo'd or mis-keyed category (e.g. a radius file feeding a `--lq-colour-*` slot) from being emitted silently. |
| `hook_import_path` | `packages/*/src/**`, `apps/*/src/**` (`.ts` / `.tsx`) | A React hook (`use[A-Z]…`) imported from another `@liquidify/<pkg>` must come through the public barrel (the bare specifier or a declared subpath), never a deep `…/src/…` path. Deep reach bypasses the curated `exports` surface (ADR-0013) and couples to internal layout. |
| `glass_root_stamp` | hand-authored `packages/**/src/**` and `apps/**/src/**` `*.css` (generated CSS skipped) | The `color-scheme` scheme stamp belongs only to `:root` (which must seed `color-scheme: light dark`) and to `<Theme>`'s inline wrapper. No below-root selector block may declare `color-scheme`, or it outranks the scheme `<Theme>` set on an ancestor and the "black text in dark mode" regression returns. The build-time twin of the `glass-css.test.ts` runtime assertions. |
| `coverage_ignore_reason` | `packages/*/src` `.ts` / `.tsx` (tests excluded) | Every `v8` / `c8` / `istanbul ignore` directive must carry a justification — a non-empty parenthetical or a `--` / `:` / em-dash trailing note. A bare ignore silently drops a line from the 100% floor (ADR-0002) with no record of why it is unreachable. |

All five run at `pre-commit` for fast local feedback, alongside the existing
checker set (ADR-0001). They are additive — no existing checker changes.

## Consequences

- Five classes of regression that previously relied on review or runtime tests
  are now caught at commit time, on the changed files of a single commit.
- The enforcement surface grows, but each checker is scoped narrowly (one file
  family, one rule) and documents its own scope and rationale in its docstring —
  the canonical record this ADR points to.
- The standing principle holds: a contributor (human or agent) cannot land a
  prop-base omission, a mis-categorised token, a deep hook reach, a below-root
  scheme pin, or an unexplained coverage ignore without the hook rejecting it.

## Rejected alternatives

- **Leave them as convention / review items.** The exact failures these prevent
  (the dark-mode scheme pin in particular) had already recurred; convention is
  what let them recur.
- **Assert only at runtime (unit / e2e).** `glass_root_stamp` and
  `coverage_ignore_reason` already had runtime cousins, but a build-time checker
  fails the commit before CI spins up and covers files a test run might not load.
