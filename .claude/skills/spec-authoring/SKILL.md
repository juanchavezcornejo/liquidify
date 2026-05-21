# spec-authoring

## Purpose
Author an 11-section `spec.md` that passes `spec_validate.py` on the first try.

## Sections (must match exactly)

| # | Section | Content |
|---|---|---|
| 1 | Identity | Component name, category, platform list |
| 2 | Tier contract | static/dynamic/cinematic, SSR safety per tier |
| 3 | States | Enumerated state machine with transition matrix |
| 4 | Platform variants | iOS/iPadOS/macOS differences per §05 |
| 5 | Layout | Sizing model, spacing tokens, 44pt touch target |
| 6 | Typography | Font tokens, line-height, truncation |
| 7 | Colour | Token refs per state × platform, no raw hex |
| 8 | Motion | Easing, duration, reduced-motion downgrade |
| 9 | Accessibility | ARIA, keyboard, focus management |
| 10 | Dependencies | Sub-components, engine hooks |
| 11 | Open questions | Items requiring human resolution |

## Rules
- Every visual value is `var(--lq-*)` — no raw CSS
- Reference the exact HIG page for each platform variant
- States must include the full transition matrix, not a subset
- After human sign-off, run `spec_lock.py --lock <component>` to generate `spec_locked.json`

## Worked example
See `packages/@liquidify/react/src/components/<existing-component>/spec.md` for a validated example matching this structure.

## Validation
`spec_validate.py` checks: section presence and order, token ref format, platform variant coverage, state matrix completeness. Run it before presenting the spec for human review.
