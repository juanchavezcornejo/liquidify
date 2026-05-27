# ADR-0007 · Action colors honor WCAG AA, not raw HIG system colors

Date: 2026-05-27 · Status: Accepted · LQ-420

## Context

The spec.md `## Accessibility` section commits Button to WCAG AA contrast
(4.5:1 for the `md` and larger label sizes). The cross-model review on
LQ-420 measured the action colors as initially shipped:

| Pair | Ratio | AA pass |
|------|-------|---------|
| `#ffffff` on systemBlue `#007aff` | 4.02 : 1 | no |
| `#ffffff` on systemRed `#ff3b30`  | 3.55 : 1 | no |
| systemBlue `#007aff` on tinted ≈ light glass | 4.02 : 1 | no |

Apple's own HIG system colors fall below AA at white-on-fill at body size.
The first-component spec promises AA, so the colors as shipped contradict
the spec — and since this is the template, the deviation would propagate
to every action surface in the library.

## Decision

Darken the action fills and the blue label so every (fill, on-fill) pair
meets AA 4.5:1. The shipped values:

| Token | Value | Pair ratio |
|-------|-------|------------|
| `color.action-primary` | `#0062d6` | white on fill = 5.65 : 1 |
| `color.action-destructive` | `#d70015` | white on fill = 5.38 : 1 |
| `color.on-action-tinted` / `color.on-action-plain` | `#0057ad` | blue on light = 7.08 : 1 |

`color.action-secondary`, `color.action-tinted`, `color.action-plain` and
their non-affected labels keep their initial values.

This is a deliberate deviation from raw Apple system colors. The HIG values
remain reachable via the unchanged `color.accent` token if a consumer
explicitly opts out of the AA contract.

## Consequences

- Every action-surface component built on these tokens inherits AA contrast
  by default; the spec's accessibility claim is genuine, not aspirational.
- Visually the surfaces are perceptibly darker than raw systemBlue /
  systemRed; this is the cost of meeting the published contract.
- Per-platform dark-mode and elevated-surface variants will need their own
  AA verification when added; this ADR sets the precedent that "Apple
  shipped it" is not sufficient justification on its own.
