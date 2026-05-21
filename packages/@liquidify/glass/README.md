# @liquidify/glass

Four-layer Liquid Glass renderer for `@liquidify/react`. Composites SVG refraction, backdrop blur, CSS gradient specular highlights, and optional WebGL live refraction into a single glass surface.

## Layers

L1 · SVG filter (`feTurbulence` + `feDisplacementMap`) — the optical warp.  
L2 · CSS `backdrop-filter` — blur and saturation (material thickness).  
L3 · CSS gradients + inset shadows — specular highlight and rim.  
L4 · WebGL fragment shader — cinematic tier (opt-in, v0.1 feature flag).

## Unit policy (ADR-0003)

`rem`-primary, tokens-only. All visual values come from `--lq-*` tokens emitted by `@liquidify/tokens`. No raw `px`, `em`, or `pt` in `src/`.

## Install

```bash
pnpm add @liquidify/glass
```
