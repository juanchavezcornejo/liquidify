# LQ-70B · Bucket B — Overnight Execution Log

Branch: `LQ-70B-bucket-b`. Started 2026-06-24. Solo overnight autonomous run.

Bucket B = **reusable gates/checkers/skills that verify OUTPUT, not just process**.
~20 sub-tickets (B1–B20). Source: `liquidify-assessment.md` (L1–L185).

## Reconciliation with Bucket A (LQ-70A, merged PR #123)
A fixed the **defects**; B builds the **gates**. Confirmed already-fixed by A:
- Build wired (tsup, exports→dist, files, react→tokens dep). L18/L19/L59.
- Stepper exported (L1). LICENSE present (L134). README example fixed (L75).
So most B gates should PASS against current HEAD (regression guards), or expose a residual gap.

## Status legend
GREEN=autonomous low-risk · YELLOW=shipped w/ a judgment call to confirm · RED=needs human/external/large.

## POST-REVIEW UPDATE (after your morning decisions, +3 commits)
- **B20 → SHIPPED** (0e6e902): rebuilt as a **tier-based** gate (`opus`/`sonnet`/`haiku`, version-agnostic, per "just opus, doesn't matter the version"). Normalized test-author + verification-guard to bare; the other 5 were already bare; **doc-fetcher + figma-extractor kept versioned** (also valid) to dodge a `no_raw_refs` false-positive on their bundle-format headers. Reconciled s09's "How routing is verified".
- **B15 → FIXED at source** (1ff417b), allowlist removed (strict parity): authored `macos/system-color.json` (72 keys = the platform-shared palette: iOS==iPadOS, macOS 26 converges) + deleted the 2 stale L4 keys from ipados/macos (audited unused — engine already drops them). All 3 platforms now emit an identical 233-key set.
- **CI** (61a9029): confirmed all 15 new checkers auto-run in the existing `structural`/`verify` jobs (none in any skip list) + the dedicated B4/B13 jobs; documented them in the job comments.
- Still on hold per your call: **B5, B11, B12, B14**. Branch re-verified CI-green (pre-commit + pre-push exit 0; 1089 checker self-tests; glass 200 + tokens 40 + react 595 tests).

## SESSION 2 UPDATE — B5/B11/B12/B14 picked up (+5 commits, CI-green)
All four formerly-deferred tickets now have their ship-green slice landed. Branch
re-verified: `pre-commit --strict` exit 0; `pre-push --strict --skip visual_regression`
exit 0 against the full 86-file branch diff; 603 react unit tests + 7 forced-colors
e2e (chromium) + 1110 checker self-tests pass. `visual_regression` is local-red ONLY
(CI-generated baselines vs local rendering — proven environmental: the diff is
identical on the clean tree, ratio ~0.02 vs 0.005 threshold) and passes in CI; local
baselines were NOT regenerated (would overwrite CI-correct pixels).

- **B14a → SHIPPED** (dfc6885): RELEASE.md honesty fix. The doc was 3 commits stale —
  glass/tokens marked `private:true` + motion omitted (all three are publishable today,
  no `private` field; the B4 gate enforces it), §20 "build ⏳ / exports src/" (wired by
  70A tsup→dist + B4 `prepack`), and a non-existent `prepublishOnly` hook (real =
  `prepack` on all 4). The plan's "`spec:lock` in RELEASE.md" claim was ITSELF stale —
  RELEASE.md never mentioned it; nothing to reconcile.
- **B5 → SHIPPED scaffolding** (ab00d1a): the visual gate is matrix-ready — a
  `visual-firefox` project (`grep /@firefox/`, inert no-op today) + `visual_regression`
  parametrized off `GATE_PROJECTS` (default `('visual',)` renders byte-identical). The
  self-test pins the chromium-only active set + proves multi-project parametrization.
- **B11 → SHIPPED full** (3dc4d75 + a2f1423): the a11y-output verification the apparatus
  lacked. (a) unit-axe — `runAxeUnit` jsdom helper + an axe assertion on all 8 component
  tests; axe-core was ALREADY a devDep and all 8 are axe-clean, so NO new dep, NO
  grandfather, runs in CI vitest (603/603). The logged "vitest-axe devdep decision" was
  moot. (b) forced-colors — `expectForcedColorsFocusRing` helper + a focus-ring e2e on
  all 7 interactive components (all pass chromium); progress-indicator (role=progressbar)
  is the lone `NON_INTERACTIVE` exemption. `forced_colors_a11y.py` (pre-push, error) gates
  both proofs per component, green at HEAD.
- **B12 → SHIPPED core** (5cdc5c8): A9's three inline NaN-aria guards consolidated into
  `src/shared/finite.ts` (`clampFinite`/`coerceFinite`); slider/stepper/progress migrated
  behaviour-identical (183 tests incl. every A9 assertion green; default render
  byte-identical). `finite_guard_adopted.py` (pre-commit, error) requires any
  `Number.isFinite` hand-roller to import the util — green, no grandfather, keys on the
  guard signal so text-field's `LineLimit.min/max` is not a false positive.

## DECISIONS NOW OWED (3 genuine forks left after the ship-green slices)
- **D1 (B14 tooling).** RELEASE.md deliberately chose "no changesets … fewer moving parts
  on a solo lib." B14 wants changesets + commitlint + api-extractor (3 devDeps, lockfile
  churn) — this REVERSES a documented decision, so it is your call. Forced fact: react →
  glass/tokens/motion are `workspace:*`, so a react-only publish is infeasible; the whole
  chain must publish (already all-publishable). Cheapest honest add = commitlint (mirrors
  `conventional_commit.py`, low risk); changesets = philosophy reversal; api-extractor =
  large (needs built dist + a committed `.api.md` baseline + a freshness gate).
- **D2 (B12 warnOnce).** Ship a dev `warnOnce` on invalid props (inverted bounds, L67)? A
  browser-surfaced warning needs `console.*`, which `no_debug_statements` (error, no
  allowlist) bars. Options: (a) a narrow carve-out for one `NODE_ENV`-guarded dev-warn
  module; (b) defer. I defaulted to (b) — `finite.ts` ships pure.
- **D3 (B5 baselines).** Generate + human-pixel-review per-component firefox/webkit
  baselines, flip the matrix to gating, add the CI binary install? Binaries are installed
  locally; the blocker is your eyes (by-design cross-engine glass diffs, L10).

## Per-ticket status — 20 shipped (ship-green slices), 3 owner-forks open. Branch CI-green.
| ID | Title | Status | Commit |
|----|-------|--------|--------|
| B1 | Output-verification gate (keystone) | ✅ SHIPPED | 7463071 |
| B2 | Spec↔impl base-class drift (v1) | ✅ SHIPPED | 7dceed5 |
| B3 | Component↔index export-parity | ✅ SHIPPED | b69dff0 |
| B4 | CI publishable-artifact gate | ✅ SHIPPED | 305648f |
| B5 | Browser matrix in CI | ✅ SHIPPED scaffolding (baselines RED) | ab00d1a |
| B6 | browserslist floor enforcement | ✅ SHIPPED | f99e3c6 |
| B7 | Real mutation testing (Stryker) | ✅ SHIPPED (gate+config; run/CI deferred) | 5b1f5af |
| B8 | Regression corpus + checker | ✅ SHIPPED | 7bce4c6 |
| B9 | Per-state visual baselines | ✅ SHIPPED (checker; PNG backfill deferred) | 8d1a638 |
| B10 | RTL lint + spec section | ✅ SHIPPED (lint half; spec-section deferred) | 9883a41 |
| B11 | forced-colors + unit-tier a11y | ✅ SHIPPED | 3dc4d75, a2f1423 |
| B12 | Dev-warning + finite-guard util | ✅ SHIPPED core (warnOnce deferred) | 5cdc5c8 |
| B13 | Supply-chain governance | ✅ SHIPPED | 1d9bd3b |
| B14 | Release automation | ✅ SHIPPED B14a doc-fix (tooling deferred) | dfc6885 |
| B15 | Cross-platform token-key parity | ✅ SHIPPED + fixed at source | 3a774e4, 1ff417b |
| B16 | Widen color/style scan scope | ✅ SHIPPED | 1a2bf0d |
| B17 | waapi gate covers the lens | ✅ SHIPPED | a0ddd6f |
| B18 | SSR invariant + hydration test | ✅ SHIPPED | 9c6e859 |
| B19 | LOC-ceiling checker | ✅ SHIPPED | a8754f6 |
| B20 | model-routing enforcement | ✅ SHIPPED (tier-based) | 0e6e902 |

New checkers added (12): lens_output_asserted, spec_impl_drift, component_index_parity, publishable_artifact, browser_floor, mutation_config, regression_corpus, state_baselines, rtl_pointer_math, supply_chain_governance, token_platform_parity, use_client_full_tree, themed_style. Plus extended: waapi_present, theme_aware_color. Plus: dependabot.yml, stryker.conf.json, pack-validate.mjs, tests/regression/, ssr-hydration harness.

## Established current-state facts (verified by me, pre-implementation)
- Build is REAL (tsup): `dist/index.js` + `index.css` + `index.d.ts` (71KB) + `story-kit/`. B4 feasible.
- glass/tokens/motion: no `private` field anymore (A removed it). Publish chain partly unblocked.
- Stepper exported; LICENSE present; README fixed (A done).
- B6: styles.css still has 95 `light-dark()`, glass.css 6 (=101); only 5 `@supports`; NO postcss/lightningcss → floor-fallback (L129/L130) likely STILL OPEN. Confirm what "A4" shipped.
- B16: story-kit/primitives.tsx raw rgba() GONE (commit 7d935d3 fixed L155). Scope-widen still valuable as gate.
- B19: picker.tsx=1124, segmented=630, slider=497, toggle=372, stepper=354, text-field=353, button=291, progress=243, icon=363.
- B20: s09 valid model set = {claude-haiku-4-5, claude-sonnet-4-6, claude-opus-4-7}. DRIFT (bare alias): component-researcher=opus, visual-reviewer=sonnet, simulator-reference=opus, spec-writer=sonnet, implementer=sonnet (5/9 = L138). s09 says spec_validate should enforce — it doesn't (fiction).
- B8: §12.7 mandates tests/regression/ (never deleted, header carries LQ-XXX backlink). Composes w/ B1.
- mutation_probe only fires on packages/apps test files → scripts/test_*.py commits need NO trailer.

## GOVERNING DECISIONS (senior-eng defaults — confirm/correct in the morning)
- **G1 — Ship green.** CI runs `check.py --strict`, so a *warning* gate that fails today still blocks the PR. Therefore every gate ships GREEN against HEAD in its own commit: fix-now for small/unambiguous violators; grandfather/allowlist (with `LQ-70B grandfather:` comment + follow-up note) for large/design-needing ones. No gate is shipped red.
- **G2 — Severity.** `warning` for behavioral/lint/coverage-style gates (mirrors `state_coverage`; CI --strict still enforces, gentler on local push). `error` for unambiguous structural invariants (export-parity, publish-shape presence, supply-chain config presence, model-alias validity, LOC ceiling).
- **G3 — Commits.** One per ticket: `feat(checks|ci): … · LQ-70B`, `test(checks): …`, `chore(deps): …`. `scripts/test_*.py` need NO Mutation-Probe trailer; `packages/**` test edits DO. `· LQ-70B` is a valid backlink (regex accepts `\d{2}[A-Z]`).
- **G4 — Defer, don't fake.** RED items needing a real browser + human pixel review (B5 baselines, B9 PNGs), a new runtime devDep decision (B11 vitest-axe), or a schema-wide spec change needing human sign-off (B10 RTL section) are shipped as far as is safe (checker plumbing, grandfathered) and the human-gated remainder is logged in DEFERRED below.

## ASSUMPTIONS made (human: confirm/correct each in the morning)
- **B3** (✅ b69dff0): both missing value-export AND missing `<Pascal>Props`-type export = `error` (all 8 ship both today → zero-drift bar). Scope = dir→barrel only (no reverse stale-export check; deferred). Green at HEAD.
- **B19** (✅ a8754f6): ceiling = **550 non-blank**; grandfather `picker→1100`, `segmented-control→650` (tight headroom to pressure refactor down). non-blank metric (agrees with loc_limits, not assessment's raw 1124). Severity error. Did NOT file the picker/segmented refactor follow-up tickets in Notion (no Notion-write authZ assumed) — **you may want to file them**.
- **B20** ⛔ DEFERRED — see DEFERRED section. Checker written+tested (parked in scratchpad/B20-deferred/). Valid set encoded = s09's literal `{claude-haiku-4-5, claude-sonnet-4-6, claude-opus-4-7}`.
- **B6** (✅ f99e3c6): floor baseline hardcoded = `{Safari/iOS 17.5, Chrome/Edge 123, Firefox 120}` (light-dark baseline; current browserslist ≥ all). All 5 browsers REQUIRED-present (dropping one = error) — freezes the declared matrix; deliberate support drops mean a deliberate gate edit. Severity error. Above-floor feature guard = file-level presence (not per-occurrence containment parse). Did NOT add a CSS-lowering build (lightningcss) — that's a separate larger ticket; B6 enforces the floor invariant only.
- **B16** (✅ 1a2bf0d): NEW checker `themed_style` (not overloading mis-named restricted_colors). Scope = story-kit only (catalog stories already style-free via no_story_styling; lab EXCLUDED — intentional system-color repros). Rule = zero raw color literal on any property outside light-dark(). Severity error. L157 (Stack/Row/Block arbitrary string style props) only partially addressed — closing it fully needs constraining primitive prop types (out of checker scope).
- **B1 keystone** (✅ 7463071): severity=**warning** (mirrors state_coverage; CI --strict still blocks). Detection = cheap string proxy (`.moveTo(`+`--lq-lens-x` in .tsx ⇒ test needs `getPropertyValue`+`--lq-lens-x`+`rerender`), NOT AST proof. Binds only `--lq-lens-x` travel (progress-only bloom out of scope). Accepts assertion in .test.tsx OR .e2e.spec.ts. No allowlist (green today). Did NOT add real-browser e2e lens assertions (separate larger ticket).

## OPEN QUESTIONS for the human (decisions you owe me)
1. **B20 Opus alias**: s09 declares `claude-opus-4-7` but your live Opus is 4-8 (s09 says "ADR-pending 0021"). Canonical alias = 4-7 (as written) or bump to 4-8? Then authorize the 5 agent-file edits so B20 lands.
2. **B15 macOS gap**: keep the `--lq-color-system-*` macOS-absent + 2 stale-L4-key gaps allowlisted, or fix the source (author the ~72-key macOS palette / delete the stale L4 keys from ipados+macos glass-engine.json) and drop the allowlist entries?
3. **B8 regression backlink**: I cited `LQ-70A`. Want dedicated 3-digit Notion tickets per regressed bug instead (and amend the glossary's `RG-*.test.ts`→`.tsx` wording)?
4. **B19 grandfather follow-ups**: file Notion tickets to refactor picker (1050) + segmented-control (597) under the 550 ceiling?
5. **Severity audit**: I used `warning` for behavioral/lint gates (B1, B2, B9, B10) — CI `--strict` still blocks, but local push doesn't. Want any promoted to hard `error`? (Keystone B1 is the candidate.)
6. **B13 audit gate**: advisory (`|| true`) now — want it blocking on high/critical CVEs once you triage the @esbuild/@rollup surface?
7. **Deferred 4 (B5/B11/B12/B14)**: each has a concrete PLAN below — tell me which to pick up next (B14's RELEASE.md L87 fix is the cheapest honest win; B12 is the highest-value source consolidation).
8. **Push/PR**: I did NOT push (outward-facing). Branch `LQ-70B-bucket-b` has 15 commits ready. Want me to push + open a PR?

- **B17** (✅ a0ddd6f): predicate for glass rAF controller = uses `stepSpring` (precise — only liquid-lens/warp-controller; excludes coalescer/hooks). Required test signal = drives scheduler (`createScheduler`/`tick(`) or WAAPI. Severity error (both comply). Did NOT rename the checker (`waapi_present` kept — blast radius) NOR the mislabeled e2e "WAAPI" headers (separate follow-up; button is genuinely WAAPI-exempt so its headers are a distinct semantic fix).
- **B18** (✅ 9c6e859): shipped (a) source full-tree `use_client` pre-push gate + (b) a renderToString→hydrateRoot harness over Toggle (PASSES — lib confirmed hydration-safe). Did NOT ship the **dist-stamp build-output assertion** (the stronger ship-broken check — needs a built dist/ in a CI job) — flagged as follow-up. Hydration test covers Toggle only (engine-heavy representative); broaden later if desired.

- **B13** (✅ 1d9bd3b): Dependabot (not Renovate — no external app). Audit = **advisory** (`|| true`, warn) at `--audit-level high` — avoids wedging CI on an unfixable transitive (L125); tighten later. Checker enforces dependabot.yml (npm+actions ecosystems) + `pnpm.overrides` presence (error). Dependabot commit prefix `chore(deps)` — **watch**: long bump subjects could trip the 72-char commit-lint on its PRs.
- **B15** (✅ 3a774e4): reads BUILT `build/web/<plat>/variables.css` (gitignored → no-ops on Python-only runner, runs in CI verify + pre-push). Allowlisted the 2 real gaps by pattern, each L-ref-tagged: `--lq-color-system-*` macOS-absent (L7/L180) + 2 stale L4 glass-engine keys iOS-absent (L172). Severity error. **You owe a call:** fix the source (author the macOS palette / delete the stale L4 keys) and remove the allowlist entries, vs keep allowlisted.
- **B8** (✅ 7bce4c6): backlink cited = **LQ-70A** (the bucket that fixed L66/L151) — checker accepts `LQ-\d{3,}` or `LQ-\d{2}[A-Z]`. **You owe a call:** want dedicated 3-digit Notion tickets per regressed bug instead? Seeds = 2 NaN-aria (L66/L151); dropped the L90 lens seed (needs slider's getBoundingClientRect scaffolding — fragile; L90 already gated by component tests + B1). Did NOT amend the glossary's `RG-*.test.ts` → `.tsx` wording (bible edit = your call). Touched react vitest.config (esbuild.jsx=automatic + react/jsx-runtime alias) to run root-level tests — verified full react suite (595) + coverage floors green.

- **B2** (✅ 7dceed5): v1 = base-class facet ONLY (L148; mechanically cleanest). Severity warning. Transitive ancestor resolution across 1 import hop (slider/text-field "extends ControlProps" passes via TintableControlProps, L147). Variants/Sizes/Tokens/ARIA facets = follow-up; the **Sizes facet must wait** on fixing Toggle's phantom-Sizes spec (L108) or it reds the tree.
- **B4** (✅ 305648f): export invariant = "every exports target ⊆ files" (NOT "→dist"; glass/tokens ship src/build CSS legitimately). Added `prepack: pnpm run build` to all 4 manifests (the only gap; error). pack-validate runs real `pnpm pack` (cwd=pkgdir). All 4 pack clean, no workspace: leak. Deeper publish-chain (react→glass@0.0.0 must also publish, L117) is NOT solved — that's release/versioning (B14).
- **B7** (✅ 5b1f5af): shipped reusable `mutation_config` gate + stryker.conf + `mutation` script + @stryker-mutator devDeps v9.6.1 (lockfile in sync). Thresholds report-only (`break:null`). **DEFERRED:** first real Stryker pass → baseline score → set `break`; non-blocking/nightly CI job — need measured runtime. Did NOT run a full pass.
- **B9** (✅ 8d1a638): checker grandfathers all 8 → green now, bites net-new. States={disabled,focused}. PNG backfill (browser+human review) = RED follow-up. Warning.
- **B10-lint** (✅ 9883a41): pointer-math lint only (keyboard ArrowRight half too noisy — omitted). Grandfathered 4 components w/ `clientX-rect.left` (fix=C5). **Spec-section half DEFERRED** (below).

## DEFERRED / RED items (not shipped tonight, with why)
- **B5 — Browser matrix in CI** (RED): adding Firefox/WebKit/Edge Playwright projects + wiring `visual_regression` to run them needs **real per-browser baseline PNGs that a human must pixel-review** (Safari/FF render glass differently *by design*, L10 — diffs are legitimate, can't be auto-trusted). Generating them needs the browsers + your eyes. Shipping the project/CI plumbing without baselines would red the existing green visual gate. PLAN: (1) add `visual-firefox`/`visual-webkit`(exists) projects to playwright.config at the floor; (2) parametrize `visual_regression.py` PLAYWRIGHT_ARGS off a PROJECTS tuple; (3) generate baselines `playwright --project=<p> --update-snapshots`, review, commit; (4) install the browsers in the CI verify job; (5) start non-blocking, then flip to required.
- **B11 — forced-colors e2e + unit-tier axe** (devdep decision): the unit-axe half needs a NEW devDep (`vitest-axe`) — **your call** (no axe-for-jsdom installed). The forced-colors e2e half needs no dep (Playwright `emulateMedia({forcedColors})`). Both halves = 16 component test edits (8 e2e + 8 unit), each needing a Mutation-Probe trailer — too much unattended surface to land safely tonight. PLAN: decide vitest-axe vs raw axe-core; add a shared unit-axe helper mirroring the ADR-0005 e2e policy; add a forced-colors focus-ring e2e per component asserting a non-empty outline survives; optional presence-checker (grandfathered like B9).
- **B12 — dev-warning layer + finite-guard util** (refactor risk): A9 already shipped finite validation INLINE in slider/stepper/progress (3 hand-rolled copies). B12 consolidates them into one shared util + a react-aria-style `warnOnce` dev layer + an adoption checker. The value is the *migration*, which edits 3 components' numeric paths — real regression risk to A9's behavior, unwise unattended. PLAN: add `packages/@liquidify/react/src/shared/finite.ts` (clampFinite/coerceFinite + dev warnOnce, fires-once + silent-in-prod tests); migrate the 3 components (keep A9's tests green); add `finite_guard_adopted` checker (numeric-prop components import the util); warnOnce on inverted bounds (L67). Ship as one PR with the migration so the adoption gate is `error` cleanly.
- **B14 — release automation** (large + devdeps): Changesets init + commitlint (mirror conventional_commit) + api-extractor `.api.md` (a real API contract vs prose-hash spec.lock, L85) + a freshness checker + deprecation infra. Large; needs 3 devDeps + a generated `etc/react.api.md` baseline. PLAN/slices, cheapest first: (a) **fix RELEASE.md's false claims (L87)** — it cites a `prepublishOnly` hook (I added `prepack` in B4 — reconcile) and `pnpm run spec:lock` (real = `python3 scripts/spec_lock.py`); this is a cheap honest doc fix, do it first; (b) `@changesets/cli` init + config (decide publish scope: react-only vs also glass/tokens/motion — ties to the L117 chain); (c) api-extractor + `api_contract_fresh` gate; (d) commitlint config; (e) a `changeset publish` CI job needs NPM_TOKEN — explicitly out of scope.
- **B20 model-routing** — BLOCKED: auto-mode classifier denied editing `.claude/agents/*.md` (self-modification guard; your "implement LQ-70B" didn't specifically authorize agent-config edits). Checker `model_routing.py` + test are DONE and pass on synthetic trees — parked at `scratchpad/B20-deferred/`. To finish: (1) authorize agent-config edits (or do them yourself): set `model:` to canonical alias in 5 files — component-researcher→`claude-opus-4-7`, simulator-reference→`claude-opus-4-7`, visual-reviewer→`claude-sonnet-4-6`, spec-writer→`claude-sonnet-4-6`, implementer→`claude-sonnet-4-6`; (2) drop the 2 parked files into `scripts/`+`scripts/checks/`; (3) commit. **DECISION YOU OWE ME:** s09 declares the Opus alias as `claude-opus-4-7`, but your live Opus is 4-8 and s09 says "ADR-pending 0021" — confirm whether the canonical Opus alias should be 4-7 (as written) or bumped to 4-8 (update s09 + the `VALID_MODELS` constant together; the self-test enforces they match).
