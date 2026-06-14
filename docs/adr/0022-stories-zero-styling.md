# ADR-0022 — Component-catalog stories carry no bespoke styling

- **Status:** Accepted
- **Date:** 2026-06-14
- **Relates to:** [LQ-534] · [ADR-0018] (story taxonomy) · [ADR-0003] (tokens-only)

## Context

Storybook is the catalog the library is judged by. When a story carries its own
inline `style`/`className` and scheme-locked colour literals, two things rot:
the demo stops being a 1:1 view of the real component + engine (the recurring
"black text in dark mode" class — a story forced `system-ui` and a hardcoded
`rgba(0,0,0,.55)` caption), and the catalog drifts into a pile of bespoke
one-off layouts. WS-A–D fixed the engine so text flips and inherits the library
font; the stories must not re-break it locally.

Two kinds of Storybook page exist, and they are NOT the same:

1. **Component-catalog stories** — one per real/lab component
   (`Controls/` · `Presentational/`, ADR-0018), demonstrating the component
   uniformly. These are the library's shop window.
2. **Dev-tooling inspectors** — `Engine`, `Motion`, `Tokens`: bespoke
   engineering instruments (e.g. `Tokens` renders a swatch per design token via
   `var(<name>)`, with computed-value readouts). Their styling *is* their
   function; collapsing them into generic primitives would just relocate
   bespoke CSS into the package and make worse tools.

## Decision

**Component-catalog stories carry no inline `style` and no `className`.** Layout
and captions come only from the sanctioned `story-kit` primitives
(`Stack`, `Row`, `Caption`, `StorySection`), which are token-driven and
theme-correct. Text colour anywhere a story or lab demo sets it must be
theme-aware — a `light-dark()` expression or a `var(--lq-color-*)` token, never a
raw scheme-locked literal.

**Dev-tooling inspectors (`Engine`/`Motion`/`Tokens`) are exempt** from the
no-styling rule — they may keep their bespoke inline styling. They are still
expected to be theme-correct where practical, but are not forced through the
catalog primitives.

Enforced deterministically (pre-commit):

| Checker | Scope | Rule |
| --- | --- | --- |
| `no_story_styling` | `apps/playground/src/stories/components/**` + `packages/@liquidify/react/src/components/**/*.stories.tsx` | no inline `style={`, no `className=` |
| `theme_aware_color` | the catalog stories above **+** `apps/playground/src/lab/**` (lab demos) | a text `color:` may not be a raw literal unless inside `light-dark()`; use a token or `light-dark()` |

`Engine`/`Motion`/`Tokens` (`apps/playground/src/stories/*.stories.tsx`, top
level) match neither scope and are the documented carve-out.

## Consequences

- Catalog stories stay a faithful, theme-correct view of the real components;
  the dark-mode/font regressions cannot re-enter through a story.
- New shared layout needs are met by extending `story-kit` (a PR adds a
  primitive), not by inline CSS in a story.
- The token inspector and engine/motion demos keep their bespoke instruments.

## Rejected alternatives

- **Strict everywhere (de-style the inspectors too).** Would force bespoke
  `Swatch`/`TokenRow`/`Grid` primitives into the package for a single page each
  and produce worse tools — styling there is intrinsic, not incidental.
- **No enforcement, convention only.** The exact regression this prevents
  already happened twice; a checker is the only thing that holds.
