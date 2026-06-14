# ADR-0014 — iOS-only engine; platform-variant switching removed

- **Status:** Accepted
- **Date:** 2026-06-12
- **Supersedes:** bible §05 (iOS / iPadOS / macOS variant model). Re-amends ADR-0006
  (per-platform engine numbers) and ADR-0007 (`data-platform` ownership).
- **Relates to:** [LQ-531] · §04

## Context

The engine once shipped three platform variants — iOS / iPadOS / macOS — selected by a
`<html data-platform>` attribute. The engine carried that switch end-to-end: per-platform
token sources, generated `:root[data-platform="…"]` CSS, a per-platform lookup table
(`ENGINE_TOKENS_BY_PLATFORM` / `MATERIAL_TOKENS_BY_PLATFORM`), the `EngineTokenPlatform`
type, a `getComputedStyle` read in `l1-svg-filter.tsx`, and a `MutationObserver` on
`data-platform` that repainted refraction on a live platform swap (ADR-0006 §8, ADR-0007).

For v1 the platform-variance surface is not worth its cost: it triples the engine's token
matrix, the generated-CSS scoping, and the test matrix while the library's wedge (§04) is
the iOS Liquid Glass look. There is no public platform prop, so the switch is pure internal
weight.

## Decision

**The engine supports a single platform — iOS. Platform-variant switching is removed; there
is no `data-platform`.** v1, no back-compat.

- The iOS engine + material values become the single `:root` baseline. The engine never reads
  `data-platform`; the `MutationObserver` on it is removed; `DEFAULT_ENGINE_TOKENS` is the iOS
  baseline (was macOS).
- `ENGINE_TOKENS_BY_PLATFORM`, `MATERIAL_TOKENS_BY_PLATFORM`, `EngineTokenPlatform`,
  `MaterialTokenPlatform`, and the per-platform generated CSS scoping are deleted. Codegen
  (`glass-engine.mjs`, `material-tokens.mjs`) reads only `raw/ios/**` and emits one bare
  `:root` block.
- **Token source files are retained.** `packages/@liquidify/tokens/src/raw/{macos,ipados}/**`
  stay on disk as archived source — nothing reads them. They are the re-open path (§22) if a
  platform variant is ever revived.

Enforced by `no_platform_switching` (§17 P1, pre-commit, `packages/*/src/**` +
`scripts/codegen/**`): bans `data-platform`, `*_BY_PLATFORM`, and the `*TokenPlatform` types.
The checker is preventive-green after the cut and fires at touch-time, so it lands in the same
PR as the removal.

## Consequences

- One token matrix, one `:root` baseline, no platform axis in the test matrix (§12.5 collapses
  to viewport-only). The engine is materially smaller.
- ADR-0006's per-platform numbers collapse to the iOS row; ADR-0007's `data-platform`
  ownership clause is void. Both carry a second amendment pointing here.
- macOS/iPadOS remain *archived* token sources, so reviving a variant is a codegen + ADR
  change, not a re-derivation from scratch.

## Rejected alternatives

- **Keep the three variants behind `data-platform`.** Triples the engine/test surface for a
  v1 whose identity is the iOS look; no public prop justified the weight.
- **Delete the macOS/iPadOS token files too.** Loses the authored values; reviving a variant
  would mean re-deriving them. Keeping the source is free.
