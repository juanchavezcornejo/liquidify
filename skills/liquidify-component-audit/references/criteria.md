# Criterion procedures

The JSON catalog defines fixed scoring units. Apply every entry, review applicability, and expand each applicable entry into the necessary scenarios before observing outcomes. Record actual environments and unresolved checks internally; release-policy verification is deferred. More scenarios increase evidence coverage, not points.

## api

- **api.callable — Callable contract:** Compare exported signatures, overloads/unions, polymorphism, native attributes, refs and event payloads using positive and negative TypeScript consumers.
- **api.state — State contract:** Verify controlled/uncontrolled ownership, defaults, restrictions and reset behavior against runtime and declarations.
- **api.exports — Package exports:** Resolve root and declared subpath imports from the packed package; verify types, CSS and matching sibling dependencies. Root-only subpaths are N/A.
- **api.compatibility — Compatibility:** Check documented supported API forms without weakening callback/readonly contracts or calling valid React APIs obsolete defects.

## behavior

- **behavior.activation — Activation and states:** Exercise keyboard/pointer/touch activation and applicable disabled/loading/error/selection states; assert transitions and callback counts.
- **behavior.forms — Native forms:** Test submit/reset/validation, associated form attributes and native event behavior where applicable.
- **behavior.input — Input methods:** Test IME composition, autofill and input formatting using real browser evidence where applicable; jsdom is not native IME proof.
- **behavior.lifecycle — Dynamic behavior:** Exercise nesting, asynchronous content, mount/unmount and cancellation. Confirm focus/selection/state remain coherent.

## accessibility

All confirmed accessibility defects require the normal/high-contrast/forced-colors light/dark evidence matrix and alternate-presentation review in [reporting](reporting.md). Missing relevant testing stays unresolved, never a confirmed failure.

- **accessibility.semantics — Names roles and states:** Inspect computed accessible names, roles, descriptions and state transitions; collect raw axe WCAG 2.2 AA results including violations/incomplete nodes.
- **accessibility.keyboard — Keyboard and focus:** Exercise complete keyboard flow, focus visibility/order, dismissal and restoration. Check essential operation without pointer input.
- **accessibility.contrast — Contrast:** Evaluate applicable text/non-text contrast on actual light/dark/glass backgrounds. Keep raw contrast findings; incomplete checks need manual measurement.
- **accessibility.reflow — Zoom and reflow:** Check 200% text resize, 400% zoom/reflow and clipping against applicable WCAG requirements, including narrow viewport and text expansion.
- **accessibility.preferences — User preferences:** Test forced colors, reduced motion and supported transparency alternatives; record OS/browser limits explicitly.
- **accessibility.assistive — Assistive technology:** Run exact manual screen-reader procedures on required real browser/OS/AT combinations. Axe, DOM and screenshots are insufficient.

## conventions

- **conventions.api — Documented API conventions:** Compare naming, callbacks, state, refs and composition against captured project API charter rules, including documented exceptions.
- **conventions.styling — Token-based styling:** Check documented token/theme styling requirements and explicit exceptions; cite the rule and implementation evidence.
- **conventions.architecture — Repository architecture:** Check applicable module boundaries, shared primitives, source ownership and generated artifact rules from repository instructions/ADRs.

No personal preferences enter these scores. Capture the exact applicable rule in `conventionMappings`; missing rules remain unresolved or reviewed N/A as justified.

## localization

- **localization.direction — RTL direction:** Test logical layout, directional controls, portals and nested direction; preserve correct mixed-direction text.
- **localization.labels — Translated labels:** Verify caller-provided labels and expanded strings are used; inspect fallback labels without assuming every English default is a defect.
- **localization.values — Localized values:** Test relevant number/date formatting, input parsing and accessible announcements in supported locales.

## react

- **react.purity — Render purity and hooks:** Check render-side effects, hook ordering, state derivation and supported React APIs. Do not demand memoization without evidence.
- **react.identity — Stable identity:** Exercise StrictMode and ordinary rerenders; verify IDs/keys and caller child state survive where identity should remain stable.
- **react.cleanup — Cleanup and context:** Verify subscriptions, timers, portals and listeners release on unmount; check context scope and controlled state ownership.

## ssr

- **ssr.server — Server import and render:** Import the actual package and render supported forms in a real Node server process; detect browser-global dependencies.
- **ssr.hydration — Hydration and boundaries:** Hydrate SSR markup and observe errors, stable IDs, client boundaries and portals with a real consumer.
- **ssr.consumers — Packed framework consumers:** Build/run target-specific Vite and Next consumers using the same matching packed artifacts and actual rendered CSS.

## visual

- **visual.themes — Light and dark themes:** Capture and inspect representative states in both themes, including actual computed tokens and glass backgrounds.
- **visual.layout — Responsive layout:** Inspect narrow/wide layouts, text overflow and sizing; do not infer rendered behavior from changed props alone.
- **visual.customization — Tokens and fallback:** Test supported token/customization paths and browser fallbacks; distinguish intended adaptation from unsupported pixel-parity demands.

## performance

- **performance.bundle — Consumer bundle size:** Measure minified consumer JS/CSS and gzip with pinned bundler/options, root/subpath and optional imports. Source gzip is only a proxy.
- **performance.runtime — Runtime work:** Collect reproducible traces or deterministic mount/work counts for a representative workload; justify optimization with observed work.
- **performance.budget — Approved budgets:** Compare measurements to applicable approved budgets/constraints, including constrained devices where required. No budget means not tested, not invented failure.

## swiftui

- **swiftui.mapping — Conceptual mapping:** Review primary Apple source sections and explain direct/related mappings and justified web adaptations. No exact API-name parity requirement.
- **swiftui.contract — Native concept versus web contract:** Verify claimed SwiftUI concepts against Liquidify runtime/declared API. Do not infer web behavior from native docs or generic Apple overviews.

## documentation

- **documentation.api — Generated API readability:** Reuse docs:check:api and inspect callable contracts, structural displayTypes, absent public branches, defaults and HTML/Markdown parity.
- **documentation.examples — Examples and guidance:** Run relevant examples/Storybook; verify prose against actual supported behavior and accessible use. Legacy docs may exist without new templates.
- **documentation.tests — Regression evidence:** Check focused semantic regression coverage, matching hashes and honest review status. Zero collected tests and stale receipts do not pass.

## Manual scenario template

For each required manual check record OS/browser/AT versions, viewport/theme/preferences, fixture/artifact hash, initial state/focus, numbered keys or gestures, expected visible and spoken results, and an evidence destination. Test available real devices; leave unavailable combinations untested. Record actual output, not only “works.”

## Apple lens

Read apple.md before evaluating the seven Apple criteria. Reuse matching evidence across lenses but deduplicate underlying defects. Source-mapping and runtime evidence must both be sufficient; a retrieved page alone passes nothing.
