# @liquidify/tokens

Design tokens for `@liquidify/react`. The Style Dictionary single source of truth — every spatial, typographic, color, and motion value in the library is emitted from this package as a CSS custom property (`--lq-*`) and a TypeScript constant.

## Unit policy (ADR-0003)

`rem`-primary. Spacing, sizing, typography, and radius tokens are emitted as `rem` so they honor browser zoom and Dynamic Type. Source values are declared as HIG `pt` and transformed to `rem` at build time (`13pt → 0.8125rem` at the 16px root).

Raw `px`, `em`, and `pt` are forbidden in `src/` of consumer packages. Tokens are the only sanctioned indirection.

## Allowed units (full table in ADR-0003)

`rem` (primary), `%`, `vh`/`vw`/`dvh`/`svh`/`lvh`, `ch`, `fr`. `em`, raw colors, and inline `style` with non-token values are banned.

## Categories (v0.1)

`space`, `radius`, `font-size`, `line-height`, `letter-spacing`, `font-weight`, `color`, `shadow`, `duration`, `easing`, `z`, `bp`, `hit-target`. Adding a needed value resolves by adding a token, not by inlining.

## Install

```bash
pnpm add @liquidify/tokens
```
