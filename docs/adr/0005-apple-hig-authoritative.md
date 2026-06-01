# ADR-0005 · Apple HIG and design tokens are authoritative

Date: 2026-05-27 · Status: Accepted

## Context

`@liquidify/react` renders Apple's Liquid Glass material with SwiftUI-grade
fidelity (CLAUDE.md). The shipped HIG system colors (systemBlue `#007aff`,
systemRed `#ff3b30`, …), HIG geometry ratios, and HIG motion timings are
the design contract.

Some HIG color pairings fall short of WCAG AA 4.5:1 at body size — e.g.
`#fff` on systemBlue measures 4.02:1. The first Button implementation
(LQ-417) darkened the action fills to meet AA; that deviated silently from
Apple's published values and was reverted on direction. Consumers needing
AA-strict palettes override the affected tokens themselves.

Two enforcement gaps surfaced from that decision:

1. Nothing in the codebase states the policy. The next contributor (human
   or agent) re-discovers it from scratch and is liable to re-darken.
2. The e2e gate uses `axe-core/playwright` and by default treats any
   `color-contrast` violation as a blocking failure. A stock HIG-rendered
   Button would fail its own gate even though the contrast deficit is the
   sanctioned default.

## Precedence

When two authorities disagree about a default value, the higher rank wins.
This precedence is explicit so neither human nor agent re-litigates it per
component.

| Rank | Authority                              | Scope                                                              |
| ---- | -------------------------------------- | ------------------------------------------------------------------ |
| 1    | Apple HIG                              | Default colors, geometry ratios, motion timings, platform behaviour |
| 2    | `@liquidify/tokens` semantic scale     | The single style API consumed by component source                  |
| 3    | `axe-core` automated a11y rules        | Non-contrast violations block; `color-contrast(-enhanced)` warn-only |

Consequence: a stock HIG render that fails axe `color-contrast` is **expected
behaviour**, not a regression. The axe warning is the documented signal so
that consumers needing AA-strict palettes know exactly which tokens to
override. Reviewers who hit a `[axe · HIG-warn]` line in CI output should not
file it as a defect — the lower-rank authority is correctly deferring.

## Decision

1. **Apple HIG is the source of truth** for default token values, geometry
   ratios, motion timings, and platform precedence (§05). Token values in
   `packages/@liquidify/tokens/src/raw/{macos,ios,ipados}/` reflect HIG
   verbatim except where HIG itself does not specify a value (then derive
   from the nearest HIG primitive and note the derivation in the token's
   `$description`).

2. **Design tokens are the only style API.** Components reach for
   `var(--lq-*)` exclusively. Raw colors / `px` / `rem` / `em` / `pt` in
   package `src/` are forbidden; pre-commit `no_raw_css_units.py` already
   enforces this. No component-scoped tokens — semantic shared scale only
   (see component-level `docs/components/<name>/token-vocabulary.md`).

3. **Accessibility deviations from HIG warn, never block.** `axe-core`
   `color-contrast` (and `color-contrast-enhanced`) violations on
   tokenised surfaces surface as `[axe · HIG-warn]` log lines and do not
   fail the e2e gate. Non-contrast a11y violations (missing labels,
   invalid ARIA, redundant roles, focus traps, etc.) still block.
   Component e2e specs MUST use the shared helper
   `packages/@liquidify/react/src/test-utils/axe.ts ·
   runAxeWithHigPolicy(page, selector)` instead of calling `AxeBuilder`
   directly; it is the single sanctioned wrapper.

4. **Consumer override path.** AA-strict consumers redefine the relevant
   `--lq-color-action-*` / `--lq-color-on-action-*` tokens in their own
   stylesheet. A library-wide AA-strict palette is a planned follow-up
   but is opt-in, never the default.

## Enforcement

- Pre-commit `no_raw_css_units.py` rejects raw colors / units anywhere
  outside `packages/@liquidify/tokens/src/raw/**`.
- Pre-commit `token_refs_exist.py` rejects `var(--lq-*)` references the
  tokens build does not emit.
- E2E `runAxeWithHigPolicy` partitions axe violations: contrast → warn,
  everything else → block.

## Consequences

- Button (and every future action surface) ships HIG-true defaults that
  may log WCAG AA color-contrast warnings; this is intentional.
- Consumer overrides remain trivial — one CSS rule per token replaces the
  HIG color with an AA-passing one.
- The e2e gate stays meaningful: non-contrast a11y regressions still fail
  the build.
- Direct `AxeBuilder` use in component e2e is a code-review smell; a
  follow-up checker may enforce the helper-only rule deterministically.
