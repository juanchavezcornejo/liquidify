# ADR-0006 · Glass engine fidelity (material × perf refraction)

Date: 2026-06-01 · Status: Accepted

## Context

Pre-LQ-425 the L1 refraction filter was a single static SVG with hard-coded
attributes (`baseFrequency 0.008`, `numOctaves 2`, `displacement scale 24`).
Apple's Liquid Glass varies refraction along two orthogonal axes:

- **Material** — `frosted` is the heavy-blur accessible tier; `regular` is the
  default; `clear` is the showpiece (ADR-0010).
- **Performance budget** — the volatility scope clamps the noise chain to a
  single octave and skips edge lensing at low volatility; high volatility runs
  the full chain.

The fidelity ceiling is **CSS/SVG only — no capture** (ADR-0009): refraction is
SVG `<filter>` displacement; Chrome warps the live backdrop while Safari/Firefox
no-op `url()` in `backdrop-filter` and get frost + the static specular rim, no
warp (§04). The backdrop is never snapshotted or rasterized.

The hard-coded filter cannot model the material or perf axes, so every surface
rendered with the same engine looked visibly wrong against SwiftUI references
and was incapable of grading against the LQ-424 refraction lab.

## Decision

1. **Tokens own the baseline.** The iOS baseline declares its values at
   `packages/@liquidify/tokens/src/raw/ios/glass-engine.json`
   with four keys (`base-frequency`, `num-octaves`, `displacement-scale`,
   `edge-attenuation-radius`). Style Dictionary emits the
   `--lq-glass-engine-*` CSS custom properties at a bare `:root`. (The engine
   ships a single platform — ADR-0012; the macOS / iPadOS sources are archived on
   disk, no longer emitted or read.)

2. **Six filter ids per host.** `<Material>` mounts six SVG filters keyed by
   material × perf:
   `lq-glass-refraction-{frosted,regular,clear}-{low,high}`. The
   `L1_FILTER_ID` constant aliases `regular-low` so any consumer that bypasses
   the data-attribute cascade still gets a working warp.

3. **Material multipliers live in TS.** SVG filter primitives do not accept
   `var()`, so the L1 component reads the engine tokens via
   `getComputedStyle(document.documentElement)` once on mount, multiplies by
   the per-material scalar table, and inlines numeric attrs. Multipliers
   (pure scalars, no unit obligation) are documented inline at
   `packages/@liquidify/glass/src/layers/l1-svg-filter.tsx ·
   MATERIAL_MULTIPLIERS`.

4. **Perf budget is the `<Backdrop type>` volatility scope with per-surface
   override.** `<Backdrop type="static|low|high">` (ADR-0011 · §04) sets the
   subtree default; a per-surface `perf` override applies to one surface.
   `glass.css` selectors on `[data-glass-material][data-glass-perf]` pick the
   matching filter id so surfaces never write a `url()` inline.

5. **Edge lensing is a high-volatility opt-in.** Each `-high` filter adds an
   `feImage` whose `href` is an inline data-URI radial-gradient (transparent
   at centre, opaque at rim). `feComposite operator="in"` keeps the displaced
   output only where the mask is opaque; `feMerge` recombines with
   `SourceGraphic` so the centre passes through unwarped. The attenuation
   radius is the `edge-attenuation-radius` token (fraction of the surface's
   half-extent).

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

8. **Shape-aware-mask and chromatic-stub follow-ups** carry into the §04 shapes
   and fluid work (`--lq-glass-corner-radius` wiring, the per-shape mask
   geometry, and the chromatic subgraph).

## Engine numbers

All values are unitless. The engine ships a single platform — iOS (ADR-0012).
The iOS baseline is the bare `:root` value set; `DEFAULT_ENGINE_TOKENS` is iOS.
The macOS / iPadOS columns below are archived token source — retained on disk,
no longer emitted or read — kept only as the re-open path (§05 · §22).

| Platform | base-frequency | num-octaves | displacement-scale | edge-attenuation-radius |
| -------- | -------------- | ----------- | ------------------ | ----------------------- |
| iOS (live) | 0.010        | 2           | 32                 | 0.50                    |
| iPadOS (archived) | 0.009 | 2           | 26                 | 0.45                    |
| macOS (archived) | 0.008  | 2           | 20                 | 0.40                    |

Material multipliers (TS constants in `l1-svg-filter.tsx`), keyed to the
`frosted · regular · clear` scale (ADR-0010): `frosted` is the heavy-blur
accessible tier, `clear` the showpiece.

| Material | freq multiplier | scale multiplier |
| -------- | --------------- | ---------------- |
| frosted  | 1.20            | 1.45             |
| regular  | 1.00            | 1.00             |
| clear    | 0.85            | 0.65             |

Low volatility clamps `num-octaves` to 1 regardless of the baseline.

## Perf contract

| volatility | octaves     | edge mask | chromatic subgraph | shape-aware mask |
| ---------- | ----------- | --------- | ------------------ | ---------------- |
| low        | 1 (clamped) | omitted   | omitted            | omitted          |
| high       | baseline    | enabled   | stubbed (LQ-426)   | wired (LQ-425)   |

Accessibility colour-remapping (`prefers-contrast`, ADR-0017) is colour-only and
never touches the filter graph; `prefers-reduced-motion` freezes any animation
to the static frame; `forced-colors` and no-`backdrop-filter` fall to the solid
surface ahead of any perf-mode branching — no extra wiring needed.

## Consequences

- The L1 filter is no longer a single static SVG; six filters mount per
  document. Cost is six lightweight `<filter>` elements with two-to-five
  primitives each, all rendered once and shared across every surface.
- `L1_FILTER_ID` literal is `"lq-glass-refraction-regular-low"`. Consumers that
  hard-code a different string see a missing filter and fall back to no warp
  (then no-backdrop-filter degrades to the opaque background, so the surface
  stays legible).
- One token matrix, one `:root` baseline, no platform axis. Reviving a variant
  is a codegen + ADR change (§05 · §22), not a re-derivation.
- LQ-426 activates the chromatic subgraph by editing only
  `l1-svg-filter.tsx`'s `-high` branch and adding a `chromatic-offset` key;
  no consumer changes.
