# ADR-0025 — Absolute units forbidden; component lengths are tokens-only

- **Status:** Accepted
- **Date:** 2026-06-14
- **Relates to:** [LQ-710] · component era · ADR-0003 (CSS units, rem-primary, tokens-only), ADR-0023 (control hierarchy), ADR-0024 (restricted colour palette)

## Context

ADR-0003 established the tokens-only rule for component CSS — rem-primary, no
raw values in component source — and the `no_raw_css_units` checker enforced
it. But the checker's length sweep only covered `px`, `em`, and `pt`. The other
absolute CSS length units — `cm`, `mm`, `pc`, `in` — were untyped by the rule
and could land silently. They are vanishingly rare in screen CSS, which is
exactly why they would slip past review unnoticed; a single `0.5in` inset is a
non-responsive, non-token value that breaks the rem-based cascade the engine
reads, with nothing to catch it.

The principle is simple and already locked (ADR-0003, CLAUDE.md): every length
and every colour in component source is a relative, token-bound value. The only
relative length unit allowed is `rem`, surfaced through `var(--lq-*)` tokens;
no absolute unit belongs in component source at all. This ADR records closing
the unit gap so the rule is complete, not partial.

## Decision

**Component CSS uses only relative, token-bound values: every length is a
`var(--lq-*)` token (rem-based) and every colour is a `--lq-color-*` token. No
absolute unit — `px`, `pt`, `em`, `cm`, `mm`, `pc`, `in` — appears anywhere in
component source.** (`em`, though relative, stays banned: `rem` is the one
relative unit allowed, so a length tracks the root scale, not a local
font-size.)

This extends and tightens ADR-0003 by completing its length coverage. The
`no_raw_css_units` checker now denies the full absolute-length set:

- `px`, `pt`, `em` — already flagged (ADR-0003), each with its own message and
  token suggestion;
- `cm`, `mm`, `pc`, `in` — newly denied via a secondary absolute-length sweep,
  each reported as "absolute length units are banned (ADR-0003)." The `in`
  matcher requires a digit immediately abutting the unit and a non-word,
  non-dot character before the number, so it never matches inside a word
  (`margin`, `inset`) or a token value;

alongside the checker's existing denials of raw colours (`#hex`, `rgb(a)`,
`hsl(a)`, `oklch(...)`), Tailwind utilities / directives, and inline
`style={{…}}` (exempt only when it sets `--lq-*` custom properties to
`var(--lq-*)` references). The allow-list is unchanged — generated CSS, the
tokens package raw sources, the playground, fixtures, tests, and stories remain
exempt.

## Consequences

- The "no absolute length unit" rule is now complete: all seven units are
  caught at pre-commit on a single commit's changed files, not just the three
  ADR-0003 originally listed.
- A component author cannot land a non-responsive `cm` / `mm` / `pc` / `in`
  length that escapes the rem-based token cascade; the checker names the closest
  `var(--lq-*)` token in its suggestion where one exists.
- The rule is purely additive to ADR-0003 and the prior `no_raw_css_units`
  behaviour — no existing allowance changes, only the gap closes.

## Rejected alternatives

- **Leave `cm` / `mm` / `pc` / `in` to review.** Their very rarity is what lets
  them slip past a human reviewer; the cost of a regression (a non-token,
  non-responsive length in shipped component CSS) is exactly what ADR-0003 set
  out to make impossible.
- **Ban `em` as well as absolute units but allow `cm`/`in` for print
  contexts.** This is a screen component library; there is no print surface in
  component source, so no absolute unit has a legitimate use there.
