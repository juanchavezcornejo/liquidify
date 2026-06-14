§04 ADR-0003 ADR-0009 
## Glass engine · architecture and unit policy.
The three-layer CSS/SVG renderer that defines Liquid Glass on the web, with the CSS unit policy and the token allow-list locked under ADR-0003. The unit policy is not a stylistic preference — it determines whether the library honours browser zoom and Dynamic Type at all. 

### The three layers · CSS/SVG, no capture 
The renderer composites three CSS/SVG layers per glass surface, all SSR-safe, producing the material in real HTML. The engine never captures the backdrop — no snapshot, no DOM-to-texture, no WebGL (ADR-0009). The only way to refract arbitrary live DOM with no capture is CSS `backdrop-filter`, which the browser re-samples every frame for free; WebGL cannot read that backdrop without capturing it, so it buys nothing and the engine collapses to a CSS/SVG floor. There is no fourth layer. 

| # | Layer | Tech | SSR | Note |
| --- | --- | --- | --- | --- |
| L1 | Refraction | SVG <filter> · structured lens map → feDisplacementMap | yes | The warp. Animated in Chrome; `url()` no-ops in Safari/FF. |
| L2 | Blur & saturation | CSS backdrop-filter: blur() saturate() | yes | Material frost, token-driven. |
| L3 | Tint, specular | CSS gradients, inset shadows, masked ::after ring | yes | Static edge-specular rim and corner light. |

The backdrop is **live arbitrary DOM**, never captured. The shared SVG `<filter>` set is mounted once per document (auto-mounted by the first glass surface, or by `<Material>` if present, §06); surfaces reference it by id through `data-*` selectors and never inline a filter per surface.

#### Per-browser truth (the explicit trade) 

| Engine | Backdrop warp (L1) | Frost (L2) | Tint & specular (L3) |
| --- | --- | --- | --- |
| Chrome / Blink | animated SVG displacement = fluid warp | yes | yes |
| Safari / Firefox | `url()` in `backdrop-filter` no-ops | yes | yes |

Safari/FF deliver frost + the static specular rim but **no backdrop warp**. This is accepted, not a bug — recovering cross-browser warp would require capturing the backdrop and reintroducing WebGL.

### Backdrop volatility · the performance model 
`<Backdrop type>` (§06) declares **how volatile the backdrop is**; the engine derives the render strategy from that declaration (the dev decides — the engine never inspects what is behind the glass).

| `type` | meaning | render mode |
| --- | --- | --- |
| `static` | backdrop will not change | paint once; no animation loop |
| `low` | changes a little | redraw on lens/interaction change; throttled — **default** |
| `high` | changes every frame (video / live content) | continuous loop |

Three internal render modes follow from `type` × whether the lens is animating: **idle** (render once, then stop), **lens-only** (redraw, reuse the cached filter), **live** (redraw every frame).

### Performance governor 
`backdrop-filter` is among the most expensive CSS effects — cost scales with blurred area × radius, and stacked layers multiply it. Because glass is obligatory (ADR-0012), the mitigations are **mandatory**:

- **Region budgeting** via `<Backdrop type>` — `static` runs no loop; `low` throttles.
- **Auto-downgrade** when any hold: `prefers-reduced-motion`, `save-data`, low `navigator.deviceMemory`, or too many live glass surfaces in view. Downgrade path: animated → static → frosted → solid.
- **One shared filter graph**; **capped blur radius**; **no stacked blur layers**; **`content-visibility`** on off-screen glass regions where layout allows.

### Shapes 
Surfaces are not only rounded rectangles. Common shapes — rounded-rect, pill, circle, squircle — are analytic via `border-radius` + `clip-path`, no extra cost. The SVG displacement map is **shape-parametric**: generated (CPU) from a signed-distance description of the shape and emitted as a data-URI, so the lens and specular taper to the real radius (`--lq-glass-corner-radius`, measured in `GlassPrimitive`). Arbitrary shapes (logos, glyphs) stay open via `clip-path` + a generated map from a rasterized mask/SDF; cost is paid only when used. Clip + frost + specular rim follow the shape everywhere; backdrop *warp* follows it only in Chrome. The `@liquidify/glass/src/shape/` module owns SDF→SVG-map generation — the SDF is a *generator input*, never a GPU shader.

### Animation · the two fluid tracks 
The "liquid" in Liquid Glass is motion, on exactly two tracks (both driven by `@liquidify/motion`'s spring + scheduler, ADR-0008):

- **Backdrop warp (Chrome only).** Animated SVG displacement so straight lines behind the glass bow and flow; the browser re-samples the live backdrop each frame — no capture.
- **Liquid lens (all browsers).** Interaction-driven spring morph on the glass surface (press / drag), via `useLiquidLens` — the flagship toggle / slider / segmented / dropdown behaviour.

`prefers-reduced-motion` collapses both tracks to the static frame. The L3 tint / specular rim and the Chrome corner light are static, not motion.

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
