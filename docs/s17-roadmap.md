§17 
## Roadmap & sprints.
The component-library delivery sequence. The token-budget discipline (§14) and the validation-gate principle govern throughout. Active phase/sprint state lives in Notion (§15), keyed `LQ-XXX`; this section is the sequence, not the board.

### Phase sequence · P0 → P4 
TDD throughout (tests fail first; never edit a test to fit code — §12). One component / one PR per session (§10). The engine refactor lands first; components build on it depth-first (§06). 

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| **P0** Engine refactor + providers | Cut L4 / WebGL / capture; ship `<Material>` · `<Backdrop>` · `<Theme>`; `material` scale `frosted · regular · clear`; zero-config + auto-mount; a11y auto-fallbacks; Button on the new API | glass tests green (L4 removed); no `l4` / `webgl` / `cinematic` / `interactive` / `GlassRoot` refs in `packages/*/src`; Button renders frosted/regular/clear in Chrome+Safari+FF; hooks EXIT 0 |
| **P1** Shapes | wire `--lq-glass-corner-radius`; shape-parametric lens + `clip-path`; circle/pill/squircle; `shape/` SDF→SVG generator | shapes refract (Chrome) / clip+frost (all); generator unit-tested |
| **P2** Fluid + specular | interaction lens (all browsers); animated displacement (Chrome warp); reduced-motion + perf governor | lens springs cross-browser; reduced-motion freezes; governor downgrades under each signal |
| **P3** Flagship components | Switch · Checkbox · Radio · Panel · Slider — Radix-style, full a11y, glass, RSC, docs | axe + contrast green; keyboard complete; SSR/RSC verified |
| **P4** Breadth + distribution | overlay tier (Dialog / Menu / Select / …); npm packaging, tree-shaking, codemods; docs site + Tailwind preset + templates | published packages; bundle budgets met; migration codemod ships |

### The validation gate 
P0 is the tripwire. If the engine refactor cannot land on budget — the L4 cut, the three providers, the material re-key, and Button on the new API, all green under the hooks — the cost assumptions are wrong somewhere. Likely culprits, in order: the engine model is still over-elaborate (revisit §04), the spec contract is too rigid (§11), the routing matrix is wrong for the team's style (§09). Prove the CSS/SVG-only floor before committing to the flagship tier. The enforcement-first ordering means each ban-check lands in the same PR as the refactor it guards; checks scan changed files only, so the cut never retroactively reds untouched legacy. If P0 cannot stay green under that discipline, the issue is the engine architecture, not the pipeline.

### Graduation criteria for 1.0 
  1. The flagship tier (§06) shipped to the `spec.md` contract; zero components at status `draft` or `reviewed`.
  2. Zero `l4` / `webgl` / `cinematic` / `interactive` / `GlassRoot` / `PlatformProvider` references in `packages/*/src` — the §17 P0 cut is complete and the `engine_css_svg_only` / `no_cinematic_tier` / `material_scale` / `provider_surface` checkers are green.
  3. Visual-snapshot suite green on Chromium-stable + WebKit-stable across every component × state, with the Chrome-warp / Safari-frost trade asserted per §04.
  4. axe + contrast green per component; the solid fallback carries its own visual baseline (§06).
  5. Public docs site live; every example typechecks; npm packages published with bundle budgets met and the breaking-change codemod shipped (§20 · ADR-0013).
  6. Token budget held within 10%; weekly tier-share within ±3pp of the 80/15/5 target (§09).
  7. The regression corpus has ≥ 15 entries — we have been finding bugs and turning them into permanent witnesses.
