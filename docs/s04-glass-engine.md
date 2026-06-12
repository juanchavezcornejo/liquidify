§04 ADR-0003 
## Glass engine · architecture and unit policy.
The three-layer CSS/SVG renderer that defines Liquid Glass on the web (era two drops L4 · §24.3), with the CSS unit policy and the token allow-list locked under ADR-0003. The unit policy is not a stylistic preference — it determines whether the library honours browser zoom and Dynamic Type at all. 

> ⚠ Superseded in part by §24 (era two) — The four-layer model below is the **era-one** engine. §24 removes **L4** and every notion of capturing the backdrop: the era-two engine is **CSS/SVG-only** — three layers (refraction · blur/saturate · surface light), no DOM-to-texture, no WebGL, no snapshot (D1/D2). L1–L3 below still describe the live engine; **L4 is dropped**. Locked by §22 via **ADR-0011** (css-svg-no-capture · new) and **ADR-0006** (amended); **ADR-0010** (WebGL coverage carve-out) is **retired**. The revised layer model and the per-browser warp trade live in §24.3.

### The three layers 
The renderer composites three CSS/SVG layers per glass surface, all SSR-safe, producing the material in real HTML. This section is the canonical statement of layer responsibilities, contrast floor, and calibration, plus the unit policy below. There is no fourth layer — the WebGL DOM-to-texture pass is dropped (§24 D2 · ADR-0011); the revised model and the per-browser warp trade live in §24.3. 

| # | Layer | Tech | SSR | Note |
| --- | --- | --- | --- | --- |
| L1 | Refraction | SVG <filter> · structured lens map → feDisplacementMap | yes | The warp. Animated in Chrome; `url()` no-ops in Safari/FF (§24.3). |
| L2 | Blur & saturation | CSS backdrop-filter: blur() saturate() | yes | Material frost, token-driven. |
| L3 | Tint, specular, surface light | CSS gradients, inset shadows, masked ::after ring | yes | Edge highlight; pointer-tracking sheen (cross-browser). |

### CSS units · the policy 
Apple's HIG references `pt`. The web has no native `pt`. Naïve `1pt = 1.333px` conversion produces brittle numbers and silently defeats accessibility. `rem` scales with the user's root font size, honours browser zoom, and converts cleanly from HIG values (`13pt → 0.8125rem` at the 16px default). The policy commits to `rem` as the primary unit and forbids raw values in component source. 
> **Rule** — Never Hook-enforced Inline a raw value in packages/*/src/**. The no_raw_css_units checker denies px, em, pt, raw colors (#hex, rgb(), hsl(), oklch()), inline style={{... }} attributes whose value is not itself a var(--lq-*) reference, and Tailwind utility classes that encode values. The single exception is the --lq-hairline: max(1px, 0.0625rem) token, justified because 1-physical-pixel borders are an irreducible visual requirement. A library that fails at 200% browser zoom fails the spec § 6 accessibility obligation. The unit policy makes that failure mechanically impossible. ADR-0003 records the full reasoning.
#### Permitted units & their scope
| Unit | Permitted? | Scope |
| --- | --- | --- |
| rem | yes | All spacing, sizing, typography, radius — emitted only via var(--lq-*) token references. |
| % | yes | Layout proportions, explicit (e.g. width: 50%). Not derived from pt. |
| vh · vw · dvh · svh · lvh | yes | Full-bleed surfaces only — Sheet, Modal, Toolbar. |
| ch | yes | Text-container max-width only. |
| fr | yes | CSS Grid only. |
| px | no | Single exception: --lq-hairline token. |
| pt | no | Allowed in tokens/raw/ source; never emitted to component code. |
| em | no | Inheritance unpredictability. |
| Raw colors | no | Tokens only. |
| Inline style={{ ... }} | no | Single exception: setting a CSS custom property whose value is a token reference. |

#### Path allow-list
Raw values are permitted regardless of the rules above in these locations:
  * `packages/@liquidify/tokens/src/raw/**` — the source.
  * `apps/playground/**`, `apps/docs/**` — consumer-facing demos.
  * `tests/**/__fixtures__/**` — test fixtures.
  * `*.test.tsx`, `*.stories.tsx` — test & story scaffolding.
  * `__screenshots__/**` — Playwright baselines, exempt by file type.

### Token vocabulary at v0.1 
Categories declared in `packages/@liquidify/tokens/README.md` and codified in the Style Dictionary config. Missing a needed value is resolved by adding a token — never by inlining. 

| Category | Examples |
| --- | --- |
| --lq-space-* | 2 / 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 · all in rem |
| --lq-radius-* | 4 / 6 / 8 / 10 / 14 / 22 / pill |
| --lq-font-size-* | caption2 · caption1 · footnote · subheadline · callout · body · headline · title3 · title2 · title1 · largeTitle |
| --lq-line-height-* | per-size, ratio-locked |
| --lq-letter-spacing-* | per-size, from Apple HIG |
| --lq-font-weight-* | ultraLight · thin · light · regular · medium · semibold · bold · heavy · black |
| --lq-color-* | bg-primary · bg-secondary · bg-tertiary · fg-primary · fg-secondary · accent · separator · contrast-floor · glass-tint-* |
| --lq-shadow-* | level1 · level2 · level3 · inset-rim |
| --lq-duration-* | instant (0) · quick (150ms) · standard (250ms) · smooth (400ms) · lazy (600ms) |
| --lq-easing-* | standard · decelerate · accelerate · spring-snappy · spring-soft |
| --lq-z-* | content · sticky · overlay · modal · toast |
| --lq-bp-* | sm (640px → rem) · md · lg · xl · 2xl · Tailwind-aligned numerics, emitted in rem |
| --lq-hit-target-* | min-ios (44pt → rem) · min-macos (24pt → rem) |

> ⚠ Tailwind clarificationBible · scope note — The breakpoint numerical values (640 / 768 / 1024 / 1280 / 1536) align with Tailwind's defaults because the convention is fine. Tailwind itself is not a runtime dependency of @liquidify/react. The breakpoints are emitted as --lq-bp-* tokens in rem; Tailwind viewport names are reused only as labels for the visual-regression test matrix.
The error message format from the checker is precise and suggests the closest available token — friction is bounded: 

```
FAIL  packages/@liquidify/react/src/components/button/button.tsx:42
      Raw value "8px" not permitted in component source.
      Did you mean "var(--lq-space-8)"?
      See ADR-0003.
```
