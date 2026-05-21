# @liquidify/tokens

Design tokens for the Liquid Glass component system. Powered by [Style Dictionary](https://amzn.github.io/style-dictionary/).

## Unit policy

This package follows ADR-0003: **`rem` is the primary unit** for all spacing, sizing, typography, and radius values. HIG `pt` source values are converted to `rem` by the Style Dictionary transform. Raw `px`, `em`, and `pt` are forbidden in component source — enforced at pre-commit by `no_raw_css_units.py`.

## Categories

`space` · `radius` · `font-size` · `line-height` · `letter-spacing` · `font-weight` · `color` · `shadow` · `duration` · `easing` · `z` · `bp` · `hit-target`

## Platform variants

macOS (most permissive type ramp), iOS (tighter ramp), iPadOS (platform-specific sizing). Selected explicitly via `<PlatformProvider>`, never auto-detected.

## Install

```bash
pnpm add @liquidify/tokens
```
