# ADR-0003 — CSS units: rem-primary, tokens-only, no raw values in component source

- **Status:** Accepted
- **Date:** 2026-05-20
- **Supersedes:** No prior decision in the bible (gap filled)

## Context

The bible commits to Style Dictionary as the token source but does not
specify the CSS unit policy for emitted tokens or the allow-list for raw
values in component source. Without this locked, components drift toward
`px` (the web default) which defeats browser-zoom and Dynamic-Type
accessibility — both required by spec § 6 edge-case obligations.

Apple's HIG references `pt`. The web has no native `pt`. Naïve
`1pt = 1.333px` conversion produces brittle numbers. `rem` scales with the
user's root font size, honors browser zoom, and converts cleanly from HIG
values (`13pt → 0.8125rem` at the 16px default).

## Decision

**Primary unit: `rem`** for all spacing, sizing, typography, and radius
tokens. Style Dictionary transforms convert from HIG-pt source values to
`rem` outputs.

**Allowed units in component source** (`packages/*/src/**`):

| Unit | Permitted? | Where |
|---|---|---|
| `rem` | ✅ | Only via `var(--lq-*)` token references |
| `%` | ✅ | Layout proportions only — explicit, not derived from pt |
| `vh` / `vw` / `dvh` / `svh` / `lvh` | ✅ | Full-bleed surfaces (Sheet, Modal, Toolbar) only |
| `ch` | ✅ | Text-container max-widths only |
| `fr` | ✅ | CSS Grid only |
| `px` | ✗ | Forbidden in component source *and* in token build output |
| `pt` | ✗ | Source only; never emitted to component code |
| `em` | ✗ | Banned — inheritance is hard to reason about |
| Raw colors (`#hex`, `rgb()`, `hsl()`, `oklch()`) | ✗ | Tokens only |
| Inline `style={{ ... }}` | ✗ | Single exception: setting a CSS custom property whose value is itself a `var(--lq-*)` reference |

**Allow-list of paths** where raw values are permitted regardless:

- `packages/@liquidify/tokens/src/raw/**` — the source.
- `apps/playground/**`, `apps/docs/**` — consumer-facing demos.
- `tests/**/__fixtures__/**` — test fixtures.
- `*.test.tsx`, `*.stories.tsx` — test/story scaffolding (component output
  still flows through tokens; surrounding setup can use raw values).
- `__screenshots__/**` — Playwright baselines (PNG, exempt by file type).

**Hook:** `scripts/checks/no_raw_css_units.py` denies violations at
`pre-commit`. The error message names the offending value and suggests the
closest available token (e.g., `8px` → "Did you mean `var(--lq-space-8)`?").

**Token vocabulary** is declared in `packages/@liquidify/tokens/README.md`
and codified in the Style Dictionary config. Categories at v0.1:
`space`, `radius`, `font-size`, `line-height`, `letter-spacing`,
`font-weight`, `color`, `shadow`, `duration`, `easing`, `z`, `bp`,
`hit-target`. Missing a needed value is resolved by adding a token, not by
inlining.

## Consequences

- Components automatically honor browser zoom and Dynamic Type.
- macOS-HIG-pt source values convert deterministically to `rem`; the
  conversion lives in one place (Style Dictionary transform), not at every
  call site.
- The `no_raw_css_units` hook is strict and gives precise error messages
  including the suggested token — friction is bounded.
- Tailwind is not a runtime dependency. The breakpoint *numbers* align with
  Tailwind's convention (`640 / 768 / 1024 / 1280 / 1536` px equivalents)
  because that convention is fine, but they're emitted as `--lq-bp-*` in
  `rem`. Tailwind's viewport names are reused for test matrix labels only.
- Adding a token requires touching `tokens/raw/` + running
  `pnpm --filter @liquidify/tokens build`. The hook will reject inline
  values until the token exists — this is the friction working as intended.

## Rejected alternatives

- **`px` as primary.** Loses browser-zoom scaling; fails spec § 6
  accessibility obligations.
- **`em` as primary.** Inheritance unpredictability; debugging cost too high.
- **Mixed units (rem for type, px for spacing).** Two mental models, two
  scaling behaviors under zoom — exactly the inconsistency that produces
  bugs at 200% zoom.
- **Tailwind as a runtime dep.** Drags in a CSS build pipeline outside Style
  Dictionary; conflicts with the "tokens as single source" rule; pulls
  consumer-visible class names into the package surface.

## Amendments

- **2026-05-25 (LQ-324):** Dropped the `--lq-hairline: max(1px, 0.0625rem)`
  exception. No consumer used it; it muddied the "no raw px in build
  output" promise. The new
  `scripts/checks/no_raw_css_units_in_build.py` checker enforces the
  promise on `packages/@liquidify/tokens/build/web/**/*.css`. If a
  consumer ever needs a sub-pixel hairline, add a `--lq-border-*` token
  in rem rather than re-introducing the exception.
