# ADR-0027 · The authentic demo-app simulator render is the primary visual/behavioural reference

- **Status:** Accepted
- **Date:** 2026-06-18
- **Relates to:** [ADR-0005] (Apple HIG authoritative) · [ADR-0009] (CSS/SVG-only, no capture) · [ADR-0020] (stories zero-styling) · [ADR-0003]/[ADR-0025] (tokens-only / no absolute units)

## Context

`@liquidify/react` renders Apple's Liquid Glass with SwiftUI-grade fidelity. Until
now the per-component reference was second-hand and static: Figma JSON/PNG
(figma-extractor), recorded video frames (video-analyst), and HIG prose
(doc-fetcher) digested into `tmp/refs/**`. Visual grading compared a Playwright
render against a Figma PNG.

`~/Projects/demo-app` is a SwiftUI app (iOS-26 target) that uses the OS-native
`.glass` / `.glassEffect` — so the simulator shows the **real** Apple Liquid Glass
render: per-component pages with named sections/examples, an in-app theme toggle,
and a background picker (incl. diagonal). We can drive it (`idb` + `simctl`,
`scripts/sim/`) and read it back as screenshots, and read its Swift source for the
exact naming surface. This is a strictly better oracle than Figma or video.

## Decision

1. **The demo-app, rendered on the iOS-26 simulator, is the PRIMARY visual +
   behavioural reference** for a component build. The `simulator-reference` agent
   (`/capture-reference`) captures it light+dark on a diagonal background into
   `refs/sim/<name>/`, and reads the demo-app Swift source for the verbatim
   sections/examples and naming surface.

2. **This complements — does NOT supersede — ADR-0005.** Apple HIG remains the
   authority for design *intent*: default token values, geometry ratios, motion
   timings, platform precedence (§05). The demo-app is HIG made executable. When
   the live render and a HIG description disagree, it is an **open question for the
   human**, not an automatic win for either.

3. **The demo-app source is READ-ONLY.** We build / install / launch it; we never
   edit it. (`scripts/sim/` builds with `DEVELOPER_DIR` pointed at Xcode.)

4. **Cross-engine comparison is PERCEPTUAL PARITY, not pixel-diff.** Liquidify
   renders in a web engine; the demo-app in iOS CoreAnimation — they cannot be
   byte-identical. `visual-reviewer` grades agent-judged parity (geometry,
   token-colour, glass blur/refraction, motion timing) against `refs/sim/<name>/`.
   The committed Playwright baselines (`tests/__screenshots__/`) remain the
   **automated regression gate** — a separate job from the fidelity oracle.

5. **Tokens-only / no absolute units reaffirmed** (ADR-0003/0025): components use
   existing `var(--lq-*)` tokens; mint new ones only as a last resort.

6. **Reference-gathering changes:** Figma extraction is **dormant** (values already
   captured). Recorded-video reference (`video-analyst`, `/view-video`) is
   **retired**. `doc-fetcher` is **retained** for prop / colour / a11y names.

## Enforcement

- `refs/sim/**` is **agent-private**: `.gitignore` excludes it, and `no_raw_refs.py`
  forbids staging it (`refs/sim/`, `*.sim.png`).
- Access handshake: `node scripts/sim/smoke.mjs` must report `ACCESS VERIFIED`
  before a capture run.
- ADR-0009 is unaffected: the sim capture is **external** iOS observation, not web
  canvas/WebGL capture inside the engine.

## Consequences

- The reference is the real thing, captured on demand, in both themes, on the
  diagonal background — higher fidelity than static Figma/video.
- There is no automated cross-engine pixel gate; parity is judged. The regression
  gate stays the web-vs-web Playwright baselines.
- New machine dependency: Xcode + `idb` + a booted simulator (see
  `scripts/sim/README.md`).

## Rejected alternatives

- **Pixel-diff sim-vs-web gate.** Impossible across rendering engines; would emit
  pure noise.
- **Replace HIG entirely with the demo-app.** Rejected — HIG is the design-intent /
  token authority (ADR-0005 stays). The demo-app is the render oracle, not the
  rationale.
- **Commit sim frames as goldens.** Rejected as the default — heavy binaries,
  regenerable, agent-private. A curated "fidelity board" may be committed later.

## Amendment (2026-07-06) · additive demo screens for not-yet-referenced components

Decision §3 said the demo-app source is **READ-ONLY** — "we never edit it." That
rule exists to keep the render oracle **stable**: an existing reference screen must
not drift under us while a component is being graded against it.

It over-reached in one direction. When a Liquidify component has **no demo-app
screen at all** (e.g. the LQ-734…746 SwiftUI-gap batch: Label, SecureField,
TextEditor, Gauge, DatePicker, Link, LabeledContent, DisclosureGroup, GroupBox,
Form, Divider, NavigationBar, SearchField), there is nothing to capture — the
pipeline cannot start. Forbidding the *addition* of a new screen blocks the build
rather than protecting an oracle.

**Amended rule:**

1. **Adding a NEW `*Demo.swift` screen** (plus its `DemoCatalog` enum entry) for a
   component that has no existing screen is **permitted**. New screens must use the
   native `.glass` / `.glassEffect` surface and the shared scaffold
   (`DemoScaffold` / `DemoSection` / `SizeSweep` / `TintSweep` / `Stateful`) so the
   render stays authentic and consistent with the rest of the catalog.
2. **Editing an EXISTING screen remains prohibited** while it is (or may be) an
   active reference — the stability guarantee of §3 is unchanged for anything
   already captured. Corrections to an existing screen are an **open question for
   the human**, not an agent edit.
3. New screens are added with `xcodegen generate` picking them up from the `Sources`
   glob; no hand-editing of `project.pbxproj`.

Rationale: §3's intent was "don't mutate the oracle," not "never grow the catalog."
This amendment narrows the prohibition to mutation, leaving growth open.
