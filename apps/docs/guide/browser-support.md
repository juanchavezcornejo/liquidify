# Browser support

## Supported floor

| Engine  | Minimum |
| ------- | ------- |
| Safari  | 17.5    |
| iOS     | 17.5    |
| Chrome  | 123     |
| Edge    | 123     |
| Firefox | 121     |

The floor is driven by `light-dark()`, `backdrop-filter`, container queries,
and CSS nesting — `light-dark()` is the binding constraint (Chrome 123 /
Safari 17.5). The canonical, enforced list lives in the root
`package.json#browserslist`; this table mirrors it and should not drift from
it.

## What each engine renders

`@liquidify/react` renders glass with CSS and SVG only — no canvas, no WebGL,
no backdrop capture — but the three supported engines do not composite
identically:

- **Chrome / Edge (Blink)** render the full stack, including the L1
  backdrop warp (`url(#…)` SVG filters composed inside `backdrop-filter`).
- **Safari (WebKit) and Firefox (Gecko)** no-op `url()` filters inside
  `backdrop-filter`. They still deliver frost + a static specular highlight —
  just without the live warp. This is an accepted, deliberate trade for those
  two engines, not a regression to chase.

Because of that split, visual regression baselines are engine-scoped rather
than shared: Chromium is the primary engine and the one the pre-push gate
grades against pixel-for-pixel; Safari and Firefox carry their own accepted
baselines and are reviewed for behavior and structural parity rather than
pixel identity with Chromium.

## Cross-engine test posture ("three engines")

Every interactive component's behavior suite — activation, keyboard
navigation, focus management, ARIA state — runs across all three engines
(Chromium, WebKit, Firefox), not just Chromium. Only the *visual* (pixel)
baselines are engine-scoped as described above; the *behavioral* contract is
expected to hold identically everywhere the library says it supports.

If you observe a behavioral difference across browsers that isn't documented
here, treat it as a bug report against the specific engine, not an expected
trade.

## SSR

Components are SSR-safe: providers and controls render without touching
`window`/`document` during the server pass, and hydrate cleanly on the
client. No extra configuration is required beyond the standard
[installation](/guide/installation) and [CSS setup](/guide/css-setup) steps.
