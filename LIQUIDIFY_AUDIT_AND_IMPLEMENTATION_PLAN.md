# Liquidify v0 Architecture Audit and Implementation Plan

> Audit date: 2026-07-12  
> Baseline: clean commit `d5746d6` (`Merge pull request #140 from juanchavezcornejo/LQ-721-overlay-components`)  
> Product: `@liquidify/react`, a public React component library implementing Apple's iOS Liquid Glass design language  
> Status: pre-release v0; breaking changes are allowed

## 1. Executive summary

Liquidify already has a stronger engineering foundation than most pre-release component libraries. It is spec-driven, has a real CSS/SVG glass engine, maintains an unusually large unit and visual regression corpus, enforces named exports and token usage, and consistently pairs components with specs, tests, stories, and browser tests. On the audited snapshot:

- All six workspace packages build successfully.
- All tests pass, including **1,377 React tests**, 201 glass tests, 40 token tests, and 17 motion tests.
- The current pre-commit and pre-push gate suites exit successfully.
- The public React catalog contains 24 component folders plus the `Icon` primitive.
- The repository contains 198 committed PNG visual baselines, although the component matrix remains heavily Chromium-oriented.

The principal risk is not lack of effort or test volume. It is **contract drift**: several written rules, public APIs, generated artifacts, and gates do not describe or enforce the same reality.

The most urgent examples are:

1. The accepted architecture is iOS-only, but the default CSS consumed by `@liquidify/react` is generated from the macOS token set.
2. The npm-facing README teaches an obsolete provider and an invalid Button variant.
3. The coverage gate can approve stale coverage reports because the test gate does not generate the reports it reads.
4. Fundamental composition and overlay primitives contain behavior that will leak into every future component.
5. Controlled/uncontrolled state is locally consistent but duplicated across components, has no controlled-mode switch protection, and does not share one executable behavioral contract.
6. Some public prop bases promise `ref` and `tint` while concrete components silently discard them.
7. The token checker has caused deliberately unused “vestigial” tokens to be added to production CSS.
8. Browser declarations promise Safari, Chrome, and Firefox, but component visual regression is enforced only in Chromium.
9. The single 6,700+ line stylesheet and root-only JavaScript entry make component-level CSS consumption and realistic bundle budgets impossible.
10. Important Apple controls and web-production primitives are still absent, notably `ColorPicker`, `PageControl`, `Checkbox`, `RadioGroup`, and `Panel`.

The right sequence is therefore:

1. Make the existing contracts truthful.
2. Harden shared state, composition, overlay, collection, and ref primitives.
3. Correct every existing component API before adding breadth.
4. Establish real packed-consumer, bundle, and cross-browser gates.
5. Add missing controls through the existing simulator/spec/TDD pipeline.
6. Publish consumer-quality documentation generated from the same contracts.

## 2. Audit scope and method

### Included

- `packages/@liquidify/react`
- `packages/@liquidify/glass`
- `packages/@liquidify/motion`
- `packages/@liquidify/tokens`
- Component specifications and ADRs
- Root and package READMEs
- VitePress documentation and Storybook/playground examples
- Package exports, TypeScript declarations, build configuration, CSS delivery, and tree-shaking behavior
- Unit, browser, visual, SSR, and gate architecture
- Safari, Chrome, and Firefox support at the repository-declared floors
- Token correctness, token economy, raw values, duplicate aliases, dead tokens, and checker-induced tokens
- Every public component's props, state ownership, callback semantics, refs, composition, and collection behavior
- Missing Apple counterparts and complementary production primitives

### Excluded for this audit

- CI/CD workflow implementation
- Publishing, provenance, signing, and release automation
- Backward compatibility, because no public version has shipped
- A complete WCAG compliance program

Accessibility is not scored as a primary workstream. However, semantic defects that break core interaction contracts—such as a disabled polymorphic Button still activating its child—remain release blockers.

### Sources of truth

The review uses the current source tree, locked component specs, accepted ADRs, and the project-local `/reactify-component` rules. Apple-to-React mapping follows these principles:

- Preserve recognizable SwiftUI vocabulary when it maps cleanly.
- Prefer established React and native DOM conventions where SwiftUI concepts do not map directly.
- Use the library's existing controlled triads:
  - `value` / `defaultValue` / `onChange`
  - `checked` / `defaultChecked` / `onChange`
  - `open` / `defaultOpen` / `onOpenChange`
- Do not add backward-compatible aliases in v0.
- Keep behavior and visual fidelity separate from naming/API translation.

### Verification run on the audited baseline

```text
pnpm test                           PASS
pnpm build                          PASS — 6/6 packages
pnpm run check --stage pre-commit  PASS
pnpm run check --stage pre-push    PASS
```

Passing these commands proves the current executable gates are green. It does **not** prove that every intended rule is covered; several findings below are cases where a green gate validates the wrong artifact or an incomplete matrix.

## 3. Quality scorecard

| Dimension | Score | Assessment |
| --- | ---: | --- |
| Core glass/motion engineering | 8.5/10 | Strong CSS/SVG architecture, generated values, fallbacks, goldens, and motion primitives. |
| React component implementation | 7/10 | Many components are defensive and well tested; shared primitive defects and duplicated state patterns lower the score. |
| Public API design | 6/10 | Consistent naming direction, but several props are untruthful, under-typed, or omit native capabilities. |
| State ownership and callbacks | 6.5/10 | Correct `prop !== undefined` discriminators almost everywhere; no shared mode-switch/no-op/callback contract. |
| Token architecture | 6/10 | Excellent deterministic infrastructure undermined by the wrong default platform, raw timing gaps, and checker-induced dead tokens. |
| Browser confidence | 5/10 | Declared floors and engine fallbacks exist, but component regression remains primarily Chromium-only. |
| Test architecture | 8/10 | Large, fast suite with strong unit depth; freshness, cross-browser breadth, and consumer fixtures are missing. |
| Specs and ADR discipline | 7/10 | Strong structure and locking; meaningful drift exists between accepted decisions, specs, stories, and implementation. |
| Public documentation | 2.5/10 | The package README is actively misleading and the docs application is essentially empty. |
| Public npm readiness | 4/10 | Builds work, but setup docs, package surface, CSS granularity, consumer fixtures, and export validation are not ready. |
| Apple component breadth | 6/10 | A substantial 24-component base, with conspicuous foundational gaps. |
| Overall v0 readiness | **6.2/10** | Promising architecture that needs contract consolidation before breadth or release. |

## 4. What is already strong

The implementation plan should preserve these strengths:

- Components consistently ship with a source file, unit tests, browser tests, stories, a locked spec, and a spec hash.
- Named exports and explicit type exports are used throughout the public root.
- Most stateful controls correctly distinguish controlled mode with `prop !== undefined` rather than truthiness.
- Slider and Stepper perform unusually careful finite-number normalization and clamping.
- Portal primitives include SSR guards and carry theme scheme across the portal boundary.
- Pointer capture and gesture cleanup are already strong in Slider.
- `useId` is used in many components to produce stable accessible relationships without server/client random IDs.
- The glass package has engine-level tests, generated-token freshness checks, golden filter trees, material fallback tests, and performance-governor tests.
- Existing token gates cover reference existence, category validity, platform parity, generated freshness, CSS namespacing, raw length/color bans, forced-colors, and theme-aware color use.
- The project treats specs and tests as executable design work rather than post-hoc documentation.
- The simulator-reference pipeline is the right fidelity oracle for an Apple-inspired library.

The plan below fixes mismatches around this foundation; it does not replace the foundation.

## 5. Severity model

| Severity | Meaning |
| --- | --- |
| P0 — Release blocker | Public setup is broken, a core interaction can violate its contract, or a gate can report a false green. |
| P1 — Architectural blocker | A shared abstraction or public contract will multiply defects as components are added. |
| P2 — Important | Material quality, compatibility, or maintainability issue that should be fixed before the first release. |
| P3 — Polish | Useful improvement that can follow the first coherent public beta. |

## 6. P0 findings — fix before component expansion

### P0.1 The public React package ships the wrong platform's default tokens

**Evidence**

- `docs/adr/0014-ios-only-engine.md:23-40` accepts a single iOS baseline and says macOS/iPadOS token sources remain archived and unread.
- `packages/@liquidify/tokens/build.mjs:95-104` builds all three platforms and copies the macOS result to the default output.
- `packages/@liquidify/tokens/package.json:18` maps `./variables.css` to `build/web/macos/variables.css`.
- `packages/@liquidify/react/src/styles.css:27` imports that default `variables.css` entry.

**Why this matters**

The glass engine and accepted design intent are iOS-only, while typography, colors, durations, and hit-target tokens come from macOS. This is not a documentation discrepancy; it changes the pixels consumers receive.

**Implementation**

1. Make `build/web/ios/variables.css` and the iOS JSON the only default public artifacts.
2. Stop the normal build from reading archived macOS/iPadOS source directories.
3. Keep archived source files on disk, as the ADR requires, without exporting or compiling them.
4. Update comments, tests, and package exports to say “iOS baseline.”
5. Add `exported_platform_token_identity`, which byte-compares the default artifacts with the iOS artifacts and rejects build reads of archived platform directories.

**Acceptance criteria**

- `@liquidify/tokens/variables.css` is byte-identical to the generated iOS CSS.
- React's aggregate stylesheet imports the iOS default.
- No regular build output says “macOS + iOS + iPadOS.”
- Archived macOS/iPadOS tokens remain unchanged and unreferenced.

### P0.2 The npm README teaches a broken first-run experience

**Evidence**

- `packages/@liquidify/react/README.md:16-23` imports removed `GlassRoot` and uses nonexistent `variant="primary"`.
- The example omits `@liquidify/react/styles.css`.
- The root README uses the current zero-config setup and stylesheet import at `README.md:26` and `README.md:40`.

**Why this matters**

The package README is what npm consumers see. A consumer following the only quick start gets either a type error, a missing export, or an unstyled component.

**Implementation**

1. Make the package README the canonical public quick start.
2. Make the zero-config example install only `@liquidify/react`. If an advanced example imports `Theme`, `Material`, or `Backdrop` directly from `@liquidify/glass`, either document `@liquidify/glass` as an additional direct dependency or re-export those supported providers from the React package; do not rely on consumers importing an undeclared transitive dependency under pnpm.
3. Import the public stylesheet explicitly.
4. Use an actually supported Button variant or the default.
5. Explain the automatic glass/provider behavior and the browser fallback.
6. Extract every TS/TSX code fence and typecheck it against `pnpm pack` in `public_readme_smoke`.

### P0.3 Coverage can be stale while the pre-push gate is green

**Evidence**

- `scripts/checks/unit_tests.py:21-27` runs tests with a JSON reporter but no coverage flag.
- `scripts/checks/coverage_floor.py:21-47` reads existing `coverage-summary.json` files.
- The coverage reader has no freshness timestamp, run ID, input hash, or current-tree identity check.

**Why this matters**

A previous green report can approve a changed tree whose current coverage was never measured. High coverage numbers are only useful if the gate proves they belong to the code being pushed.

**Implementation**

1. Add one authoritative workspace `test:coverage` command.
2. Write reports to a run-specific temporary directory.
3. Execute coverage immediately before reading floors.
4. Store and verify the current tree hash/run ID alongside each summary.
5. Remove or ignore stale package-local reports before measurement.
6. Align documented floors with executable floors for glass, motion, React, and tokens.

### P0.4 Slot composition breaks cancellation and disabled polymorphic controls

**Evidence**

- `packages/@liquidify/react/src/shared/slot.tsx:35-44` always invokes the owner and child handlers without honoring cancellation.
- `packages/@liquidify/react/src/components/button/button.tsx:254-289` relies on Slot for `asChild` composition.

**Impact**

A loading or disabled Button rendered as an anchor/custom child can still run the child's handler or navigate. The owner event is typed as a button event even when the actual element is not a button.

**Implementation**

Adopt a Radix-style Slot contract:

1. Require exactly one valid React element in all builds.
2. Merge refs deterministically.
3. Compose handlers in a documented order.
4. Let `event.defaultPrevented` cancel the second handler.
5. Give owner-level disabled/loading semantics an explicit hard-suppression path.
6. Preserve class, style/custom-property, ARIA, and data attributes without silent loss.
7. Add type-level polymorphic element/ref/event tests.

### P0.5 Modal isolation destroys pre-existing page state

**Evidence**

- `packages/@liquidify/react/src/shared/overlay.tsx:187-201` writes `inert` and `aria-hidden`, then removes both on cleanup.

**Impact**

If a body child was already inert or hidden, closing the overlay incorrectly makes it interactive. Nested overlays can also undo each other's isolation.

**Implementation**

Create a reference-counted hide-others manager that:

- snapshots previous attributes/properties;
- increments ownership for nested overlays;
- restores only when the final owner releases;
- handles portals mounted and unmounted during the overlay lifetime;
- is tested under StrictMode and nested modal sequences.

### P0.6 Public prop bases promise values that components discard

**Evidence**

- `LiquidBaseProps` declares `ref` in `liquid-component-props.ts:133-146`, and `PresentationalProps` adds `tint` in `liquid-component-props.ts:234-260`.
- Alert, ActionSheet, ContextMenu, and Sheet accept inherited props but do not forward their public `ref`; `tint` is likewise accepted without effect.

**Why this matters**

TypeScript tells consumers a capability exists. Silently discarding it is worse than omitting it from the type because no compile-time or runtime feedback identifies the mistake.

**Implementation decision**

- Narrow each component to the smallest truthful base.
- Forward `ref` to a documented semantic root when the component genuinely has one.
- Remove `tint` from components whose Apple/visual contract does not support it.
- Do not retain compatibility aliases.
- Add `public_prop_consumption`, which verifies that every inherited public axis is read and either forwarded or intentionally transformed.

## 7. P1 findings — repair shared architecture

### P1.1 Controlled state is consistent in shape but duplicated in behavior

Every triad correctly uses `prop !== undefined` to detect controlled mode. However, each component separately implements the same state machine, and none protects against controlled-to-uncontrolled switching. Switching back to uncontrolled reveals the original or stale internal seed.

Examples:

- `toggle.tsx:201-203`
- `slider.tsx:279-281`
- `picker.tsx:256-258`
- `sheet.tsx:139-141`
- `disclosure-group.tsx:219-221`

**Target primitive**

```ts
interface ControllableStateOptions<T> {
  readonly value: T | undefined
  readonly defaultValue: T
  readonly onChange?: (next: T) => void
  readonly shouldNotify?: (previous: T, next: T) => boolean
  readonly componentName: string
  readonly propName: string
}

function useControllableState<T>(
  options: ControllableStateOptions<T>,
): readonly [T, (next: T | ((previous: T) => T)) => void]
```

Required semantics:

- Capture the initial controlled mode in a ref for diagnostics only.
- Resolve each render from the current `value !== undefined` result so a mode-switch misuse remains deterministic; warn in development when that result differs from the captured initial mode.
- Never copy a controlled value into internal state.
- Ignore later changes to `defaultValue`.
- Support functional updates to prevent stale-closure toggles.
- Notify exactly once according to a component-specific no-op policy.
- Keep `onChange` current without rebuilding unrelated handlers unnecessarily.

Value, checked, expanded, and open triads should share this implementation while retaining their public prop names.

### P1.2 Exit-animation state uses multiple incompatible patterns

- Overlay and DisclosureGroup derive exit state in effects, creating a close commit where content can disappear before being remounted for exit animation.
- Popup uses render-phase state adjustment to avoid that flicker.
- Sheet mutates refs during render to track the open transition.

These approaches should not remain independent.

**Implementation**

Create one internal presence primitive with explicit states:

```text
unmounted → entering → mounted → exiting → unmounted
```

It must:

- preserve the same DOM node during exit;
- respond synchronously enough to avoid a painted null frame;
- skip exit under reduced motion;
- handle interrupted close/reopen;
- cancel timers/listeners on unmount;
- tolerate StrictMode and aborted concurrent renders;
- expose `present` and `data-state`, not component-specific animation policy.

### P1.3 Popup positioning is not production-grade

`packages/@liquidify/react/src/shared/popup.tsx:168-205` anchors only to the requested side. It does not flip, shift, constrain size, or avoid viewport edges.

**Implementation**

- Centralize all anchored overlays on one geometry layer.
- Support logical placement, collision detection, flip, shift, viewport padding, available-size custom properties, and RTL.
- Prefer a proven floating-positioning engine if its bundle cost is acceptable; otherwise encode the smaller supported placement matrix once and test it exhaustively.
- Migrate Picker's bespoke menu implementation to Popup rather than maintaining two dismissal/positioning systems.

### P1.4 Sheet claims the entire card as a drag surface

`sheet.tsx:188-227` starts resizing from pointer-down anywhere in the card, including inputs, buttons, sliders, and scrollable content. Its window listeners do not fully handle pointer identity, `pointercancel`, window blur, or unmount during a gesture.

**Implementation**

- Make the drag indicator/dedicated pan region the default gesture owner.
- If content panning is later supported, use directional/scroll-boundary arbitration.
- Use pointer capture and track `pointerId`.
- Terminate on `pointerup`, `pointercancel`, lost capture, blur, close, and unmount.
- Never intercept a nested interactive target without an explicit opt-in.

### P1.5 Collection identity is under-specified

Alert, ActionSheet, and ContextMenu key rows by `role + label`; duplicate labels are valid content and produce collisions. Picker and SegmentedControl assume unique `value` without enforcing it. Mutable collections can strand an active index or selected value.

**Implementation**

1. Require a stable `id` or unique `value` for every public collection item.
2. Permit duplicate visible labels.
3. Validate duplicates in development and test the production fallback.
4. Re-resolve active/selected items by identity after reorder/removal/disable.
5. Define empty, one-item, all-disabled, and missing-controlled-value behavior.
6. Share helpers for next-enabled-item navigation and identity validation.

### P1.6 TextField is not sufficiently compatible with the React form ecosystem

`text-field.tsx:95-142,253-349` forwards its public ref to the wrapper rather than the native input/textarea and omits common native field capabilities.

**Implementation decision**

- Keep `ref` on the semantic native input for the normal case.
- If wrapper access is still needed, add an explicitly named `rootRef` rather than making `ref` surprising.
- Extend the applicable native input/textarea attributes while omitting only props whose semantics Liquidify owns.
- Support `name`, `autoComplete`, `inputMode`, `readOnly`, `maxLength`, `minLength`, `pattern`, `required`, `onBlur`, `onFocus`, and form registration.
- Model single-line and multiline modes as a discriminated union so ref and native attributes remain accurate.
- Sanitize `lineLimit` before emitting rows or custom properties.

### P1.7 CSS packaging prevents real per-component consumption

The React build emits a root JavaScript entry plus a shared stylesheet of roughly 104 KB uncompressed. `styles.css` is more than 6,700 lines and carries every component selector. `splitting: false` and the lack of component subpath exports make a single Button import pay for the entire CSS catalog.

**Implementation**

- Keep `@liquidify/react` and `@liquidify/react/styles.css` as convenience aggregate entries.
- Add supported component subpaths such as `@liquidify/react/button` only after the API report is stable.
- Co-locate or generate per-component CSS layers with explicit dependency ordering for shared primitives.
- Ensure aggregate CSS is a deterministic composition of those layers.
- Measure the packed consumer bundle, not gzipped authored source.
- Add a selector-leakage assertion: importing Button must not emit unrelated DatePicker/Sheet selectors.

### P1.8 The token checker is shaping fake production design

`scripts/checks/padding_symmetry.py:51` has no non-control exceptions and infers moving-control geometry too broadly. Production CSS contains documented “vestigial checker anchors” for EmptyState, Gauge, DisclosureGroup, LabeledContent, GroupBox, Card, Form, and Section.

Examples appear around:

- `styles.css:5175-5199`
- `styles.css:5313-5326`
- `styles.css:5744-5759`
- `styles.css:5923-5932`
- `styles.css:6110-6126`
- `styles.css:6273-6370`

**Implementation**

- Replace naming inference with an explicit registry of components that actually own a moving thumb/indicator.
- Or infer only from selectors that apply the token to a real moving element.
- Delete checker-only token declarations and aliases after fixing the checker.
- Add a meta-test proving a static presentational component does not need fake track/thumb tokens.

### P1.9 Component browser regression is Chromium-only

`scripts/checks/visual_regression.py:32-70` explicitly gates only `GATE_PROJECTS = ("visual",)`. WebKit runs tagged glass survival tests; Firefox's project currently has no tagged component specs.

**Implementation**

Use a tiered matrix rather than expecting identical pixels:

1. **Behavior matrix:** every interactive component runs in Chromium, WebKit, and Firefox.
2. **Visual matrix:** reviewed representative states run per engine with engine-specific baselines.
3. **Fidelity oracle:** simulator comparison remains the design judgment, not a cross-engine pixel equality assertion.
4. **Browser-floor acceptance:** document that Playwright's current engines are not exact Safari 17.5/Chrome 123/Firefox 121 binaries; run periodic manual/cloud verification against the declared floors.

## 8. P2 findings — correct existing public APIs

### Public export and package surface

- `@liquidify/react/story-kit` is exported publicly even though its source describes it as development-only. Move it to playground tooling or a separate private package.
- Root exports omit useful public types such as `FormBodyProps`, `FormHeaderProps`, and `LinkVariant`, and omit `ICON_NAMES` if strict icon discovery remains a supported feature.
- Browser-first runtime packages declare Node `>=22`, which can create irrelevant install warnings for consumers. Keep the build-tool Node requirement at the workspace root unless runtime code truly requires it.
- React peers support only React 19. That is acceptable for v0 if intentional; document it and verify it in consumer fixtures.

### Link

`href` is optional while the default inline variant renders an anchor. `<Link onClick>` can therefore render a non-link `<a>` without `href`.

Use a discriminated union:

- navigation/inline mode requires `href` and accepts native anchor props;
- action mode renders a button and accepts button props;
- the ref and event types follow the chosen element.

### Stepper

Value and callback-only modes currently permit contradictory prop combinations. Define discriminated public modes and reject zero/negative steps unless reverse semantics are explicitly designed. Normalize Home/End behavior against normalized bounds, not raw inverted props.

### ShareLink

All Web Share rejections are swallowed. Ignore only user cancellation (`AbortError`). Add `onError` or a documented fallback path for permission, security, and runtime failures.

### DatePicker

- The visible year wheel is fixed to 1900–2100 while controlled `Date` values outside that range are accepted.
- Invalid `Date` objects are unsanitized.
- `new Date()` as an implicit default can theoretically cross a date boundary between SSR and hydration.
- Locale, calendar, first-day-of-week, and date-range contracts are not public.

Make the supported range explicit and configurable, validate dates consistently, and use a deterministic SSR strategy for an omitted default.

### Picker

- Value control is public, but menu open state is only uncontrolled through `defaultOpen`.
- The menu duplicates Popup's state, portal, positioning, and dismissal behavior.
- Dynamic removal of the selected value has inconsistent fallbacks across variants.

Add `open` and `onOpenChange` for the menu variant, consolidate on Popup, and define missing-selection behavior once.

### SegmentedControl

- Only direct `SegmentedControl.Item` children are recognized; fragments, wrappers, or memoized abstractions are silently dropped.
- Duplicate values are not rejected.
- A missing controlled value can visually fall back to index zero while the public value remains different.

Prefer a clear data API or a compound-item registration model. Do not silently filter valid React composition without documenting it.

### Toggle

Pointer cancellation currently settles the existing value through the same callback path, so `onChange` can fire even when the value did not change. Cancellation and disabled/no-op interactions must not report a semantic change.

### Slider

When bounds shrink, uncontrolled display clamps the value without reconciling stored state. Expanding bounds can resurrect the old value. Keyboard commits also call `onChange` unconditionally, so ArrowRight at the maximum or Home at the minimum reports a change that did not occur. Decide whether bound changes commit a new uncontrolled value, suppress no-op keyboard callbacks, and encode both decisions in shared contract tests.

### Gauge

Nonfinite inputs are handled well, but inverted bounds can produce invalid ARIA ranges. Normalize or reject bounds before both visual and ARIA output.

### ProgressIndicator

Validate cross-products between explicit `variant` and `value`: a determinate ARIA value should correspond to a determinate visual, and an indeterminate linear state should be deliberately supported rather than emerging from missing props.

### Text and Button polymorphism

Runtime `as`/`asChild` behavior is broader than TypeScript's ref, event, and native prop model. Use a consistent polymorphic strategy or deliberately expose a smaller, truthful surface.

### Icon

`IconName | (string & {})` accepts any string, defeating typo checking and silently rendering a placeholder. Prefer a strict built-in `IconName` plus a separate explicit custom/fallback glyph path.

### Non-glass components coupled to the glass engine

Form, EmptyState, GroupBox, and Text call `useGlass` and discard the output solely to satisfy an architectural gate. Remove the obligatory-glass rule for components whose accepted visual contract is intentionally non-glass.

## 9. Per-component React props and state matrix

Legend:

- **D** — display/stateless; output should derive directly from props.
- **V** — value/checked controlled triad.
- **O** — open/expanded controlled triad.
- **T** — transient interaction state that does not belong in the public value contract.

| Component | Model | Current assessment | Required action |
| --- | --- | --- | --- |
| ActionSheet | O + T | Open triad is correct; active index can become invalid when actions change. Inherited ref/tint are dropped; label-based keys collide. | Use shared controllable state, stable item IDs, live active-item reconciliation, truthful base/ref, and element-only trigger typing. |
| Alert | O | Basic triad is correct. An action exception prevents dismissal; keys collide; inherited props are dropped. | Define callback/dismiss order, stable IDs, error behavior, and truthful ref/base. |
| Button | D + imperative T | No React value state. `asChild` event/ref types are unsound and disabled child activation leaks through Slot. | Repair Slot first; add polymorphic type tests and native form/button props. |
| ContextMenu | O + T | Open triad and long-press cleanup are sound. Dynamic items can strand active index; keys collide. | Stable identity, active-item reconciliation, pure preview contract, composable trigger/source. |
| DatePicker | V + T | Controlled selection is derived correctly; visible month syncs in an effect and can render one stale frame. Range and invalid dates are undefined. | Sanitize dates, define range/locale, make controlled synchronization paint-safe, and expand SSR tests. |
| DisclosureGroup | O + T | Expanded triad is correct. Effect-derived exiting can unmount/remount content. | Adopt shared presence primitive and callback cancellation policy. |
| Divider | D | Clean derived component with a truthful root ref. | Preserve; use as a stateless exemplar. |
| EmptyState | D | Stable derived IDs and no state; discarded glass hook adds coupling. | Remove fake glass participation and checker-only tokens. |
| Form / Section | D | Composition is render-derived. Direct `child.type` matching rejects wrappers/fragments; some prop types are not root-exported. | Choose and document either strict direct slots or context-based composition; export all public compound types. |
| Gauge | D | Value fraction is derived and layout-effect CSS synchronization is appropriate. | Normalize inverted bounds and keep ARIA/visual ranges identical. |
| GroupBox | D | Stateless with stable labeling; unnecessary discarded glass hook. | Remove fake glass participation. |
| Label | D | Clean prop-derived output and root ref. | Preserve; align its stale spec/story text. |
| LabeledContent | D | Correct derived labeling/layout. | Preserve narrow DOM contract or explicitly add native props—do not drift accidentally. |
| Link | D | Optional `href` permits a non-link anchor; ref and props are not discriminated. | Split navigation and action modes with native element-specific props. |
| Picker | V + O + T | Value triad is correct. Menu open is uncontrolled-only and its popup logic is duplicated. | Add open triad, consolidate Popup, enforce unique values, define dynamic item behavior. |
| ProgressIndicator | D | Correct one-way status value model. | Validate `variant × value` combinations and their ARIA/visual agreement. |
| SegmentedControl | V + T | Value triad is correct. Dynamic/missing values and direct-child filtering are fragile. | Enforce identity and collection invariants; choose a composition contract; track timers. |
| ShareLink | D + async | Derived payload is appropriate; all errors are swallowed. | Ignore only cancellation, expose failure, and document fallback/availability behavior. |
| Sheet | O + T | Open triad is correct. Detent state can become invalid; render-time ref mutation and whole-card drag are unsafe. | Shared state/presence, detent reconciliation, dedicated gesture owner, full teardown. |
| Slider | V + T | Strong finite normalization and pointer capture. Bounds changes can resurrect stale internal state, and keyboard no-ops still emit `onChange`. | Define bound-update semantics, suppress no-op callbacks, and add contract cases. |
| Stepper | V / action | State discriminator is correct; modes and bounds/step inputs are under-typed. | Use discriminated modes, positive finite step, normalized keyboard edges. |
| TextField | V | Controlled triad is correct; wrapper ref and missing native props block form integration. | Native input ref by default, discriminated input/textarea modes, sanitize rows. |
| Text | D | Derived typography is clean; runtime polymorphism is under-typed and glass hook is discarded. | Truthful polymorphic typing or narrower `as`; remove fake glass coupling. |
| Toggle | V + T | Controlled state and gesture separation are generally strong. Cancel can emit a no-op change. | Shared callback-truth behavior; cancel timers and never emit on cancel/no-op. |
| Icon | D | Render/ARIA state is derived cleanly. Open string typing defeats discovery and typo safety. | Strict built-in names plus explicit custom/fallback path. |

## 10. Canonical React behavioral contracts

These rules should be executable and reused for every relevant component.

### Controlled/uncontrolled contract

For each triad:

1. Controlled mode is selected only by `value !== undefined` (or the equivalent checked/open prop).
2. `defaultValue` seeds once and later changes are ignored.
3. A user request updates internal state only in uncontrolled mode.
4. The semantic callback fires in both modes.
5. Disabled, cancelled, and no-op requests do not emit unless a component explicitly documents repeat notifications.
6. Switching mode after mount warns in development and is unsupported.
7. Parent-driven controlled changes do not call the consumer callback.
8. Derived visual state follows the controlled prop without a stale painted frame where practical.

### Collection contract

1. Identity is stable and independent from the visible label.
2. Duplicate identities fail clearly in development.
3. Empty and all-disabled collections have defined keyboard and render behavior.
4. Removing/reordering/disabling the active item re-resolves focus predictably.
5. Removing the selected uncontrolled item follows one documented fallback.
6. A missing controlled value does not silently display a different selected value.

### Callback contract

1. Callbacks receive semantic values, not raw DOM events, unless explicitly named native event handlers.
2. Each interaction emits at most once.
3. Callback order is documented for item action, value change, and dismissal.
4. Errors are not swallowed except explicitly classified cancellations.
5. Async completion after unmount has documented behavior and does not mutate torn-down state.

### Ref and native-prop contract

1. Every component documents its ref target. The default is the component's semantic DOM root; a native form/control component should target its primary native interactive element when that is the consumer-facing contract.
2. If consumers need both a composite root and a nested native control, expose one as `ref` and the other through an explicitly named secondary ref without silently changing existing measurement/className semantics.
3. Polymorphic roots produce matching ref, event, and native attribute types.
4. Public base props are never silently ignored.
5. Components that represent native controls support normal form, focus, and automation use cases.

### Effect and transient-state contract

1. Every listener, pointer capture, animation callback, timer, and observer has teardown.
2. Teardown works on close, unmount, StrictMode remount, cancellation, and window blur where relevant.
3. Render does not mutate external state or refs used as committed transition state.
4. Derived values are not copied into state unless independent user manipulation requires it.
5. Exit presence preserves a node continuously rather than unmounting and remounting it.

## 11. Component coverage audit

### Current coverage

| Product area | Present |
| --- | --- |
| Actions | Button, Link, ShareLink |
| Boolean/value selection | Toggle, SegmentedControl, Picker |
| Numeric input | Slider, Stepper |
| Date | DatePicker |
| Status/display | ProgressIndicator, Gauge, EmptyState, Text, Label, LabeledContent |
| Forms/layout | Form, Section, GroupBox, Divider |
| Overlays | Alert, ActionSheet, ContextMenu, Sheet |
| Disclosure | DisclosureGroup |
| Visual primitive | Icon |

### Do not duplicate concepts already covered

- SwiftUI `Switch` maps to `Toggle`.
- Secure field and multiline text-editor behavior are TextField modes unless their native contracts force a split.
- SwiftUI `ProgressView` maps to `ProgressIndicator`.
- Basic select behavior maps to Picker's menu variant.
- Confirmation dialogs and context menus already map to ActionSheet and ContextMenu.

### Missing-components priority

| Priority | Component | Why it belongs |
| --- | --- | --- |
| P0 | ColorPicker | Explicit Apple counterpart and a conspicuous form-control gap. Requires color model, native fallback, and popover architecture. |
| P0 | PageControl | Explicit Apple counterpart and the missing primitive for paged/carousel state. |
| P0 | Checkbox | Foundational multi-selection control; already promised by the roadmap. |
| P0 | RadioGroup | Foundational exclusive-selection semantics; already promised by the roadmap. |
| P0 | Panel | Canonical presentational glass surface; prevents consumers from reaching into private Card primitives. |
| P1 | Dialog | Generic modal foundation beneath specialized Alert/Sheet behavior. |
| P1 | Popover | Public anchored-overlay primitive built on corrected Popup positioning. |
| P1 | Menu | Generic compound menu semantics shared by Picker/ContextMenu/ActionSheet. |
| P1 | Tooltip | Standard anchored disclosure with hover/focus/delay behavior. |
| P1 | Tabs / TabView | Complements PageControl and SegmentedControl with content ownership and keyboard semantics. |
| P1 | SearchField | Production specialization with clear/search affordances and native search behavior. |
| P1 | Combobox | Necessary production input primitive; should reuse corrected Popup and collection foundations. |
| P2 | Navigation/list primitives | Navigation bar, tab bar, list, section, and row composition. |
| P2 | Badge | Common compact status primitive. |
| P2 | Banner/Notice | Nonmodal application status and notification primitive. |

### Build order for missing components

Do not build all P0 components immediately. Their dependency order is:

1. Shared state, Slot, Overlay/Popup, collection identity, and Panel.
2. Checkbox and RadioGroup, which validate the corrected state and collection contracts.
3. PageControl, which validates controlled selection without overlay dependencies.
4. ColorPicker, after Popup/Popover, TextField/form integration, and color-model decisions are stable.
5. Generic Dialog/Popover/Menu primitives.
6. Tabs, SearchField, Combobox, and navigation/list breadth.

Every new component must use the existing capture → understand → spec → scaffold → TDD implementation → visual-grade → verification pipeline.

## 12. Documentation and specification findings

### Consumer documentation

`apps/docs/index.md` is effectively a placeholder. Before a public beta it needs:

- installation and CSS setup;
- supported React and browser versions;
- the iOS-only design-language statement;
- one page for every public component;
- props and defaults generated from public TypeScript/TSDoc;
- controlled and uncontrolled recipes;
- form and composition examples;
- browser/fallback limitations;
- Apple-name to React-name search terms;
- runnable examples tested against the packed artifact.

### Spec and story drift

Current examples include:

- Label's spec claims its story does not exist although a live story exists.
- Toggle's spec story table and inherited prop description do not match its current story/API.
- Button exposes `translucent` in its public type while the Storybook selector omits it.
- Package documentation says a component directory has exactly five files even though locked specs add `spec.lock`.
- Several specs claim iOS, iPadOS, and macOS fidelity despite accepted ADR-0014 selecting iOS only.

### Incomplete reactification maps

The following specs lack the required `### SwiftUI → React prop map`:

- Button
- SegmentedControl
- ShareLink
- Text
- Toggle

Each map must inventory every public prop, its default, controlled role, SwiftUI source, React translation, inherited axes, and intentional web-only additions.

## 13. Gate additions and corrections

| Gate | Stage | Enforces |
| --- | --- | --- |
| `exported_platform_token_identity` | pre-commit/pre-pack | Default public tokens are byte-identical to iOS; archived platforms are unread. |
| `fresh_coverage` | pre-push | Coverage is generated for the current tree immediately before floors are read. |
| `controlled_state_contract` | component test | Every triad passes the shared controlled/uncontrolled matrix. |
| `callback_truth` | component test | No callbacks on cancel/disabled/no-op; exactly one semantic value otherwise. |
| `collection_invariants` | component test/dev | Stable unique IDs, dynamic updates, empty/all-disabled behavior. |
| `slot_conformance` | unit/type | Handler order/cancellation, disabled suppression, ref merge, attributes, invalid children. |
| `strictmode_teardown` | unit/browser | No leaked timers, listeners, captures, observers, or callbacks after teardown. |
| `nested_overlay_isolation` | browser | Pre-existing and nested `inert`/`aria-hidden` state restores correctly. |
| `public_prop_consumption` | static/type | Inherited public props are consumed or forwarded, never silently dropped. |
| `public_api_report` | pre-commit | Checked API Extractor or declaration report catches accidental/missing exports. |
| `public_export_allowlist` | pre-commit | Development-only entries such as `story-kit` cannot become consumer API. |
| `public_readme_smoke` | pre-push | README TSX compiles against the packed package and includes required CSS. |
| `consumer_fixture_matrix` | pre-push | Packed package works in clean Vite and Next/RSC fixtures with npm and pnpm. |
| `consumer_bundle_budget` | pre-push | Actual minified/gzipped JS and CSS remain within per-entry budgets. |
| `css_selector_leakage` | pre-push | A component subpath does not ship selectors for unrelated components. |
| `token_economy` | pre-commit/report | Flags raw time values, dead/one-use local aliases, duplicate semantic values, and checker-only tokens. |
| `cross_language_timing` | pre-commit | JS and CSS shared timings derive from one source or are equality-checked. |
| `cross_browser_behavior` | pre-push | Interactive contracts pass in Chromium, WebKit, and Firefox. |
| `cross_browser_visual` | reviewed/pre-push | Representative per-engine baselines exist and use engine-specific expectations. |
| `visual_threshold_contract` | pre-commit | Screenshot assertions enforce both ratio and absolute-pixel thresholds. |
| `browser_feature_compat` | pre-push | CSS/JS features are checked against declared browser floors. |
| `spec_react_map` | pre-commit | Every public prop appears once in the SwiftUI→React map. |
| `spec_impl_story_drift` | pre-commit | Public unions/defaults/options match specs and Storybook controls. |
| `catalog_manifest` | pre-commit | Exports, docs pages, specs, story IDs, status, and Apple analogue stay in parity. |
| `docs_link_integrity` | pre-push | Every public export has a valid docs page and all internal links resolve. |

Recommended external package checks:

- `publint`
- `@arethetypeswrong/cli`
- API Extractor or an equivalent checked public declaration report
- Type-level tests with `tsd`, `expect-type`, or the existing test runner's compile fixtures
- A CSS compatibility scanner backed by MDN/browser data, plus real Playwright engine tests

## 14. Helpful skills to add

### `/audit-react-state`

**Input:** component name or `all`  
**Output:** state classification, triad matrix, callback findings, effect/timer cleanup, ref/native-prop findings, and required tests.

The skill should inspect source, tests, spec, and stories; compare the component with the canonical controllable-state contract; and never change behavior without a human-approved plan.

### `/audit-token-economy`

**Input:** package/component scope  
**Output:** token inventory grouped into public scale, shared semantic, local justified, duplicate, one-use, unused, raw value, and checker-only.

It should understand that a public typography or spacing scale may legitimately have zero internal uses. The deletion recommendation applies primarily to private component aliases, not public design vocabulary.

### `/consumer-smoke`

Pack the current packages, install them into clean Vite and Next/RSC fixtures, import aggregate and component subpaths, build, render, verify CSS, inspect declaration resolution, and report bundle sizes.

### `/cross-browser-component`

Run one component's behavior and reviewed visual matrix in Chromium, WebKit, and Firefox. It should separate semantic failures from expected engine-specific glass rendering.

### `/catalog-auditor`

Compare the typed component registry with root exports, specs, spec locks, stories, screenshots, browser tests, docs pages, and roadmap status.

### `/audit-gate-truth`

For a named rule, trace:

```text
ADR/docs claim → checker selection → executed command → produced artifact → parsed artifact → failure condition
```

This would have found the stale coverage path and Chromium-only visual matrix even though both current gates pass.

### `/docs-sync`

Generate or update a consumer page from locked spec facts, public TSDoc, and named stories. It must link to the sources rather than duplicate mutable tables where generation is not possible.

### `/apple-component-planner`

Use the existing doc-fetcher output to decide whether an Apple concept becomes:

- a new React component;
- a variant of an existing component;
- a compound composition;
- a documented alias/search term;
- intentionally out of scope.

## 15. Implementation roadmap

### Phase 0 — Record the audit and protect the baseline

**Goal:** Turn the report into an ordered backlog without mixing unrelated fixes.

Tasks:

1. Create one tracking epic for contract truth and one for component breadth.
2. Give every P0/P1 item an LQ identifier and explicit acceptance criteria from this document.
3. Capture current packed JS/CSS sizes, public declarations, test counts, and screenshot counts as non-normative measurements.
4. Keep one component or one shared foundation per implementation session; do not mix documentation cleanup with interaction changes unless the documentation is the contract being changed.

Exit:

- Every P0/P1 item has an owner/order.
- No feature component begins before its shared dependencies are scheduled.

### Phase 1 — Make contracts and gates truthful

**Order**

1. Correct the default token platform to iOS.
2. Replace stale coverage reading with fresh coverage generation.
3. Scope the padding checker and delete vestigial tokens.
4. Extend raw-unit enforcement to CSS time values and shared JS/CSS timing.
5. Correct screenshot threshold enforcement.
6. Fix npm README, package exports, platform claims, and obsolete prop hierarchy docs.
7. Remove public `story-kit` or move it to a private tooling package.

Exit:

- Green gates correspond to current artifacts.
- No production CSS token exists only to satisfy a checker.
- The public quick start compiles and renders from the packed tarball.
- Public documentation consistently says “iOS Liquid Glass design language rendered in supported web browsers.”

### Phase 2 — Harden shared React foundations

**Order**

1. Implement `useControllableState` and its full behavioral suite.
2. Repair Slot composition, cancellation, ref merging, and production child validation.
3. Implement shared presence/exit-state handling.
4. Replace Overlay isolation with reference-counted state restoration.
5. Make Popup collision-aware and consolidate Picker's menu path.
6. Add collection identity/navigation helpers.
7. Add StrictMode teardown and SSR family harnesses.

Exit:

- Shared primitives pass contract suites independently.
- No existing component maintains a local copy of the same state machine without a documented exception.
- Nested overlays, interrupted animations, and dynamic collections have regression tests.

### Phase 3 — Reactify and harden every existing component

Run one component at a time through:

1. Current public API inventory.
2. SwiftUI vocabulary map through `/reactify-component`.
3. Human-approved breaking-change table.
4. Spec and lock update.
5. Failing contract/type tests.
6. Implementation migration.
7. Story and docs recipes.
8. Unit, SSR, cross-browser behavior, and visual verification.

Recommended order:

1. Button, Link, TextField, Toggle.
2. Alert, ActionSheet, ContextMenu, Sheet.
3. Picker, SegmentedControl, DisclosureGroup.
4. Slider, Stepper, DatePicker.
5. ShareLink, Gauge, ProgressIndicator, Icon.
6. Form, GroupBox, EmptyState, Text, Label, LabeledContent, Divider.

This order resolves high-consumer-impact controls and shared-overlay consumers first.

Exit:

- Every public prop is truthful, documented, consumed, and represented in its React map.
- Every stateful component passes the same controlled/callback/dynamic-prop matrix.
- Every ref points to a documented element and works in a real consumer fixture.

### Phase 4 — Package and browser hardening

Tasks:

1. Introduce aggregate plus per-component public entries.
2. Split CSS into deterministic component/shared layers.
3. Add packed Vite and Next/RSC fixtures.
4. Run `publint`, `arethetypeswrong`, and checked API reports.
5. Establish real root and per-component bundle budgets.
6. Run behavior tests in Chromium, WebKit, and Firefox.
7. Add reviewed representative visual baselines per engine.
8. Verify declared browser floors periodically on exact or cloud-hosted browser versions.

Exit:

- A Button-only consumer does not ship the catalog's unrelated code or CSS.
- Public types resolve under NodeNext/bundler resolution.
- Safari, Chrome, and Firefox behavior is demonstrably supported.

### Phase 5 — Add missing foundational components

Build in this dependency order:

1. Panel
2. Checkbox
3. RadioGroup
4. PageControl
5. Popover and generic Menu/Dialog foundations
6. ColorPicker

For each component:

- capture an authentic simulator reference;
- create the Apple→React understanding brief;
- lock the spec and API map;
- write failing state/type/behavior tests first;
- implement from the corrected shared primitives;
- grade visuals against the simulator;
- add cross-browser behavior and representative baselines;
- add consumer documentation and catalog metadata.

Exit:

- The P0 coverage gaps are implemented without duplicating existing concepts.
- Each new control improves the shared primitives rather than creating a parallel architecture.

### Phase 6 — Public documentation and beta readiness

Tasks:

1. Build the component catalog from the typed manifest.
2. Publish installation, theming/material, browser, SSR/RSC, form, and composition guides.
3. Add controlled/uncontrolled and common-task stories for interactive components.
4. Link simulator/reference fidelity notes without exposing raw private reference bundles.
5. Run every example against packed artifacts.
6. Produce a final release-readiness audit with zero unresolved P0/P1 findings.

Exit:

- A public consumer can discover, install, type, render, compose, and troubleshoot every component without reading repository source.

## 16. Required test scenarios

### Every controlled component

- uncontrolled default seed;
- uncontrolled user update;
- controlled user request without internal mutation;
- parent-driven controlled update;
- later default-prop change ignored;
- same-value request policy;
- disabled/no-op/cancel emits nothing;
- controlled→uncontrolled and uncontrolled→controlled development warning;
- StrictMode double-mount behavior;
- SSR hydration where applicable.

### Every collection component

- duplicate labels with unique identity;
- duplicate identity rejection;
- empty collection;
- one item;
- all items disabled;
- selected item removed;
- active item removed while open;
- item reordered while open;
- selected item becomes disabled;
- missing controlled value;
- rapid keyboard and pointer changes.

### Every overlay/popup

- controlled and uncontrolled open;
- Escape and outside dismissal;
- nondismissible mode;
- focus entry and restoration;
- nested overlays;
- pre-existing inert/hidden body nodes;
- close/reopen during exit animation;
- reduced motion;
- viewport edges and resize/scroll;
- RTL placement;
- unmount during gesture/animation/listener activity;
- trigger as native element and `asChild`.

### Every polymorphic/native control

- exact ref type and runtime target;
- native form participation;
- consumer handler cancellation;
- disabled/loading suppression;
- native attributes preserved;
- correct keyboard semantics;
- valid and invalid child structures in development and production builds.

### Browser matrix

- Chromium: full behavior and primary visual fidelity.
- WebKit: full behavior, backdrop/filter fallback, focus, pointer, form, and representative visuals.
- Firefox: full behavior, fallback material, focus, pointer, form, and representative visuals.
- Declared-floor spot checks: Safari 17.5, Chrome 123, Firefox 121 or an explicitly revised support policy.

## 17. First public beta acceptance criteria

The package is ready for a public beta only when:

1. No P0 or P1 finding in this audit remains unresolved or explicitly superseded by an ADR.
2. The default shipped token set is iOS.
3. README examples pass against the packed artifact.
4. Coverage is freshly generated and meets documented floors.
5. All public props are consumed and all public refs are truthful.
6. Controlled components pass the shared state and callback contract.
7. Collection components have stable identity and dynamic-update behavior.
8. Slot, Overlay, Popup, and presence primitives pass their conformance suites.
9. The packed package passes Vite and Next/RSC consumer fixtures.
10. Public API/type reports are checked and intentional.
11. Component-level JS/CSS budgets are measured from real consumer builds.
12. Behavior passes in Chromium, WebKit, and Firefox.
13. Every public component has a docs page, valid spec map, named consumer recipes, and catalog entry.
14. `ColorPicker`, `PageControl`, `Checkbox`, `RadioGroup`, and `Panel` are either implemented or explicitly marked as beta roadmap gaps in the public catalog.

## 18. Final recommendation

Do not begin by adding ColorPicker and PageControl directly to the current architecture. They would inherit the same duplicated state, Popup, collection, token, documentation, and packaging problems.

Spend the next implementation cycle on contract truth and shared React foundations. That work has compounding value: it makes every current component safer, reduces the cost of every future component, and turns the existing test/gate volume into trustworthy evidence. Once those foundations are green, PageControl is an excellent first new stateful control, and ColorPicker becomes the capstone that validates popover, form, color-model, browser, and documentation quality together.
