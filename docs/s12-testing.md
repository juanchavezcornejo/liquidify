§12 ADR-0002 
## Testing discipline.
A passing test is not evidence the code works; a passing test is evidence _this assertion did not fire_. This section sets the philosophy and the pyramid, the floor numbers, the mutation probe as a commit-time hook, and the animation-testing approach locked to three deterministic mechanisms. The bible's coverage-theater war story (Meiklejohn · Ch XVII) remains the lens for everything in this section. 
### The pyramid · unchanged shape, revised floors 
| Layer | Tooling | Coverage floor | Speed budget | What it answers |
| --- | --- | --- | --- | --- |
| Unit | Vitest + jsdom | See §12.2 below | Full suite < 30s on CI | Does each function / hook satisfy spec § 4 and § 6 on inputs we can enumerate? |
| Integration | Vitest + Testing Library | Every component has at least one | < 90s | Does the component compose correctly with siblings — focus, controlled vs uncontrolled, token resolution? |
| Visual regression | Playwright · WebKit + Chromium | 1 snapshot per spec §3 state × applicable platform×viewport cell | < 8s per component | Macro-diff < 1.5%; per-pixel max delta < 0.5%. Chrome warps the live backdrop; Safari/FF show frost + the static specular rim, no warp (§24.3, §24.16). |
| Accessibility | axe-core + contrast · Playwright | Every component: axe clean + WCAG AA contrast | in the visual suite | Does the surface meet the §24.7 a11y contract — solid fallback, reduced-transparency → frosted, forced-colors → solid? A failure does not merge, glass or not. |
| End-to-end flow | Playwright | One per category | < 4 min | Realistic user flow across components. |
| Animation | WAAPI · Playwright clock · perf trace | See §12.4 | Embedded in unit + visual suites | Does the animation match the contract declared in spec § 3? |
| Regression corpus | Vitest under tests/regression/ | One file per fixed bug · forever | Part of unit suite | What broke before, asserted not to break again. |

### §12.2 — Coverage floors 
> **ADR** — Locked by ADR-0002 — The floor sits high because the mutation probe is mandatory at commit time: with the probe carrying the falsifiability load, a high floor does not invite new tautology risk. The probe is the load-bearing falsifiability check; the floor catches dead code.

| Package | Line | Branch | Rationale |
| --- | --- | --- | --- |
| @liquidify/glass | 100% | 90% | Load-bearing for every component. Regressions cascade. |
| @liquidify/react · all component packages | 100% | 85% | 100% line catches dead code; 85% branch leaves headroom for defensive guards that don't warrant their own test. |
| @liquidify/tokens | 100% | 80% | Mostly straight-line config; few branches to cover. |

Coverage is measured by Vitest's v8 provider, output as JSON, parsed by `scripts/checks/coverage_floor.py`, enforced at `pre-push`. Below floor at push time blocks the push. 
### §12.3 — The mutation probe · now hook-enforced 
The mutation probe is a hook, not just a discipline. Every commit that adds or modifies `*.test.tsx`, `*.test.ts`, or `*.e2e.spec.ts` must include a `Mutation-Probe:` trailer in the commit body. The `commit-msg` hook rejects the commit if the trailer is missing. 
> **Rule** — Always Hook-enforced Demonstrate that a new test would have caught a plausible bug. The mutation probe is a one-line patch to the implementation that should make the new test fail. The probe is captured in the commit body as Mutation-Probe: <one-line diff>. The probe is not run automatically— it's a human discipline; the hook enforces only that the trailer exists. The probe converts each new test from "we ran the line" to "we ran the line, against an assertion that has been observed to fail." That is the difference between coverage and verification— the only difference that matters when coverage is 100%.
### §12.4 — Animation testing 
Liquid Glass components animate. Animation verification commits to three deterministic mechanisms; AI-as-visual-judge is explicitly rejected for v0.1. 

| Mechanism | Cost | What it verifies |
| --- | --- | --- |
| WAAPI introspection | Free · in-suite | getAnimations() on the element under test → assert duration, easing, fill match the spec § 3 motion contract. The component's declaration of motion is verifiable without rendering frames. |
| Playwright clock-stepped frames | Free · Playwright | page.clock.install() + screenshot at t=0, t=50%, t=100%. Visual regression on these three frames per animated state. Catches mid-animation visual breakage that the rest state misses. |
| Performance trace budget | Free · Playwright | page.tracing.start() → measure frame timing. A regression of > 2ms / frame on the glass-engine representative scene fails the build and requires an ADR. Part of the glass-engine performance discipline. |

For animated components, `scripts/checks/waapi_present.py` verifies that the test file imports `getAnimations` or references `page.clock` whenever the spec § 3 declares a non-zero `motion.duration`. Missing the assertion blocks the `pre-commit`. 
> ⚠ AI-as-visual-judge · rejected for v0.1Bible · scope note — LLM visual judgment ("does this animation feel like SwiftUI") is non-deterministic and exactly the failure mode §12 R04 warns about (calibration drift). It may be reintroduced as part of the visual-reviewer subagent for showcase surfaces only, behind an explicit opt-in. Never as a gate.
### §12.5 — Viewport × platform matrix 
Each component's `spec.md` § 7 declares the cells of the test matrix that apply to it. Platform is no longer an axis — there is a single iOS variant (ADR-0016) — so cells are the Tailwind-aligned viewport widths alone: 

| Viewport | Width | iOS |
| --- | --- | --- |
| (below sm) | < 640px | required |
| sm | 640px | required |
| md | 768px | required |
| lg | 1024px | required |
| xl | 1280px | required |
| 2xl | 1536px | required |

Six cells (iOS at each viewport width). The `viewport_matrix.py` checker validates that spec § 7 names the cells the component supports and that the corresponding visual snapshots exist. The viewport names are Tailwind's; the breakpoint _tokens_ live in `@liquidify/tokens` under `--lq-bp-*`. 
> ⚠ Viewports are notplatformBible · clarification — Viewport width is a test-matrix axis. It does not drive platform inference— that violates §05 (auto-detection forbidden). There is a single platform (iOS, ADR-0016); viewport is an orthogonal concern about where the component renders. Viewport width never drives a platform — there is a single iOS variant (ADR-0016), so a 768px render is iOS at 768px, not a different variant.
### §12.6 — Falsifiable verification · the bible's Ch X rule 
> **Rule** — Never Accept a verification statement that has no failure mode. PR descriptions and commit messages must not contain phrases like "tests pass," "looks good," or "I checked." Acceptable phrasing names the falsifier: "The test switch.test.tsx::handles-disabled-toggle asserts X. Before the fix it failed with Y; after the fix it passes." An LLM that produces an unfalsifiable status claim has no mechanism for being wrong, and so will be wrong silently. The discipline lives in the verification-guardrail skill (§08.3) and, where mechanically checkable, in the conventional_commit.py hook.
### §12.7 — The regression corpus protocol · unchanged 
Every bug fix is accompanied by a test in `tests/regression/`. The test survives the lifetime of the project — never deleted, only renamed if its target moves. One detail: the file header must include the originating `LQ-XXX` identifier as a backlink to the Notion ticket that documented the bug. 

```

```
