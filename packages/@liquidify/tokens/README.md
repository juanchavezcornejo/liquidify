# @liquidify/tokens

Single source of truth for `@liquidify/react` sizing, colour, type, and
motion. Style Dictionary builds three platform variants (macOS, iOS,
iPadOS) from per-category JSON. `rem`-primary; `pt` is source-only and
converted at build time. Full policy: **ADR-0003**.

## Build

```bash
pnpm --filter @liquidify/tokens build      # → build/web/<platform>/{variables.css,tokens.json}
pnpm --filter @liquidify/tokens verify-gate # end-to-end WS3 done-gate probe
```

`build/web/{variables.css,tokens.json}` (no suffix) are macOS snapshots;
`build/tokens.ts` carries macOS TS declarations. Checker scripts read
the manifest to suggest tokens and validate `var(--lq-*)` refs.

## Categories (v0.1, locked by ADR-0003)

`space` `radius` `font-size` `line-height` `letter-spacing` `font-weight`
`color` `shadow` `duration` `easing` `z` `bp` `hit-target`. Add a value by
editing `src/raw/<platform>/<category>.json` and rebuilding — inlining a
raw value in component source is rejected by `no_raw_css_units`.

Variants diverge for real: macOS body 13pt / hit-target 28pt;
iOS+iPadOS body 17pt / hit-target 44pt. `verify-gate` fails if any two
variants collapse to identical CSS. Colour is light-only in v0.1 (dark
layer: LQ-326).
