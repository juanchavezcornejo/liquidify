# Liquidify Unified Audit & Implementation Plan — 2026-07-12

> Baseline: clean commit `d5746d6` (merge of PR #140, LQ-721 overlay components)
> Product: `@liquidify/react` + `@liquidify/glass` + `@liquidify/motion` + `@liquidify/tokens`, pre-release v0; breaking changes allowed.
>
> This document joins two independent audits of the same snapshot:
>
> - **Audit A** — `docs/audit-2026-07.md` ("Exhaustive Audit"): 69-agent multi-model sweep, one reviewer per component/unit (35 units × 11 dimensions), adversarial verification of every medium+ finding. 181 findings (2 critical / 16 high / 44 medium / 63 low / 56 nit). Bottom-up, per-file, report-only.
> - **Audit B** — `LIQUIDIFY_AUDIT_AND_IMPLEMENTATION_PLAN.md` ("Architecture Audit and Implementation Plan"): top-down contract/architecture review with severity model P0–P3, gate additions, and a phased implementation roadmap.
>
> The two audits are largely complementary: A finds concrete per-file defects; B finds contract drift, packaging, and process gaps. Where they overlap they agree on almost every shared finding. Where they **disagreed**, the conflicts were surfaced and **decided on 2026-07-12** — each is marked ✅ inline with its resolution, collected in [§16 Resolved decisions](#16-resolved-decisions-2026-07-12). Implementation of these decisions is deferred to the roadmap phases.
>
> Detail preserved: every critical/high (A) and P0/P1 (B) finding is carried here in full. Audit A's 44 medium / 63 low / 56 nit findings are summarized per component; their full text remains in `docs/audit-2026-07.md` (source of record for per-finding evidence and fixes).

## 1. Severity model (unified)

| Unified | Audit A | Audit B | Meaning |
| --- | --- | --- | --- |
| **P0** | critical | P0 — release blocker | Public setup broken, core interaction violates its contract, a shared engine can brick app-wide, or a gate reports a false green. |
| **P1** | high | P1 — architectural blocker | A shared abstraction or public contract that will multiply defects as components are added. |
| **P2** | medium | P2 — important | Real quality/compat/maintainability issue to fix before first release. |
| **P3** | low / nit | P3 — polish | Improvement that can follow the first public beta. |

Audit A verification status tags (CONFIRMED / DOWNGRADED / reported / unverified) are preserved where carried over.

## 2. Executive summary (merged)

The library is in genuinely strong shape for a solo pre-release project: clean four-layer dependency graph (`react → glass → tokens`, `glass → motion`) with zero circular imports, hand-curated export surfaces, disciplined tokens-only CSS, spec/TDD machinery (74 deterministic checkers), 1,377 React tests + 201 glass + 40 token + 17 motion tests all green, 198 committed visual baselines, and consistently careful keyboard/roving-focus work. All six workspace packages build; pre-commit and pre-push gates pass.

The principal risk is **contract drift**: written rules, public APIs, generated artifacts, and gates do not all describe or enforce the same reality — and the checker suite has systematic blind spots that the top findings cluster around. Verification in Audit A refuted **zero** findings outright.

**The eight release blockers (P0):**

1. **Motion scheduler freeze** (A, critical) — one throwing subscriber callback permanently kills the shared rAF loop for every glass animation app-wide.
2. **share-link e2e suite tests nothing** (A, critical) — its e2e spec navigates to story IDs that don't exist; the gate for this component is vacuously green. ✅ Decided (§16.7): fix the broken e2e specs AND fix the gates so `*.e2e.spec.ts` is actually executed and story IDs are validated.
3. **Wrong default token platform** (B, P0.1) — the accepted architecture is iOS-only (ADR-0014), but `@liquidify/tokens/variables.css` (and therefore React's `styles.css`) ships the **macOS** token set.
4. **npm README teaches a broken first run** (B, P0.2) — imports removed `GlassRoot`, uses nonexistent `variant="primary"`, omits the stylesheet import.
5. **Coverage can be stale while pre-push is green** (B, P0.3) — the coverage-floor gate reads existing reports the test gate never regenerates.
6. **Slot composition breaks cancellation and disabled polymorphic controls** (B, P0.4 = A high on Button) — a disabled/loading `asChild` Button still fires the child handler / navigates.
7. **Modal isolation destroys pre-existing page state** (B, P0.5) — Overlay unconditionally writes then removes `inert`/`aria-hidden`; nested overlays can undo each other. ✅ Decided (§16.10): apply the reference-counted fix; write the failing nested-overlay/pre-inert test first.
8. **Public prop bases promise values components discard** (B, P0.6 = A highs on ActionSheet/Sheet) — `ref` and `tint` inherited from `PresentationalProps` are silent no-ops in Alert, ActionSheet, ContextMenu, Sheet; `Popup.Content` has no ref-forwarding path at all.

**Dominant patterns (both audits agree):**

- Spec ↔ implementation drift the gates don't see (`spec_impl_drift` checks only the base-class facet — its own docstring defers the rest). This is the single highest-leverage gate gap.
- `ref` contract typed but not honoured (`component_api` verifies `ref` exists in the *type*, not that it reaches a DOM node).
- Disabled/dismissible contracts leak (Button asChild, Link glass-navigation, Sheet drag-to-dismiss ×2).
- Controlled-value sync gaps and no-op callbacks (Slider keyboard path, Toggle cancel, DatePicker roving stop).
- Token trio drift (Text caption, material.json emitting zero vars, dead `build/tokens.ts` codegen).
- Duplicated shared machinery (each component reimplements the controlled-state triad; Picker hand-rolls the popover Popup was extracted for; three exit-animation patterns coexist).

**Recommended order of attack (merged):** (1) motion scheduler try/catch + restart guard, (2) share-link e2e story IDs, (3) iOS default tokens + fresh coverage + README (contract truth), (4) the disabled/dismissible leaks and ref forwarding, (5) shared foundations (`useControllableState`, Slot, presence, overlay isolation, Popup consolidation, collection identity), (6) per-component API correction, (7) packaging/browser hardening, (8) missing components, (9) docs/beta. Do **not** start ColorPicker/PageControl on the current architecture — they would inherit every duplicated-state/Popup/collection/token/packaging problem.

## 3. Scorecards

### Audit B quality scorecard

| Dimension | Score |
| --- | ---: |
| Core glass/motion engineering | 8.5/10 |
| React component implementation | 7/10 |
| Public API design | 6/10 |
| State ownership and callbacks | 6.5/10 |
| Token architecture | 6/10 |
| Browser confidence | 5/10 |
| Test architecture | 8/10 |
| Specs and ADR discipline | 7/10 |
| Public documentation | 2.5/10 |
| Public npm readiness | 4/10 |
| Apple component breadth | 6/10 |
| **Overall v0 readiness** | **6.2/10** |

Note: B's original 8.5/10 for "core glass/motion engineering" predated awareness of A's motion-scheduler critical (B produced zero motion findings despite listing `@liquidify/motion` in scope). ✅ Decided (§16.11): the score is revised to **10/10 as the target bar** for this dimension — the engineering quality is not to be understated, and the scheduler critical is handled as a P0 fix (P0.A1), not a score discount. The merged P0 list controls priority regardless of scorecard.

### Audit A finding counts (post-verification)

| Severity | Count |
| --- | ---: |
| critical | 2 |
| high | 16 |
| medium | 44 |
| low | 63 |
| nit | 56 |
| **total** | **181** |

65 medium+ findings adversarially checked: 45 confirmed, 4 downgraded, 0 refuted, 16 "reported" (credible but unadjudicated). Low/nit ship unverified by design.

## 4. What is already strong (preserve)

- Components consistently ship source + unit tests + browser tests + stories + locked spec + spec hash; named exports and explicit type exports throughout.
- Controlled mode is detected with `prop !== undefined` (not truthiness) almost everywhere; Slider/Stepper do unusually careful finite-number normalization; pointer capture and gesture cleanup are strong in Slider.
- Portal primitives include SSR guards and carry theme scheme across the portal boundary; `useId` used widely for stable accessible relationships.
- Glass package: engine-level tests, generated-token freshness checks, golden filter trees, material fallbacks, perf-governor tests; Tier-1 goldens pin deterministic output as reviewable text.
- Token gates: reference existence, category validity, platform parity, generated freshness, namespacing, raw length/color bans, forced-colors, theme-aware color.
- Clean monorepo: no circular imports, no `export *`, accurate `sideEffects`, SSR-safe module level, hand-curated barrels keep `shared/*` genuinely internal.
- The simulator-reference pipeline is the right fidelity oracle; specs and tests are treated as executable design work.

## 5. P0 findings — fix before anything else

### P0.A1 `@liquidify/motion` scheduler freeze (A: critical, CONFIRMED)

`packages/@liquidify/motion/src/scheduler.ts:37` — `loop()` runs `for (const cb of [...subscribers]) cb(dt)` with no try/catch, then re-arms `frameId = raf(loop)`. If any callback throws, the re-arm never runs and `frameId` keeps a stale non-null value; `subscribe()`'s start guard early-returns on non-null `frameId`, so **no new frame is ever requested** — all glass animation is dead app-wide until the last subscriber unsubscribes or the page reloads.

**Fix:** wrap each subscriber invocation in try/catch (report/remove the throwing subscriber) so one exception can't prevent the re-arm. Add the missing test: a throwing callback beside a healthy one; assert the healthy one keeps receiving frames.

Related motion findings (A, low/nit): duplicated `MAX_FRAME_S` in scheduler.ts + spring.ts; dt never floored at 0 (negative dt on non-monotonic rAF timestamps); Set-based subscribe collapses identical function references; no `mass > 0` guard (division by zero → NaN forever); package description advertises nonexistent "sensor adapters".

### P0.A2 share-link e2e suite is vacuous (A: critical, CONFIRMED)

`share-link.e2e.spec.ts:81` navigates to `controls-sharelink--disabled` / `--enabled`, but `share-link.stories.tsx` exports only `Default`. Storybook renders "story not found"; the state-baseline gate for this component verifies nothing. Fix: export the stories or repoint the tests at `--default` with the appropriate props, as button/link do. ✅ Decided (§16.7): fix the broken e2e AND fix the gates — verify which command runs `*.e2e.spec.ts`, wire the e2e suite into a gate, and add the `story_id_exists` check so a nonexistent story ID can never pass again.

Also on ShareLink (A, medium CONFIRMED): with a non-URL `item` plus `message`, `message` silently clobbers `item` in the share payload — the required prop's content never reaches the share sheet. (B's P2 ShareLink finding is adjacent: all Web Share rejections are swallowed; only `AbortError` should be ignored, other failures need `onError` or a documented fallback.)

### P0.B1 Wrong default token platform (B: P0.1)

- `docs/adr/0014-ios-only-engine.md:23-40` accepts a single iOS baseline; macOS/iPadOS sources stay archived and unread.
- `packages/@liquidify/tokens/build.mjs:95-104` builds all three platforms and copies the **macOS** result to the default output; `package.json:18` maps `./variables.css` → `build/web/macos/variables.css`; React's `styles.css:27` imports it.

Typography, colors, durations, and hit targets consumers receive are macOS values under an iOS-only design contract — this changes pixels, not just docs.

**Fix:** make `build/web/ios/*` the only default public artifacts; stop the build reading archived platform dirs; update comments/tests/exports to "iOS baseline"; add gate `exported_platform_token_identity` (byte-compare default artifacts vs iOS; reject build reads of archived dirs).

**Acceptance:** `@liquidify/tokens/variables.css` byte-identical to generated iOS CSS; React aggregate imports the iOS default; no regular build output says "macOS + iOS + iPadOS"; archived tokens unchanged and unreferenced.

### P0.B2 npm README teaches a broken first run (B: P0.2)

`packages/@liquidify/react/README.md:16-23` imports removed `GlassRoot`, uses nonexistent `variant="primary"`, omits `@liquidify/react/styles.css`. The root README is already correct. **Fix:** make the package README the canonical quick start; zero-config example installs only `@liquidify/react` (document `@liquidify/glass` as a direct dep or re-export the providers — never rely on an undeclared transitive dep under pnpm); import the stylesheet; use a real Button variant; add gate `public_readme_smoke` (typecheck every README TS/TSX fence against `pnpm pack`).

### P0.B3 Stale coverage passes the gate (B: P0.3)

`scripts/checks/unit_tests.py:21-27` runs tests without coverage; `coverage_floor.py:21-47` reads whatever `coverage-summary.json` already exists — no freshness/run-ID/tree-hash check. A previous green report can approve a changed tree. **Fix:** one authoritative `test:coverage` command, run-specific output dir, execute immediately before reading floors, verify tree hash/run ID, purge stale reports, align documented floors with executable floors. Gate: `fresh_coverage`.

(A corroborates the pattern from the other side: several tokens build-output tests `return` silently when the built CSS is missing — a partially failed build stays green.)

### P0.B4 Slot breaks cancellation and disabled asChild controls (B: P0.4; A: high on Button, CONFIRMED)

- `shared/slot.tsx:35-44` always invokes owner and child handlers, ignoring `event.defaultPrevented`.
- `button.tsx:254` — `handleClick` checks only `loading`, never `disabled`; the native `disabled` attribute is stripped in asChild mode (`disabled={asChild ? undefined : disabled}`). `<Button asChild disabled onClick={fn}><a href="/x">…</a></Button>` renders fully interactive and fires `fn` — contradicting the prop's own TSDoc guarantee. No test covers `disabled` + `asChild` (A, medium).
- Button is also the only component without a `data-disabled` styling hook (A, medium) — `.lq-button:disabled` can never match an `<a>`, so a disabled asChild/Link-glass Button has zero visual disabled treatment.
- The owner event is typed `MouseEvent<HTMLButtonElement>` even when the element is not a button (A, low).

**Fix (Radix-style Slot contract):** exactly one valid React element in all builds (A adds: a single-element *array* currently returns null silently, contradicting the "throws in dev" docstring); deterministic ref merge (A adds: `composeRefs` currently allocates a new callback identity every render → detach/reattach churn); documented handler order with `defaultPrevented` cancellation; explicit hard-suppression path for disabled/loading; preserve class/style/ARIA/data attributes; polymorphic type tests. Stamp `data-disabled` on Button's root with a `.lq-button[data-disabled]` CSS fallback. Also stop Slot merging `disabled` onto non-form asChild targets (A: ContextMenu renders `<div disabled="">`).

### P0.B5 Modal isolation destroys pre-existing page state (B: P0.5)

`shared/overlay.tsx:187-201` writes `inert` + `aria-hidden` on every other body child and removes both on cleanup. A body child that was *already* inert/hidden becomes interactive on close; nested overlays can undo each other (A confirms the two-overlay scenario is completely untested; overlay.tsx:191 stamps the outer overlay's own portal root inert). **Fix:** reference-counted hide-others manager — snapshot previous attributes, increment ownership for nesting, restore only when the final owner releases, handle portals mounted/unmounted mid-lifetime, test under StrictMode and nested sequences. ✅ Decided (§16.10): this fix stands regardless of the severity split; the failing nested-overlay/pre-inert test is written first to pin the real behavior.

### P0.B6 Public prop bases promise values components discard (B: P0.6; A: highs, CONFIRMED)

- `LiquidBaseProps` declares `ref` (`liquid-component-props.ts:133-146`); `PresentationalProps` adds `tint` (`:234-260`).
- ActionSheet (A: `action-sheet.tsx:110`, high CONFIRMED) never destructures `ref`; `Popup.Content` (`popup.tsx:293-302`) has **no forwarding path at all** — a consumer ref is `null` forever.
- Sheet (A: `sheet.tsx:124`, medium CONFIRMED) same silent no-op. Alert, ContextMenu likewise (B). `tint` accepted without effect on the same set.
- The checkers (`shared_props_base`, `component_api`) verify `ref` exists in the *type* only.

**Fix:** narrow each component to the smallest truthful base; forward `ref` to a documented semantic root where one exists (thread a real ref through Popup.Content); remove `tint` where the visual contract doesn't support it; no compatibility aliases. Gate: `public_prop_consumption` (every inherited public axis is read and either forwarded or intentionally transformed).

## 6. P1 findings — shared architecture and high-severity component defects

### 6.1 Controlled state: consistent in shape, duplicated in behavior (B: P1.1)

Every triad correctly uses `prop !== undefined`, but each component implements the same state machine locally (`toggle.tsx:201`, `slider.tsx:279`, `picker.tsx:256`, `sheet.tsx:139`, `disclosure-group.tsx:219`) and none protects against controlled↔uncontrolled switching.

**Target primitive** — `useControllableState<T>({ value, defaultValue, onChange, shouldNotify, componentName, propName })`:

- resolve each render from the current `value !== undefined`; dev-warn when it differs from the captured initial mode;
- never copy a controlled value into internal state; ignore later `defaultValue` changes;
- functional updates (no stale-closure toggles); notify exactly once per component-specific no-op policy; keep `onChange` current.

Value, checked, expanded, and open triads share this implementation while retaining their public prop names.

### 6.2 Exit-animation / presence: three incompatible patterns (B: P1.2)

Overlay and DisclosureGroup derive exit state in effects (content can vanish before remounting for exit); Popup uses render-phase adjustment; Sheet mutates refs during render. **Fix:** one internal presence primitive (`unmounted → entering → mounted → exiting → unmounted`) that preserves the DOM node during exit, avoids a painted null frame, skips exit under reduced motion, survives interrupted close/reopen, StrictMode, and aborted concurrent renders, and exposes `present` + `data-state` only.

A adds a concrete casualty: Overlay's unmount-then-remount exit is exactly what makes Sheet's wrong-detent exit-height bug possible (see 6.10).

### 6.3 Popup positioning and the Picker fork (B: P1.3; A: high on Picker, CONFIRMED)

- `shared/popup.tsx:168-205` anchors only to the requested side — no flip, shift, size constraint, or viewport avoidance (B). ✅ Decided (§16.9): treated as a confirmed gap — Popup positioning **will be made production-grade** (collision detection, flip, shift, viewport padding, RTL).
- **Both audits agree** on the fork: Picker's spec mandates the shared popover primitive ("do NOT invent a per-component overlay", acceptance criterion 7), yet `picker.tsx:354-608` hand-rolls its own portal, dismissal, focus restore, and positioning — the machinery Popup was *extracted from Picker* to share. Either the spec is stale or the component fails its own locked acceptance gate.

**Fix:** centralize all anchored overlays on one geometry layer (logical placement, collision flip/shift, viewport padding, available-size custom properties, RTL); prefer a proven floating-positioning engine if bundle cost is acceptable; migrate Picker's menu onto Popup. A adds: `PopupTrigger` has no onClick passthrough on the non-asChild path.

### 6.4 Sheet gestures and dismissal (B: P1.4; A: 2 highs + 2 mediums, CONFIRMED)

- **Drag-to-dismiss ignores `dismissible`** (A high) — `sheet.tsx:216` unconditionally `setOpen(false)` past the smallest detent; `dismissible` gates only Escape/scrim. Zero tests reference `dismissible`.
- **Exit animation snaps to the wrong detent height** (A high) — closing via Escape/scrim after a drag-snap to a non-first detent resets `activeIndex` to 0 before the exit remount, so the card visibly jumps to the first detent's height before sliding out (`sheet.tsx:158`; `dismissVh` is frozen only on the drag-dismiss path).
- **Whole card is the drag surface** (B) — pointer-down anywhere (inputs, buttons, scrollable content) starts resizing.
- **Window drag listeners leak on unmount** (A medium) — registered in the pointerdown handler, removed only in `onUp`; unmount mid-drag leaves them on `window` holding stale closures.

**Fix:** drag indicator/dedicated pan region as default gesture owner; pointer capture + `pointerId` tracking; terminate on `pointerup`/`pointercancel`/lost capture/blur/close/unmount (effect-based cleanup); gate drag-dismiss on `dismissible` (snap back instead); freeze pre-close height for *any* close path (or defer the `activeIndex` reset until exit completes).

### 6.5 Collection identity under-specified (B: P1.5)

Alert, ActionSheet, ContextMenu key rows by `role + label` (duplicate labels — valid content — collide; A confirms per-file at `action-sheet.tsx:230`, `alert.tsx:161`, `context-menu.tsx:211`). Picker and SegmentedControl assume unique `value` without enforcing it. Mutable collections can strand an active index or selected value (A: Picker menu shows the raw internal value key when the controlled value is missing from items).

**Fix (B, ✅ decided §16.6):** require a stable **`id` supplied by the consumer as a prop** on every public collection item; permit duplicate visible labels; dev-validate duplicates + test the production fallback; re-resolve active/selected identity after reorder/removal/disable; define empty/one-item/all-disabled/missing-controlled-value behavior; share next-enabled-item navigation helpers (A: segmented-control already hand-rolls a drifted copy of `shared/list-navigation.ts` — consolidate; also reconcile `edgeIndex`'s 0-vs-−1 fallback). Index-as-key (A's per-file suggestion) is rejected; the user-supplied `id` contract applies everywhere.

### 6.6 TextField form-ecosystem compatibility (B: P1.6)

`text-field.tsx:95-142,253-349` forwards the public ref to the wrapper, not the native input/textarea, and omits common native props. **Fix:** `ref` targets the semantic native input (add `rootRef` if wrapper access stays needed); support `name`, `autoComplete`, `inputMode`, `readOnly`, `maxLength`, `minLength`, `pattern`, `required`, `onBlur`, `onFocus`, form registration; model single-line vs multiline as a discriminated union so ref and native attributes stay accurate; sanitize `lineLimit`.

A adds (mediums, CONFIRMED): `variant="prominent"` is entirely untested; `display`/`sizing` axes have zero unit coverage; `invalid` silently clobbers a richer explicit `aria-invalid`.

### 6.7 CSS packaging blocks per-component consumption (B: P1.7)

Root-only JS entry + one ~104 KB / 6,700-line `styles.css`; `splitting: false`; no component subpaths — a Button-only consumer pays for the whole catalog. **Fix:** keep aggregate entries as conveniences; add supported subpaths (`@liquidify/react/button`) once the API report is stable; per-component CSS layers with explicit shared-primitive ordering; aggregate CSS as a deterministic composition; measure the packed consumer bundle; add a selector-leakage assertion.

### 6.8 The token checker is shaping fake production design (B: P1.8)

`scripts/checks/padding_symmetry.py:51` infers moving-control geometry too broadly; production CSS carries documented "vestigial checker anchors" for EmptyState, Gauge, DisclosureGroup, LabeledContent, GroupBox, Card, Form, Section (styles.css ~5175–6370). **Fix (✅ decided §16.5):** explicit registry of components that own a moving thumb/indicator (or infer only from selectors that apply the token to a real moving element); **delete the vestigial checker-only declarations** after fixing the checker; meta-test that a static presentational component needs no fake track/thumb tokens. A independently found the same checker-workaround pattern in Gauge (`geometryAttrs` object-spread to dodge `no_raw_css_units`'s regex): fix the checkers, then remove the contortions.

### 6.9 Component browser regression is Chromium-only (B: P1.9)

`scripts/checks/visual_regression.py:32-70` gates only `GATE_PROJECTS = ("visual",)`; WebKit runs tagged glass-survival tests; Firefox has no tagged component specs. **Fix (tiered):** behavior matrix in Chromium/WebKit/Firefox for every interactive component; reviewed representative visual states per engine with engine-specific baselines; the simulator stays the fidelity oracle; document that Playwright engines ≠ exact Safari 17.5 / Chrome 123 / Firefox 121 and spot-check the declared floors periodically.

### 6.10 Remaining Audit-A highs not covered above

| Unit | Finding (all high) | Status |
| --- | --- | --- |
| link | `disabled` has zero visual/interactive effect on any glass variant with `href` — Button never receives `disabled`, asChild nulls it anyway, all dimming CSS lives on `:disabled` which can't match an `<a>`; hover/press "pop" still fire. The e2e disabled baseline screenshot locks in the buggy render. | reported |
| date-picker | Controlled `value`-sync only moves the roving-tabindex stop on a *month change*; a same-month controlled change leaves `tabindex="0"` on the stale day (APG grid violation). Untested. | CONFIRMED |
| slider | `commitFromKey` skips the A8 dedupe `commit()` applies — held ArrowRight at max fires `onChange(10)` on every key-repeat tick plus a re-render each. (Same class as B's P2 Slider no-op-callback finding.) | reported |
| stepper | Segment accessible names degrade to a malformed leading-comma string (", Decrement") when only `aria-labelledby` is supplied. | CONFIRMED |
| stepper (medium but P1-adjacent) | Home/End read raw `min`/`max`, bypassing the finite guard; `min={NaN}` + Home → `aria-valuenow="-Infinity"` **permanently**, violating the file's own stated invariant. | reported |
| form | spec.md documents a `formStyle` prop that `FormProps` never declares — pure spec/code drift `spec_lock` can't catch. | reported |
| text | `.lq-text[data-variant="caption"]` sets only `font-size`, dropping the line-height/letter-spacing legs of the token trio — a real Dynamic-Type-fidelity regression, invisible to tests that assert only `data-variant`. | CONFIRMED |
| toggle | No `size` prop / `data-size` attribute, but spec.md locks a `ToggleSize` axis and styles.css ships dead `[data-size="small"]` geometry. Stories also miss two of five locked StorySections. | CONFIRMED |
| shared-press | `useLongPress` never checks `pointerId` nor clears a pending timer on a second pointerdown — an orphaned 500 ms timer can fire `onOpen()` after release or unmount. Also arms for middle-click (no `contextmenu` event to rescue it). | reported / CONFIRMED |
| glass-core | The Material sibling-provider dedup/self-heal MutationObserver logic (`Material.tsx:82`) has **zero test coverage** — the riskiest logic in the file ships unverified. | CONFIRMED |
| tokens | `material.json` is glob-sourced but non-DTCG-shaped → silently emits zero `--lq-material-*` vars while a separate ad hoc script consumes the same file under an incompatible schema; `build/tokens.ts` codegen is dead (never typechecked, bundled, or imported; not valid as a standalone module) despite being an advertised deliverable. | reported |

### 6.11 Monorepo/publishing (A mediums, roll into Phase 1/4)

- `package_boundaries.py` doesn't know `@liquidify/motion` exists — the layering guard is blind to a real layer.
- `@liquidify/glass` uses `--lq-*` tokens by convention but declares no dependency on `@liquidify/tokens` — a standalone glass consumer gets silent unstyled fallbacks.
- No package sets `publishConfig.access: "public"` — scoped packages default to restricted on publish.
- `templates/liquidify-starter` pins `@liquidify/*` to `"latest"` with nothing published (all 0.0.0, no changesets/CHANGELOG) — unusable outside the monorepo.
- No TS project references — isolated `pnpm --filter … typecheck` can check against stale dependency `.d.ts`.
- `story-kit` is a fully public npm subpath despite "dev-only" docs (B agrees: move to playground tooling or a private package; gate `public_export_allowlist`).

## 7. P2 findings — per-component API corrections (merged)

Public export surface (B): root exports omit `FormBodyProps`, `FormHeaderProps`, `LinkVariant`, `ICON_NAMES`; browser-first runtime packages declare Node `>=22` (✅ decided §16.4: drop `engines` from published runtime packages, keep the build-tool Node requirement at the workspace root only); React 19-only peers are acceptable for v0 if documented and fixture-verified; `@liquidify/tokens` exports `liquidifyPreset` from two paths (A).

| Component | Merged required action (B P2 + A findings) |
| --- | --- |
| Link | Discriminated union: navigation mode requires `href` + anchor props; action mode renders a button + button props; ref/event types follow the element (B). Fix the glass-disabled leak (§6.10). `onClick`/`onPress` co-firing is duplication to resolve (A). |
| Stepper | Discriminated `value`/`callback` modes; reject zero/negative step; normalize Home/End against coerced bounds (fixes A's −Infinity high); NaN controlled value defeats the no-op guard (A nit); dedupe `commit()` vs `handleKeyDown` tail (A). |
| ShareLink | Ignore only `AbortError`; add `onError`/documented fallback (B). Fix message-clobbers-item (A medium). |
| DatePicker | Explicit configurable range (visible wheel is 1900–2100 while any controlled `Date` is accepted); sanitize invalid dates; deterministic SSR default; public locale/calendar/first-day/range contracts (B). Fix same-month roving-stop desync (A high); spec documents a nonexistent `labelProps` pass to DisclosureGroup (A low). |
| Picker | Add `open`/`onOpenChange` for the menu; consolidate on Popup; enforce unique values; define missing-selection behavior once (B+A). A adds: trigger doesn't open on ArrowDown despite the spec'd keyboard contract (medium, untested); `defaultOpen` ignores `disabled`; spec's segmented anatomy (div role=radio) doesn't match the shipped native radios. |
| SegmentedControl | Only direct `.Item` children recognized (fragments/wrappers silently dropped); duplicate values not rejected; missing controlled value can visually fall back to index 0 (B). A adds: stale test comments reference constants that no longer exist and the glide tests assert nothing real; hand-rolled list-nav copy drifted from shared helpers. |
| Toggle | Cancel/no-op interactions must not fire `onChange` (B). Resolve the size-axis spec drift (A high, §6.10); add the two missing locked StorySections. |
| Slider | Define bound-update semantics (shrink/expand can resurrect stale internal value); suppress no-op keyboard callbacks (B; = A's dedupe high). A adds: disabling while focused doesn't blur; `valueAt` is hard-coded LTR (RTL drags map backwards); `onEditingChanged` can stick `true` on unmount mid-drag; a keyboard-glide test contains zero assertions; no `disabled` re-check in `onPointerMove`; unrounded continuous values reach `aria-valuenow`. |
| Gauge | Normalize inverted bounds before ARIA + visuals (B). A: shipped ring sweep is 360° vs spec's ≈300°, arc sweep 230° vs spec's ≈270° with now-wrong geometry comments — reconcile spec vs CSS (both mediums CONFIRMED). |
| ProgressIndicator | Validate `variant × value` (B). A: explicit `variant="circular"` + `value` gives determinate ARIA over a perpetually spinning visual — AT and eyes disagree (medium CONFIRMED); spec names the wrong spoke color token; spec's native-`<progress>` anatomy never reconciled with the shipped div. |
| Text / Button polymorphism | Consistent polymorphic strategy or a smaller truthful surface (B). A: fix the caption trio (§6.10); `TextColor` omits `"inherit"`; weight test loop skips `thin`; only 2 of 11 `TextElement` values tested. |
| Icon | Strict built-in `IconName` + explicit custom/fallback path instead of `IconName | (string & {})` (B). |
| Alert | Define callback/dismiss order, error behavior (B). A: `actions={[]}` + `dismissible={false}` = an unescapable focus-trapped modal (medium CONFIRMED); `dismissible` forwarding has zero test coverage; spec over-claims light+dark e2e capture. |
| ActionSheet | Truthful ref/base (P0.B6); stable IDs; A adds: cancel role never renders bold despite TSDoc/story claims (medium); no focus-loss dismissal — Tab out leaves the menu open (APG violation, medium); both untested. |
| ContextMenu | Stable identity, active-item reconciliation (B). A: hardcoded non-overridable `aria-label="Context menu"` contradicting its own spec (medium); activeIndex seeds to 0 so focus transiently lands on a disabled item; `openedEdge` guard untested. |
| DisclosureGroup | Adopt shared presence + callback cancellation (B). A: `animated` prop (load-bearing for DatePicker) has zero coverage; header button has no token-driven `:focus-visible` ring, unlike every sibling trigger (both mediums CONFIRMED). |
| Form / Section | Choose strict direct slots or context composition; export public compound types (B). A: `formStyle` spec drift (high, §6.10); auto-wiring clobbers caller-supplied `aria-labelledby`/`id`. |
| GroupBox / EmptyState / Text / Form | Remove obligatory discarded `useGlass` calls for intentionally non-glass components; drop the rule from the gate (B). A: GroupBox `hasLabel = label !== undefined` renders an empty labelled region for `label={false}` (medium CONFIRMED) — the same `!== undefined` presence idiom recurs in EmptyState/Form/LabeledContent and deserves one shared helper. |
| Divider / Label / LabeledContent | Preserve as stateless exemplars (both audits). A: minor spec staleness — Divider spec cites superseded `--lq-space-2`; Label spec claims its e2e/stories/export don't exist when all three ship; LabeledContent `value=""` silently beats `children`. |

Cross-component API consistency (A §"Cross-component" — feed into Phase 3 naming decisions):

1. `labelProps` (ADR-0028) reaches ~6 components while ~8 others route strings through the identical `TextLabel` with no override seam; `Label` alone names the seam `titleProps` with its own type alias.
2. No single activation convention: `onPress` (row items) vs `onClick` (roots) vs both-on-Link vs `onShare` vs `onEditingChanged`.
3. Same fill/hug axis is `distribution`/`data-distribution` on SegmentedControl but `display`/`data-display` on TextField.
4. `disabled` is implemented three structurally different ways — even the identical action-row shape differs between Alert (native `disabled` via Button) and ActionSheet (`aria-disabled`+`data-disabled` on a raw button).
5. Size scales: full 5-step on SegmentedControl, 3-step on Button/Link/ShareLink, `ProgressIndicatorSize` duplicates `ButtonSize`, and nothing in the type hierarchy signals which tintable controls are sizable.
6. `variant` carries at least five unrelated meanings across the catalog (deliberate, but undocumented as a convention).
7. Only TextField narrows its inherited `ref` type; every other component leaves consumers with untyped `HTMLElement`.
8. `children` plays five distinct roles (label / panel content / accessory / trigger source / body) with no signal which.
9. Confirmed clean: no `style` props anywhere (ADR-0004 holds); `data-*` naming is otherwise consistent.

## 8. Canonical React behavioral contracts (B §10 — make executable, reuse everywhere)

**Controlled/uncontrolled:** mode = `value !== undefined` only; `defaultValue` seeds once; user requests mutate internal state only when uncontrolled; callback fires in both modes; disabled/cancelled/no-op requests emit nothing; mode switch warns in dev and is unsupported; parent-driven controlled changes don't call the consumer callback; derived visuals follow the controlled prop without a stale painted frame.

**Collection:** identity is stable and label-independent; duplicate identities fail clearly in dev; empty/all-disabled behavior defined; removing/reordering/disabling the active item re-resolves focus; removing the selected uncontrolled item follows one documented fallback; a missing controlled value never silently displays another selection.

**Callback:** semantic values, not raw DOM events (unless explicitly named native handlers); at most once per interaction; documented order for item action, value change, dismissal; errors not swallowed except classified cancellations; async completion after unmount has documented behavior.

**Ref/native-prop:** every component documents its ref target (semantic root, or the primary native interactive element for native-control components); secondary refs are explicitly named; polymorphic roots produce matching ref/event/attribute types; public base props are never silently ignored; native-control components support normal form/focus/automation use.

**Effect/transient-state:** every listener, capture, timer, observer has teardown that works on close, unmount, StrictMode remount, cancellation, and window blur; render doesn't mutate committed-transition refs; derived values aren't copied into state; exit presence preserves the node.

## 9. Required test scenarios (B §16, extended by A)

- **Every controlled component:** the ten-case matrix (uncontrolled seed/update, controlled request without mutation, parent-driven update, later default ignored, same-value policy, disabled/no-op/cancel emits nothing, mode-switch warning, StrictMode, SSR).
- **Every collection component:** duplicate labels w/ unique identity, duplicate-identity rejection, empty, one item, all disabled, selected/active item removed or disabled or reordered while open, missing controlled value, rapid input.
- **Every overlay/popup:** both open modes, Escape/outside, nondismissible, focus entry/restore, nested overlays, pre-existing inert/hidden body nodes, close/reopen during exit, reduced motion, viewport edges/resize/scroll, RTL, unmount during gesture/animation, trigger native and asChild.
- **Every polymorphic/native control:** exact ref type and runtime target, native form participation, handler cancellation, disabled/loading suppression, attribute preservation, keyboard semantics, invalid child structures in dev and prod.
- **A-specific additions:** a throwing scheduler subscriber; e2e story IDs must exist (gate it); screenshot baselines paired with a functional assertion so a wrong render can't become the canonical baseline (Link disabled); tests must assert, not merely execute (Slider glide test has zero `expect`s; SegmentedControl timing tests assert `not.toThrow`); coverage-100% ≠ falsification — the missing cases were exactly the broken ones (Button disabled+asChild, Link glass+disabled, DatePicker same-month).
- **Browser matrix:** Chromium full behavior + primary visuals; WebKit and Firefox full behavior + fallback material + representative visuals; periodic declared-floor spot checks (Safari 17.5 / Chrome 123 / Firefox 121) or a revised support policy.

## 10. Component coverage and missing components (merged)

Shipped: 24 component folders (action-sheet … toggle) + `Icon` + `Text` primitives. Do not duplicate: SwiftUI `Switch`→Toggle, `ProgressView`→ProgressIndicator, basic select→Picker menu, confirmation dialog/context menu→ActionSheet/ContextMenu.

Merged missing-list. The two audits disagreed on packaging and priority for several rows; the "Decision" column carries the **resolutions made 2026-07-12** (§16.1–16.3).

| Item | Audit B says | Audit A says | Decision |
| --- | --- | --- | --- |
| ColorPicker | P0 new component | P1 (user-flagged) missing | Agreed gap. Build **last** among P0s (needs Popup/Popover, form integration, color model). |
| PageControl | P0 new component | P1 (user-flagged) missing | Agreed gap; good first new stateful control after foundations. |
| Checkbox | P0 **standalone** component ("promised by roadmap") | Gap as **Toggle `.checkbox` variant** (matches memory/no-separate-ticket decision) | ✅ **Variants win.** Create an LQ ticket for the `Toggle.checkbox` variant. No standalone component. |
| RadioGroup | P0 **standalone** component | Gap as **Picker `.radioGroup` variant** (matches memory) | ✅ **Variants win.** Create an LQ ticket for the `Picker.radioGroup` variant. No standalone component. |
| Panel | P0 (canonical public glass surface; stops consumers reaching private Card) | Not identified as a gap | ✅ Cross-check the Notion board (LQ-734→746); **add an LQ ticket if not already covered**. |
| Popover (public) | P1 | P2 "likely near-free given shared Popup exists" | Agreed gap; ✅ ticket if not on the board. |
| Menu (generic) | P1 | P3/borderline | ✅ Cross-check the board; add an LQ ticket if needed. |
| Dialog (generic modal) | P1 | Not proposed | ✅ Cross-check the board; add an LQ ticket if needed. |
| Tooltip | P1 | Not mentioned (no SwiftUI counterpart) | ✅ Cross-check the board; add an LQ ticket if needed. |
| Tabs/TabView | P1 | P2 (iOS 26 floating tab bar is a flagship glass surface) | Agreed gap; ✅ ticket if not on the board. |
| SearchField | P1 | P2 | Agreed gap; ✅ ticket if not on the board. |
| Combobox | P1 | Not mentioned | ✅ Cross-check the board; add an LQ ticket if needed. |
| SecureField | "TextField mode — do not duplicate" | "Missing (variant candidate of text-field)" | Ship as TextField mode. |
| TextEditor / multiline | "TextField mode" | "Missing; text-field appears single-line oriented" — but A's own text-field review documents `<textarea>` + rows props, so multiline machinery exists; A's coverage table is internally stale here. | ✅ **Own component**: build a standalone `TextEditor` based on the existing TextField foundation (reuse its shell/state/native-textarea machinery), rather than folding it into TextField as a mode. |
| Badge | P2 | P2 | Agreed. |
| Banner/Notice | P2 | Not mentioned | ✅ Cross-check the board; add an LQ ticket if needed. |
| Navigation/list primitives, Toolbar, Table | P2 (navigation/list) | Not-applicable-to-web / defer | Default to A's NA posture unless the charter expands. |
| RatingIndicator | — | NA (not a real SwiftUI control) | Drop. |

**Build order (merged, with decisions applied):**

1. Shared foundations: `useControllableState`, Slot, Overlay/Popup (production-grade positioning), presence, collection identity (+ Panel if ticketed).
2. Toggle `.checkbox` + Picker `.radioGroup` variants (LQ tickets to create) — these validate the corrected state and collection contracts.
3. PageControl — controlled selection without overlay dependencies.
4. Public Popover (and Dialog/Menu if ticketed) on corrected Popup.
5. ColorPicker — capstone validating popover, form, color model, browser, docs together.
6. TextEditor (standalone, on the TextField foundation), Tabs, SearchField, Combobox, breadth.

Every new component goes through capture → understand → spec → scaffold → TDD → visual-grade → verification. Cross-check every row against the Notion board (LQ-734→746 were added for SwiftUI gaps) before filing tickets.

## 11. Documentation and specification findings (merged)

**Consumer docs:** `apps/docs/index.md` is a placeholder. Before beta: installation + CSS setup; supported React/browser versions; the iOS-only design-language statement; one page per public component with props generated from TSDoc; controlled/uncontrolled recipes; form/composition examples; browser fallback limitations; Apple-name→React-name search terms; runnable examples tested against the packed artifact.

**Spec/story drift (union of both audits):** Label spec claims artifacts don't exist that do; Toggle spec story table + size axis vs implementation; Button `translucent` in the type but not the Storybook selector; "exactly five files" doc vs `spec.lock`; several specs claim tri-platform fidelity vs ADR-0014 iOS-only; Form `formStyle` phantom prop; Picker Popover mandate vs bespoke implementation; Gauge sweep geometry; ProgressIndicator spoke color + `<progress>` anatomy; Divider `--lq-space-2`; Stepper `--lq-stepper-disabled-opacity` phantom token; EmptyState `Omit<…,"ref">` vs shipped ref forwarding; Alert light+dark e2e over-claim; DatePicker `labelProps` phantom; stale `.lq-empty-state-status` CSS comment; motion package description advertising unshipped sensor adapters.

**Missing `### SwiftUI → React prop map` sections:** Button, SegmentedControl, ShareLink, Text, Toggle. Each map must inventory every public prop, default, controlled role, SwiftUI source, translation, inherited axes, and intentional web-only additions.

## 12. Gates — corrections and additions (merged, deduplicated)

Context (A): 74 checkers already exist; `spec_impl_drift`'s own docstring defers the ARIA/Sizes/Tokens facets; `rtl_pointer_math` covers JS only; `no_raw_css_units` never forbids physical-axis properties.

| Gate | Stage | Enforces | Source |
| --- | --- | --- | --- |
| `exported_platform_token_identity` | pre-commit/pre-pack | Default public tokens byte-identical to iOS; archived platforms unread | B |
| `fresh_coverage` | pre-push | Coverage generated for the current tree immediately before floors are read | B |
| `controlled_state_contract` | component test | Shared controlled/uncontrolled matrix per triad | B |
| `callback_truth` | component test | No callbacks on cancel/disabled/no-op; exactly one semantic value otherwise | B |
| `collection_invariants` | component test/dev | Stable unique IDs, dynamic updates, empty/all-disabled behavior | B |
| `slot_conformance` | unit/type | Handler order/cancellation, disabled suppression, ref merge, invalid children | B |
| `strictmode_teardown` | unit/browser | No leaked timers/listeners/captures/observers after teardown | B |
| `nested_overlay_isolation` | browser | Pre-existing and nested inert/aria-hidden restores correctly | B |
| `public_prop_consumption` | static/type | Inherited public props consumed or forwarded, never silently dropped | B |
| `public_api_report` / `public_api_snapshot` | pre-commit/pre-push | Checked API report; renames/removals require explicit snapshot acceptance | B+A (same idea; implement once) |
| `public_export_allowlist` | pre-commit | Dev-only entries (story-kit) can't become consumer API | B |
| `public_readme_smoke` | pre-push | README TSX compiles against the packed package, includes required CSS | B |
| `consumer_fixture_matrix` | pre-push | Packed package works in clean Vite and Next/RSC fixtures (npm + pnpm) | B |
| `consumer_bundle_budget` | pre-push | Real minified/gzipped per-entry budgets from packed consumer builds | B |
| `css_selector_leakage` | pre-push | A component subpath ships no unrelated selectors | B |
| `token_economy` | pre-commit/report | Raw time values, dead/one-use aliases, duplicate semantics, checker-only tokens | B |
| `cross_language_timing` | pre-commit | Shared JS/CSS timings derive from one source or are equality-checked | B |
| `cross_browser_behavior` / `cross_browser_visual` | pre-push | Interactive contracts in Chromium/WebKit/Firefox; reviewed per-engine baselines | B |
| `visual_threshold_contract` | pre-commit | Screenshot assertions enforce ratio AND absolute-pixel thresholds | B |
| `browser_feature_compat` | pre-push | CSS/JS features vs declared browser floors | B |
| `spec_react_map` / `swiftui_name_lock` | pre-commit | Every public prop appears once in the SwiftUI→React map; renames can't drift from the approved mapping | B+A (complementary halves of one contract) |
| `spec_impl_story_drift` + `spec_impl_drift` Sizes/Tokens/ARIA facets + `story_prop_coverage` | pre-commit/pre-push | Public unions/defaults/options match specs and Storybook; finish the deferred facets; every public prop exercised by some story | B+A |
| `aria_contract_spec` | pre-push | spec `## Accessibility` roles/aria-* ↔ impl JSX symmetric diff | A |
| `story_id_exists` (e2e) | pre-push | Every story ID an e2e spec navigates to is actually exported | A (from the share-link critical) |
| `css_logical_properties` | pre-commit | Physical-axis CSS denied in favor of logical properties (CSS twin of `rtl_pointer_math`) | A |
| `glass_style_memoized` | pre-commit | Inline object/array literals into `style=`/engine hooks must be memoized | A |
| `hook_deps_exhaustive` | pre-commit | Missing dep-array identifiers (Biome gap) — high effort, scoped to components | A |
| `notion_backlink_present` | pre-commit (warn) | spec.md carries an LQ backlink matching the branch ticket | A |
| `controlled_sync_effect` | pre-push (advisory) | Controlled prop actually wired into render/effects, not read-once | A |
| `catalog_manifest` | pre-commit | Exports, docs pages, specs, story IDs, status, Apple analogue stay in parity | B |
| `docs_link_integrity` | pre-push | Every public export has a valid docs page; internal links resolve | B |

External package checks (B): `publint`, `@arethetypeswrong/cli`, API Extractor (or equivalent), type-level tests (`tsd`/`expect-type`), CSS compatibility scanner.

Gate-truth fixes to existing checkers (both audits): teach `package_boundaries.py` about motion; scope `padding_symmetry` to real moving-thumb components; tighten `no_raw_css_units`'s `style` word-boundary regex; make tokens build-output tests fail (not skip) when artifacts are missing; reset module state between zero-config tests so the dedup branch is actually exercised; delete the tautological MutationObserver test in glass-css.

## 13. Helpful skills to add (merged)

- `/audit-react-state` — per-component state classification, triad matrix, callback/effect/ref findings, required tests (B).
- `/audit-token-economy` — token inventory grouped public-scale/semantic/local/duplicate/one-use/unused/raw/checker-only; deletion targets private aliases, not public vocabulary (B).
- `/consumer-smoke` — pack, install into clean Vite + Next/RSC fixtures, build, render, verify CSS/declarations, report bundle sizes (B).
- `/cross-browser-component` — one component's behavior + reviewed visual matrix across three engines, separating semantic failures from engine-specific glass rendering (B).
- `/catalog-auditor` — typed registry vs exports, specs, locks, stories, screenshots, docs, roadmap (B).
- `/audit-gate-truth` — for a named rule, trace ADR claim → checker selection → executed command → produced artifact → parsed artifact → failure condition. Would have caught the stale-coverage path, the Chromium-only matrix, **and** the vacuous share-link e2e (B; validated by A's findings).
- `/docs-sync` — generate consumer pages from locked spec facts, public TSDoc, and named stories (B).
- `/apple-component-planner` — decide new-component vs variant vs composition vs alias vs out-of-scope (B; the §16.1–16.3 calls are already decided, use it for future gaps).

## 14. Implementation roadmap (B's phases, augmented with A)

### Phase 0 — Record the audit, protect the baseline

One tracking epic for contract truth, one for component breadth; every P0/P1 gets an LQ identifier with acceptance criteria from this document; capture packed sizes/declarations/test counts/screenshot counts as non-normative measurements; one component or one shared foundation per session. **Exit:** every P0/P1 owned and ordered; no feature component before its shared dependencies are scheduled.

### Phase 1 — Make contracts and gates truthful

1. **Motion scheduler try/catch + restart guard + throwing-subscriber test** (A critical — smallest, highest-blast-radius fix).
2. **share-link e2e story IDs** + a `story_id_exists` gate (A critical); establish why the gate was green and wire the e2e suite into a gate (decided §16.7).
3. Correct the default token platform to iOS (P0.B1).
4. Fresh coverage generation (P0.B3); make tokens build-output tests fail on missing artifacts (A).
5. Scope the padding checker; **delete vestigial tokens** (decided §16.5); fix the `no_raw_css_units` regex.
6. Raw-unit enforcement for CSS time values + shared JS/CSS timing; screenshot threshold enforcement.
7. npm README, package exports, platform claims, obsolete prop-hierarchy docs (P0.B2).
8. Remove/privatize `story-kit`; `publishConfig.access`; teach `package_boundaries` about motion; glass→tokens dependency declaration (A); drop `engines` from published runtime packages, keep the Node requirement at the workspace root (decided §16.4).

**Exit:** green gates correspond to current artifacts; no checker-only production tokens; the quick start compiles from the packed tarball; docs consistently say "iOS Liquid Glass design language rendered in supported web browsers".

### Phase 2 — Harden shared React foundations

1. `useControllableState` + full behavioral suite.
2. Slot repair (cancellation, ref merge memoization, production child validation, disabled suppression, no invalid-attribute leakage).
3. Shared presence/exit primitive.
4. Reference-counted overlay isolation.
5. Production-grade Popup positioning (collision, flip, shift, viewport padding, RTL — decided §16.9); migrate Picker's menu onto it; ref path through `Popup.Content`.
6. Collection identity/navigation helpers using the user-supplied `id` prop contract (decided §16.6); consolidate segmented-control's drifted copies.
7. `useLongPress` pointer-identity + button filtering (A).
8. StrictMode teardown + SSR harnesses; Material reconcile tests (A: currently zero coverage).

**Exit:** primitives pass contract suites independently; no component keeps a local copy of the state machine without a documented exception; nested overlays, interrupted animations, dynamic collections have regression tests.

### Phase 3 — Reactify and harden every existing component

Per component: API inventory → SwiftUI map via `/reactify-component` → human-approved breaking-change table → spec + lock update → failing contract/type tests → migration → stories/docs → unit/SSR/cross-browser/visual verification.

Order (B, unchanged — it front-loads the components carrying A's highs): ① Button, Link, TextField, Toggle ② Alert, ActionSheet, ContextMenu, Sheet ③ Picker, SegmentedControl, DisclosureGroup ④ Slider, Stepper, DatePicker ⑤ ShareLink, Gauge, ProgressIndicator, Icon ⑥ Form, GroupBox, EmptyState, Text, Label, LabeledContent, Divider.

Fold A's per-component findings (§6.10, §7) into each component's pass. Also resolve the cross-component consistency decisions (labelProps everywhere or nowhere; one activation-prop convention; distribution/display unification; one disabled implementation per shape; ref-type narrowing policy).

**Exit:** every public prop truthful, documented, consumed, mapped; every stateful component passes the shared matrix; every ref points at a documented element and works in a real consumer fixture.

### Phase 4 — Package and browser hardening

Aggregate + per-component entries; deterministic CSS layers; packed Vite + Next/RSC fixtures; `publint` / `arethetypeswrong` / API reports; real bundle budgets; behavior tests in three engines; reviewed per-engine baselines; periodic declared-floor verification; TS project references; fix the starter template's `latest` pins (A).

**Exit:** a Button-only consumer ships no unrelated code/CSS; types resolve under NodeNext/bundler; three-engine behavior demonstrably supported.

### Phase 5 — Add missing foundational components

Per the merged build order in §10 (decisions applied: Toggle.checkbox / Picker.radioGroup variants, standalone TextEditor on the TextField foundation, board-checked tickets for Panel/Popover/Menu/Dialog/Tooltip/Tabs/SearchField/Combobox/Banner). Each component: simulator reference → brief → locked spec + API map → failing tests → implement from corrected primitives → visual grade → cross-browser → docs + catalog metadata.

### Phase 6 — Public documentation and beta readiness

Catalog from the typed manifest; installation/theming/browser/SSR/form/composition guides; controlled+uncontrolled stories; fidelity notes without exposing private reference bundles; every example run against packed artifacts; final release-readiness audit with zero unresolved P0/P1.

## 15. First public beta acceptance criteria (merged)

1. No P0/P1 finding from **either audit** unresolved or un-superseded by an ADR — including the motion scheduler and share-link e2e criticals.
2. Default shipped token set is iOS.
3. README examples pass against the packed artifact.
4. Coverage freshly generated, floors met.
5. All public props consumed; all public refs truthful.
6. Controlled components pass the shared state/callback contract.
7. Collection components have stable identity and dynamic-update behavior.
8. Slot, Overlay, Popup, presence primitives pass conformance suites.
9. Packed package passes Vite and Next/RSC fixtures.
10. Public API/type reports checked and intentional.
11. Component-level JS/CSS budgets measured from real consumer builds.
12. Behavior passes in Chromium, WebKit, Firefox.
13. Every public component has a docs page, valid spec map, consumer recipes, catalog entry — and its spec matches its implementation (no phantom props/tokens/geometry).
14. ColorPicker, PageControl, the Toggle.checkbox / Picker.radioGroup variants (decided §16.1), and Panel (if ticketed) are implemented or explicitly marked as beta roadmap gaps.

## 16. Resolved decisions (2026-07-12)

Conflicts between the two source documents (and with recorded project decisions), each with the resolution made on 2026-07-12. Implementation is deferred to the roadmap phases; nothing below remains open except the verification steps explicitly noted.

1. **Checkbox/RadioGroup packaging.** B: standalone P0 components. A + project memory: variants. **✅ Decision: variants win — create LQ tickets for the `Toggle.checkbox` and `Picker.radioGroup` variants.** No standalone components; the recorded project decision stands.
2. **Panel / Dialog / Tooltip / Menu / Combobox / Banner (B-only proposals).** **✅ Decision: add LQ tickets where needed** — cross-check each against the Notion board (LQ-734→746) first; ticket only the ones not already covered.
3. **SecureField/TextEditor.** SecureField ships as a TextField mode. **✅ Decision for TextEditor: build it as its own standalone component, based on the existing TextField foundation** (reuse its shell, controlled-state, and native-`<textarea>` machinery) rather than folding it into TextField. A's "missing/single-line" coverage-table entry was internally stale — the multiline machinery already exists to build on.
4. **Node engines.** **✅ Decision (best-fix chosen): drop `engines` from the published runtime packages; keep the build-tool Node `>=22` requirement at the workspace root only.** Runtime code has no Node requirement; consumers should not see irrelevant install warnings. (A's "consistent" note and B's finding were both true — consistent ≠ appropriate.)
5. **Vestigial padding_symmetry tokens.** **✅ Decision: delete them.** Fix `padding_symmetry` first (explicit moving-thumb registry), then delete every checker-only token declaration/alias, and remove sibling contortions (Gauge's `no_raw_css_units` dodge) after tightening that checker's regex. A's praise of the anchors' comments is noted but overruled — well-documented fake design is still fake design.
6. **Collection key remedy.** **✅ Decision: stable `id`, supplied by the consumer as a prop, on every public collection item.** Index-as-key is rejected. The `id` contract also serves active-item reconciliation, duplicate-label support, and the `collection_invariants` gate. Applied once in the shared collection helpers, used by Alert/ActionSheet/ContextMenu/Picker/SegmentedControl.
7. **Green gates vs failing e2e.** **✅ Decision: fix both sides — fix the broken share-link e2e specs AND fix the gates.** Verify which command actually runs `*.e2e.spec.ts` (the likely explanation for both audits being "true": the e2e suite isn't executed on the verified paths), wire the e2e suite into a gate, and add `story_id_exists` so a spec can never target a nonexistent story again.
8. **Bundle budgets.** **✅ Decision: ignore.** No reconciliation needed between the existing `bundle_budget` checker and B's `consumer_bundle_budget` proposal; the proposal stands in §12 on its own merits and the question is dropped.
9. **Popup positioning.** **✅ Decision: it is a real gap — make Popup positioning production-grade** (collision detection, flip, shift, viewport padding, available-size custom properties, RTL). Same remedy as B's P1.3; A's silence was a correctness-only review scope, not a counter-finding. Engine choice (proven floating-positioning library vs in-house placement matrix) stays an implementation call in Phase 2.
10. **Overlay inert severity.** **✅ Decision: same fix regardless of the severity split** — the reference-counted hide-others manager (P0.B5). Write the failing nested-overlay/pre-inert test first; it pins the real severity and becomes the regression guard.
11. **Motion scorecard.** B scored "core glass/motion engineering" 8.5/10 with zero motion findings; A's worst finding is the motion scheduler freeze. **✅ Decision: revise the dimension to 10/10 as the quality bar — do not understate it.** The scheduler critical is handled as P0.A1 (priority via the merged P0 list, not via a score discount).
12. **Line-number drift.** The audits cite slightly different line numbers for the same constructs (both audited `d5746d6`). Treat all line refs as approximate anchors; file/symbol references agree. No action.
