# ADR-0006 · Glass engine fidelity (material × perf refraction)

Date: 2026-06-01 · Status: Accepted

## Context

Pre-LQ-425 the L1 refraction filter was a single static SVG with hard-coded
attributes (`baseFrequency 0.008`, `numOctaves 2`, `displacement scale 24`).
Apple's Liquid Glass varies refraction along three orthogonal axes:

- **Material tier** — `regular` is the default; `thick` deepens the warp for
  heavy panes; `chrome` refines it for window-chrome use.
- **Platform** — iOS is the most vivid variant per HIG; iPadOS sits in the
  middle; macOS is the chrome-leaning, subtler variant.
- **Performance budget** — `perf="low"` clamps the noise chain to a single
  octave and skips edge lensing; `perf="high"` runs the full chain.

The hard-coded filter cannot model any of those axes, so every surface
rendered with the same engine on every platform — visibly wrong against
SwiftUI references and incapable of grading against the LQ-424 refraction
lab.

## Decision

1. **Tokens own the platform baseline.** Each of the three platform variants
   declares its baseline at
   `packages/@liquidify/tokens/src/raw/{macos,ios,ipados}/glass-engine.json`
   with four keys (`base-frequency`, `num-octaves`, `displacement-scale`,
   `edge-attenuation-radius`). Style Dictionary emits
   `--lq-glass-engine-*` CSS custom properties under the active platform
   stylesheet.

2. **Six filter ids per host.** `GlassRoot` mounts six SVG filters keyed by
   material × perf:
   `lq-glass-refraction-{regular,thick,chrome}-{low,high}`. The legacy
   `L1_FILTER_ID` constant is now an alias for `regular-low` so any pre-LQ-425
   consumer that bypassed the data-attribute cascade still gets a working
   warp.

3. **Material multipliers live in TS.** SVG filter primitives do not accept
   `var()`, so the L1 component reads the platform tokens via
   `getComputedStyle(document.documentElement)` once on mount, multiplies by
   the per-material scalar table, and inlines numeric attrs. Multipliers
   (pure scalars, no unit obligation) are documented inline at
   `packages/@liquidify/glass/src/layers/l1-svg-filter.tsx ·
   MATERIAL_MULTIPLIERS`.

4. **Perf budget is a `GlassRoot` prop with per-surface override.**
   `GlassRoot perf="low"|"high"` sets the subtree default. `GlassPrimitive
   perf` overrides for one surface. `glass.css` selectors on
   `[data-glass-material][data-glass-perf]` pick the matching filter id so
   surfaces never write a `url()` inline.

5. **Edge lensing is a `perf=high` opt-in.** Each `-high` filter adds an
   `feImage` whose `href` is an inline data-URI radial-gradient (transparent
   at centre, opaque at rim). `feComposite operator="in"` keeps the displaced
   output only where the mask is opaque; `feMerge` recombines with
   `SourceGraphic` so the centre passes through unwarped. The attenuation
   radius is the platform's `edge-attenuation-radius` token (fraction of the
   surface's half-extent).

6. **Shape-aware curvature lives on the host.** `GlassPrimitive` observes
   its element via `ResizeObserver` and writes the measured
   `border-top-left-radius` to `--lq-glass-corner-radius`. The downstream
   `glass.css` refraction mask uses that variable to taper the warp to the
   element's actual curvature; LQ-425 ships the JS wiring and the variable
   contract, with the per-shape mask geometry tuning iterating against the
   LQ-424 lab snapshots.

7. **Chromatic stub deferred.** Each `-high` filter intentionally **does
   not** render the per-channel `feColorMatrix` + split `feDisplacementMap`
   subgraph in LQ-425. LQ-426 will activate it. The stub gate is a
   commented placeholder inside the filter source so the next ticket lands
   the primitives in one isolated diff.

8. **Mutation re-read.** A `MutationObserver` on `<html data-platform>`
   re-reads engine tokens on any platform swap, so the playground's platform
   toolbar repaints refraction without remounting.

## Per-platform numbers

All values are unitless. Authoring source: heuristic-derived from the
pre-LQ-425 baseline (matches macOS exactly) and the HIG platform deltas
recorded in `docs/s05-platform-variants.md`. `tmp/refs/button.md` does not
quote literal turbulence parameters; numbers here are the team's interpretation
of "iOS most vivid → macOS chrome-leaning, subtler" and iterate against the
LQ-424 lab snapshots.

| Platform | base-frequency | num-octaves | displacement-scale | edge-attenuation-radius |
| -------- | -------------- | ----------- | ------------------ | ----------------------- |
| macOS    | 0.008          | 2           | 20                 | 0.40                    |
| iPadOS   | 0.009          | 2           | 26                 | 0.45                    |
| iOS      | 0.010          | 2           | 32                 | 0.50                    |

Material multipliers (TS constants in `l1-svg-filter.tsx`):

| Material | freq multiplier | scale multiplier |
| -------- | --------------- | ---------------- |
| regular  | 1.00            | 1.00             |
| thick    | 1.20            | 1.45             |
| chrome   | 0.85            | 0.65             |

`perf="low"` clamps `num-octaves` to 1 regardless of the platform baseline.

## Perf contract

| perf  | octaves       | edge mask | chromatic subgraph | shape-aware mask |
| ----- | ------------- | --------- | ------------------ | ---------------- |
| low   | 1 (clamped)   | omitted   | omitted            | omitted          |
| high  | platform tok. | enabled   | stubbed (LQ-426)   | wired (LQ-425)   |

Existing accessibility degrades (`prefers-reduced-transparency` and
`prefers-reduced-motion`) still drop the entire `backdrop-filter` chain
ahead of any perf-mode branching — no extra wiring needed.

## Token-bundle scoping (follow-up)

Style Dictionary currently emits every platform's variables to `:root` (one
stylesheet per platform). LQ-425 ships a hand-mirrored lab override at
`apps/playground/src/lab/platform-tokens.css` that scopes only the four
`--lq-glass-engine-*` tokens under `:root[data-platform="…"]` so the lab can
demonstrate per-platform refraction in a single page. A proper Style
Dictionary format that emits every token under `:root[data-platform="…"]`
is follow-up work tracked separately; consumers that need full per-platform
token swapping today still load one stylesheet per platform.

## Consequences

- The L1 filter is no longer a single static SVG; six filters mount per
  document. Cost is six lightweight `<filter>` elements with two-to-five
  primitives each, all rendered once and shared across every surface.
- `L1_FILTER_ID` literal changed from `"lq-glass-refraction"` to
  `"lq-glass-refraction-regular-low"`. Consumers that imported the constant
  see the new value; consumers that hard-coded the string see a missing
  filter and fall back to no warp (then no-backdrop-filter degrades to the
  opaque background, so the surface stays legible).
- Adding a new platform requires only a new `glass-engine.json` source and
  a Style Dictionary rebuild; no engine code changes.
- LQ-426 activates the chromatic subgraph by editing only
  `l1-svg-filter.tsx`'s `-high` branch and adding a `chromatic-offset` key
  per platform; no consumer changes.

## Amendment — 2026-06-11 · LQ-511 (era two · §24)

The fidelity model is capped at a **CSS/SVG ceiling — no capture** (§24 D1/D2 · ADR-0011).
Consequences for this ADR:

- **No WebGL, no L4, no capture.** Refraction is SVG `<filter>` displacement only. Chrome warps
  the live backdrop; Safari/Firefox no-op `url()` in `backdrop-filter` and get frost + the static
  specular rim, **no warp** (§24.3). The backdrop is never snapshotted or rasterized — the
  "cinematic tier" notion is gone.
- **Material re-keys to `frosted · regular · clear`** (ADR-0012), replacing the
  `regular · thick · chrome` axis above. The six filter ids and the `MATERIAL_MULTIPLIERS` table
  re-key accordingly: `frosted` is the heavy-blur accessible tier, `clear` the showpiece. The
  per-platform baseline tokens (`--lq-glass-engine-*`) and the
  `[data-glass-material][data-glass-perf]` selector mechanism are unchanged.
- **Perf framing moves to `<Backdrop>`.** The `perf` axis becomes the `<Backdrop type>`
  volatility scope (`static · low · high`, ADR-0013 · §24.6); the octave-clamp / edge-mask
  contract here still describes the high-vs-low filter graphs.

The shape-aware-mask (§6 above) and chromatic-stub (§7) follow-ups carry forward into the §24.14
P1 (shapes) and P2 (fluid) work.

Where this ADR's body disagrees with this amendment, **the amendment governs**: the
`regular · thick · chrome` multiplier table and the per-platform numbers in "Per-platform
numbers" are read through the re-key (`thick`/`chrome` multipliers reinterpreted onto the
heavy-blur `frosted` and the showpiece `clear`); the per-platform baseline
`--lq-glass-engine-*` tokens are unchanged.

## Amendment — 2026-06-12 · LQ-531 (iOS-only · ADR-0016)

The **per-platform numbers collapse to the iOS row.** v1 ships a single platform (ADR-0016):
the macOS/iPadOS columns of the "Per-platform numbers" table are archived token source, no longer
emitted or read. The engine's `--lq-glass-engine-*` baseline is the iOS values at a bare `:root`
(was the macOS `:root` fallback); `DEFAULT_ENGINE_TOKENS` is iOS. The six-filter material × perf
mechanism, the `feImage`/`feDisplacementMap` lens, and the edge-attenuation contract are otherwise
unchanged — only the platform axis is removed. The §8 `MutationObserver` on `<html data-platform>`
is deleted.
