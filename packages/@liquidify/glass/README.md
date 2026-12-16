# @liquidify/glass

CSS/SVG Liquid Glass renderer for `@liquidify/react`. Composites SVG refraction, backdrop blur, and CSS gradient specular highlights into a single glass surface. The engine never captures the backdrop and runs no GPU pass (ADR-0011).

## Layers

L1 · SVG filter (structured lens map + `feDisplacementMap`) — the optical warp (Chrome).  
L2 · CSS `backdrop-filter` — blur and saturation (material frost).  
L3 · CSS gradients + inset shadows — specular highlight and rim.

Safari/Firefox no-op the `url()` lens inside `backdrop-filter`: they render frost + the static specular rim with no warp (§24.3) — an accepted trade, not a bug.

## Unit policy (ADR-0003)

`rem`-primary, tokens-only. All visual values come from `--lq-*` tokens emitted by `@liquidify/tokens`. No raw `px`, `em`, or `pt` in `src/`.

## Install

```bash
pnpm add @liquidify/glass
```

## License

Liquidify is distributed under the Apache License 2.0 with the Commons Clause v1.0. Read the [full terms](./LICENSE), including the restriction on selling the software.
