# ADR-0011 — CSS/SVG engine, no capture

- **Status:** Accepted
- **Date:** 2026-06-11
- **Supersedes:** bible §04 (the L4 / four-layer row). Relates to ADR-0006 (amended), ADR-0010 (retired).
- **Relates to:** [LQ-511] · §24 D1, D2

## Context

Era one's §04 engine reserved a fourth layer (L4): a WebGL DOM-to-texture pass for a
"cinematic" tier. Refracting *arbitrary live DOM* that way requires **capturing**
(snapshotting / rasterizing) whatever is painted behind the surface, then sampling that
texture on the GPU.

§24 makes capture a banned principle (D1): the engine never snapshots the page behind the
glass. The only no-capture way to refract live DOM is CSS `backdrop-filter`, which the browser
re-samples every frame for free. WebGL cannot read that backdrop without capturing it, so it
buys nothing under D1, and the engine collapses to a CSS/SVG floor (D2).

## Decision

The `@liquidify/glass` engine is **CSS + SVG only, and never captures the backdrop.**

- **No capture APIs** under `packages/*/src/**`: no `getDisplayMedia`, `html2canvas`,
  `toDataURL`, `captureStream`, `OffscreenCanvas`, or `getContext("2d")` — nothing that
  snapshots the backdrop.
- **No WebGL / GLSL / 3-D canvas**: no `getContext("webgl"|"experimental-webgl")`, no `*.glsl`,
  no `layers/l4/**`. L4, the cinematic-tier flag, the `detectCapabilities` WebGL probe, and the
  `data-tier` vocabulary are deleted (v1, no back-compat).
- **Three layers**, all SSR-safe: L1 refraction (SVG `<filter>` displacement), L2 blur/saturate
  (CSS `backdrop-filter`), L3 tint/specular/surface-light (CSS). The backdrop is live arbitrary
  DOM, never a texture. One shared SVG `<filter>` graph is mounted once per document.
- **Per-browser truth is accepted, not patched.** Chrome warps the live backdrop (animated SVG
  displacement); Safari/Firefox no-op `url()` in `backdrop-filter` and get frost + animated
  surface light, no warp (§24.3). Recovering cross-browser warp would mean reversing D1.

Enforced by two deterministic checkers (§24.14 P1, pre-commit, `packages/*/src/**`):
`no_capture` (D1) and `engine_css_svg_only` (D2). Both are preventive-green on today's tree and
fire at touch-time, so each lands in the same PR as the L4 cut it guards.

## Consequences

- The engine is SSR/RSC-safe to its floor, with no GPU dependency and no worker bridge.
- The cinematic tier is gone; "fluid" is SVG displacement (Chrome) + surface light (all browsers).
- ADR-0010's WebGL coverage carve-out is moot and is retired.
- A contributor cannot reintroduce capture or WebGL without the two checkers reddening.

## Rejected alternatives

- **Keep L4 behind a flag.** Reintroduces capture (violates D1) and a GPU/worker surface for a
  tier most browsers cannot deliver cross-browser; the cost outweighs the Chrome-only gain.
- **WebGL with no capture.** Not possible — WebGL cannot read the live backdrop without
  rasterizing it first.
