# ADR-0013 — Provider surface: Theme · Material · Backdrop, plus asChild

- **Status:** Accepted
- **Date:** 2026-06-11
- **Supersedes:** bible §05 (`PlatformProvider`) and §06 (per-component-only `asChild`).
- **Relates to:** [LQ-511] · §24 D4, D7

## Context

Era one exposed a single `<PlatformProvider>` (already 0 files in code) and treated `asChild` as
a per-component opt-in (§06). Era two needs orthogonal, nestable scopes for colour scheme, glass
default, and backdrop performance, plus one uniform composition seam across a whole catalog.

## Decision

**Three providers and one composition prop. Zero-config is the contract** — every provider has a
default and the SVG filter host auto-mounts, so a bare `<Button/>` renders correctly with no
provider at all.

| Provider | Prop | Values · default | Role |
| --- | --- | --- | --- |
| `<Theme>` | `type` | `light · dark · system` · **light** | colour scheme |
| `<Material>` | `default` | `frosted · regular · clear` · **regular** | glass default · mounts the shared SVG filter host |
| `<Backdrop>` | `type` | `static · low · high` · **low** | backdrop-volatility / performance scope |

- Providers set **scoped defaults only**; they never render a surface or a background. There is
  **no `<Backdrop src=…>`** — `<Backdrop>` is a performance region, not a background element
  (guarded by `backdrop_prop_guard`, §24.14 P1).
- An explicit per-element prop always wins (`prop ?? context ?? default` — the existing `useGlass`
  chain). `<Material default=…>` uses `default`, not `material`, so the tag never stutters.
- **`asChild`/Slot is the universal composition seam** (D4): Radix-style compound parts plus a
  ref-forwarding Slot on every component where it is structurally safe. Behavior is rolled
  in-house (no Radix / React-Aria dependency), which makes WAI-ARIA the principal cost.
- **Only the three providers may be exported as surfaces** — `provider_surface` (§24.14 P1) bans
  `GlassRoot` / `PlatformProvider` exports. `GlassRoot` is renamed to `<Material>`;
  `PlatformProvider` is removed.

## Consequences

- Scheme, material, and perf compose independently and nest (wrap a video hero in
  `<Backdrop type="high">`, leave the page at `low`); the common case needs no provider.
- The renames ripple through `index.ts`, `useGlass`, and `GlassPrimitive`; the `provider_surface`
  and `backdrop_prop_guard` checkers lock the export and prop shape.
- One a11y/composition pattern (`asChild` + in-house WAI-ARIA) repeats across the catalog, which
  is what makes the roll-your-own bet tractable (§24.11).

## Rejected alternatives

- **Keep one `<PlatformProvider>`.** Conflates three orthogonal axes; cannot scope perf to a
  video hero without also re-declaring scheme and material.
- **`<Backdrop src>` as a background renderer.** Invites the engine to inspect and own the
  backdrop — violates D1 (the dev declares volatility; the engine never looks behind the glass).

## Amendment — 2026-06-14 (theme-enforcement)

`<Theme>` now lives in **`@liquidify/glass`**, exported beside `<Material>` and `<Backdrop>`,
not in `@liquidify/react`. Rationale: the scheme governs the whole engine — every `--lq-glass-*`
token pair and the engine's default font colour are authored as `light-dark(…)` and resolve
against the `color-scheme` `<Theme>` sets — so the provider belongs in the engine package next to
the other two scopes, not in the consumer-facing component package. No back-compat re-export is
kept (solo project): consumers import `Theme` from `@liquidify/glass`. The dependency direction is
unchanged (`react → glass → tokens`); `package_boundaries` already permits it.
