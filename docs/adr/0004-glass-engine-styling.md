# ADR-0004 — Glass engine styling: token-backed CSS classes, no computed inline style

- **Status:** Accepted
- **Date:** 2026-05-26
- **Supersedes:** — (fills the WS4 styling gap left open by the LQ-401 skeleton)

## Context

The LQ-401 skeleton modelled each glass layer as an object with a
`build(): LayerStyle` method returning a `Record<string, string>` of CSS
declarations. That shape implies the renderer eventually applies the merged
object through React's `style={...}` prop.

ADR-0003 forbids exactly that. `scripts/checks/no_raw_css_units.py` rejects
any `style={...}` in `packages/*/src/**` with a single carve-out: setting CSS
custom properties whose keys are `--lq-*` and whose values are `var(--lq-*)`
references. So `<div style={composedLayerStyles}>` is a hard pre-commit
failure — the skeleton's render strategy could never ship.

Two further constraints bound the design:

- `token_refs_exist.py` rejects any `var(--lq-*)` that is absent from the
  done-gated token manifest (LQ-324). There is no `--lq-blur-*` category at
  v0.1, and adding one reopens the WS3 tokens gate.
- ADR-0002 sets the glass floor at 100% line / 90% branch with a mutation
  probe per test. Layers must therefore be unit-testable without a DOM.

## Decision

**Layers are pure style-builders, not renderers.** Each `L1`–`L4` module
exports a pure function returning a token-only contribution:

- L2/L3 return a `LayerStyle` map of CSS **custom properties** (`--lq-glass-*`)
  whose values are `var(--lq-*)` token references — never raw declarations.
- L1 additionally exports a React component emitting the shared SVG
  `<filter>` primitives (`feTurbulence` + `feDisplacementMap`).
- L4 is the deferred cinematic tier and contributes nothing at v0.1.

**A shipped stylesheet consumes the custom properties.** `src/glass.css`
defines the `.lq-glass*` classes that read the `--lq-glass-*` properties.
`GlassPrimitive` applies `className` plus a `style` object that sets **only**
`--lq-glass-*: var(--lq-*)` pairs — the one ADR-0003 carve-out — so the
checker passes while the surface stays fully token-driven.

**Blur radius is sourced from the `space` scale.** With no `--lq-blur-*`
category, L2 emits `blur(var(--lq-space-20))` (≈20px-equivalent at the 16px
root). This resolves under `token_refs_exist`, honours zoom/Dynamic-Type, and
keeps the WS3 gate closed. A dedicated `--lq-blur-*` category is deferred to a
future tokens ticket; the indirection through `--lq-glass-blur` means that
migration touches one declaration, not every call site.

**Tier negotiation is a pure function.** `tier-negotiation.ts` maps
`(capabilities, cinematic-flag) → GlassTier` with no side effects;
`useGlass` performs capability detection (SSR-safe) and delegates the
decision to it. The cinematic (L4) tier stays behind a v0.1 feature flag,
off by default.

## §09 Opus escalation

The WS4 glass-engine tickets (LQ-402–LQ-408) are tagged *Suggested Model:
Opus, Complexity: High* and require each commit to carry an ADR pointer
justifying the escalation. This ADR is that pointer: the engine reconciles
three interacting locked constraints (ADR-0002 coverage, ADR-0003 unit/style
policy, the WS3 token gate) into one coherent rendering contract — judgement
work above the mechanical bar, hence Opus. Commits reference
`ADR-0004`.

## Consequences

- The renderer never applies computed inline style; all visual values flow
  through tokens via custom properties and the shipped stylesheet.
- Layers are DOM-free pure functions, so the 100%-line floor is reachable
  without rendering them, and the mutation probe targets real logic.
- The glass package gains `react`/`react-dom` peers and `jsdom` +
  `@testing-library/react` dev deps for the two component layers.
- Consumers import `@liquidify/glass/glass.css` once; class names are the
  stable styling surface.

## Rejected alternatives

- **Keep `build()` → `style={...}`.** Fails `no_raw_css_units` at
  pre-commit; unshippable.
- **Add a `--lq-blur-*` token category now.** Reopens the LQ-324 WS3 gate and
  touches Style-Dictionary config across three platforms — scope outside WS4.
- **CSS Modules / CSS-in-JS runtime.** No bundler pipeline is wired (the build
  is still a stub) and a runtime styling dep conflicts with the tokens-as-
  single-source rule (ADR-0003).

## Amendment — 2026-06-11 · LQ-511 (era two · §24)

The token-backed-CSS-class contract stands and **extends** to the era-two scales. Two changes:

- **Material scale re-keys.** The data-attribute cascade now keys on
  `data-glass-material ∈ {frosted, regular, clear}` (ADR-0012), replacing
  `regular · thick · chrome`. The mechanism is unchanged — `.lq-glass*` classes read
  `--lq-glass-*` custom properties, and `GlassPrimitive` sets only `--lq-glass-*: var(--lq-*)`
  pairs (the single ADR-0003 carve-out). Only the enumerated values move.
- **L4 is deleted, not deferred.** This ADR's "L4 is the deferred cinematic tier and
  contributes nothing at v0.1" is withdrawn: L4 and the cinematic feature flag are removed
  (§24 D2 · ADR-0011). Layers are now L1–L3 — still pure style-builders / SVG-filter emitters,
  DOM-free and fully covered, so the 100%-line floor stays reachable without the carve-out
  ADR-0010 once granted.

The three providers (`<Theme>` · `<Material>` · `<Backdrop>`, ADR-0013) set scoped defaults
through the same custom-property cascade and add no inline style. The decision is otherwise intact.
