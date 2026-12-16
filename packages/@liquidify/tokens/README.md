# @liquidify/tokens

Single source of truth for `@liquidify/react` sizing, colour, type, and
motion. Style Dictionary builds the **iOS baseline** — the only shipped
design language (ADR-0014) — from per-category JSON. `rem`-primary; `pt`
is source-only and converted at build time. Full policy: **ADR-0003**.

## Build

```bash
pnpm --filter @liquidify/tokens build      # → build/web/ios/{variables.css,tokens.json}
pnpm --filter @liquidify/tokens verify-gate # end-to-end done-gate probe
```

`build/web/{variables.css,tokens.json}` (no suffix) and the
`./variables.css` package export are the iOS artifacts; the
`exported_platform_token_identity` gate byte-compares them against the
generated iOS CSS on every commit. macOS/iPadOS sources stay archived
and unread by the build. Checker scripts read the manifest to suggest
tokens and validate `var(--lq-*)` refs.

## Categories (v0.1, locked by ADR-0003)

`space` `radius` `font-size` `line-height` `letter-spacing` `font-weight`
`color` `shadow` `duration` `easing` `z` `bp` `hit-target`. Add a value by
editing `src/raw/ios/<category>.json` and rebuilding — inlining a
raw value in component source is rejected by `no_raw_css_units`.

iOS baseline values: body 17pt, hit-target 44pt (2.75rem). Colour is
light-only in v0.1 (dark layer: LQ-326).

## License

Liquidify is distributed under the Apache License 2.0 with the Commons Clause v1.0. Read the [full terms](./LICENSE), including the restriction on selling the software.
