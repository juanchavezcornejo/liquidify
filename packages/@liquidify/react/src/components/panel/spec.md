# Panel

A static, non-interactive titled container that groups related content behind a
single **Liquid Glass surface** — the web analogue of the demo-app's private
`GlassPanel` helper (`Text(label)` on `.glassEffect(glass, in: RoundedRectangle(
cornerRadius: 24))`). Panel is the **glass sibling of `GroupBox`**: where
`GroupBox` paints an *opaque grouped-background* card (no `lq-glass` ever
mounts), Panel mounts a *real* Liquid Glass surface with a consumer-selectable
`material` (`frosted · regular · clear`).

> **PARKED (2026-07-18)** — explicitly deferred as a **beta roadmap gap** per
> audit §15.14 ("implemented or explicitly marked as beta roadmap gaps") and the
> Phase 6 completion decision. Not part of the first public beta surface; the
> Panel-vs-GroupBox question stays open for a post-beta decision. No
> implementation, exports, docs page, or catalog entry ship for Panel.
>
> **DRAFT — resting on an unresolved human checkpoint.** This spec is authored
> for future **(c) DISTINCT** in the Panel-vs-GroupBox decision (see Out of
> scope §Panel-vs-GroupBox and carried-forward open question #1). `panel`'s only
> *authenticated* reference frame is the demo-app **"Group Box"** screen
> (`refs/sim/panel/{light,dark}/labeled--default.png`), which the shipped,
> spec-locked `group-box` component already renders 1:1 — so a 1:1 `Panel`
> would duplicate `GroupBox` exactly. A genuinely distinct `Panel` exists only
> as the **glass**-surfaced container described here, whose identity is inferred
> from the private `GlassPanel.swift` helper (a glass rounded-rect, unlike
> `GroupBox`'s opaque fill) and is **not yet backed by a captured glass-panel
> frame**. If the human instead chooses **(a) DROP** or **(b) ALIAS**, this spec
> is discarded and no `panel` component ships. Do not lock or implement until
> the checkpoint resolves.

## Purpose

Wrap a related cluster of content behind one **titled glass card**, so a screen
reads as distinct sections that let the backdrop lens through the surface —
Apple's Liquid Glass container, as opposed to `GroupBox`'s opaque
grouped-background card. Apple ships no dedicated public SwiftUI `Panel` type and
no HIG page for it; design intent is distilled (per ADR-0005) from two sources:

- the demo-app private helper `~/Projects/demo-app/Sources/GlassPanel.swift`
  (read-only, ADR-0027) — `struct GlassPanel { let label: String; let glass:
  Glass }` rendering `Text(label)` over `.glassEffect(glass, in:
  RoundedRectangle(cornerRadius: 24))`, i.e. a **titled glass rounded-rect** with
  a caller-supplied glass level; and
- the SwiftUI `GroupBox` API family
  (`developer.apple.com/documentation/swiftui/groupbox`), whose title/content
  initialiser shapes Panel mirrors for its `label` + `children` surface — Panel
  being GroupBox composed with `.glassEffect(...)`.

`Panel` is **purely presentational, non-interactive, and non-sizable**: it has
no value, no controlled state, and no gesture (see Interaction). Any
statefulness inside it — a nested `Toggle`'s `isOn`, a `ProgressView`'s `value`
— belongs entirely to its children; Panel itself is a pure function of `label` +
`material` + `children`, re-evaluated on every render.

The **material distinction** is the load-bearing reason Panel exists separately
from `GroupBox`: `GlassPanel.swift`'s `.glassEffect(glass, …)` is an actual
Liquid Glass surface (refraction, lensing, translucency; the backdrop bleeds
through), and its `glass: Glass` parameter is caller-selectable. Panel therefore
mounts a real `lq-glass` surface and is the **one presentational container that
exposes `material` publicly** (`frosted · regular · clear`, §06). Contrast the
already-shipped `group-box`, whose authenticated "Group Box" render shows **no
glass whatsoever** — an opaque secondary-grouped-background fill the backdrop
never passes through.

## Anatomy

DOM root is a single non-interactive `<div role="group" aria-labelledby={labelId
| undefined}>` (`.lq-panel`) that **is itself the glass surface** — unlike
`GroupBox` (whose root calls `useGlass()` only to satisfy the obligatory-glass
contract and never applies `lq-glass`), Panel's root **applies `lq-glass`** via
the glass engine seam (`useGlass({ material, perf })`, ADR-0012 D3), spreading
the engine's `data-glass-*` props and the `lq-glass` class onto the root. The
`material`/`perf` the consumer supplies flow straight into that call
(`prop ?? enclosing <Material default> ?? "regular"`). There is **no moving
element** — Panel is static, like `GroupBox`/`LabeledContent`/`Gauge`; nothing
repositions, resizes, or transitions on its own. The glass surface is the root
container itself (a titled card), *not* a separate inner moving element — Panel
is a surface container, not a control with a glass thumb.

The **public `ref`** is `Ref<HTMLDivElement>` (charter §4) and targets this
`role="group"` glass root — the single documented semantic root and the only
forwarded node. `className`, `material`, `perf`, `ref`, and `id` all forward to
this root; no inherited prop is silently discarded (audit §8). There are **no**
secondary refs.

Inside the root, in fixed vertical order:

1. **Label** (`.lq-panel-label`, `id={labelId}`, present only when `label` is a
   **renderable node** — a non-empty `string`/`number` or a `ReactNode` other
   than `null`/`undefined`/`true`/`false`/`""`) — sits top-left, above the
   content, sharing the content's leading inset. A `string` routes through the
   `TextLabel` guard into an internal `Text` (`variant="headline"`,
   `weight="semibold"`, `color="secondary"` by default, overridable per-instance
   via `labelProps`, ADR-0028) — mirroring `GlassPanel.swift`'s `Text(label)`
   title. A `ReactNode` label (an icon+text composite) passes through unwrapped
   so the caller owns its own layout (`labelProps` has no effect on this shape).
   `label={false}`, `label={null}`, `label={true}`, and `label=""` all render
   **no** label region and set **no** `aria-labelledby` — treated identically to
   an omitted `label` (label-less; the `value !== undefined`-style presence bug
   that once rendered an empty label region for these values is explicitly
   avoided — audit §8).
2. **Content** (`.lq-panel-content`, children role: `content`) — the caller's
   `children`, rendered verbatim with no restyling and no restructuring. Inset
   from the card edges on all sides with comfortable padding
   (`--lq-panel-pad`), sharing the label's leading inset. Content-agnostic —
   hosts `LabeledContent` rows, a `Toggle`, a `ProgressView`, or a nested
   `Panel`/`GroupBox`.

Panel is an **inline surface, not an overlay** — it is not popover/dialog/menu/
tooltip and mounts no portal; the audit's "overlays compose over the shared
Popup/Overlay primitives" rule does not apply (there is nothing to portal). It
renders in place in normal document flow.

Storybook page (`Presentational/Panel`) — the locked **StorySections** (each
title drawn from `STORY_SECTION_VOCAB`, confirmed against the live vocab at
implementation time), each rendered light + dark over the diagonal backdrop so
the glass lensing is visible:

| StorySection | Shows |
|---|---|
| Content | A `Panel label="Account"` (default `material`) wrapping two `LabeledContent` rows — the canonical string-title glass card. |
| Icons | A `<Label>` (`doc.text` glyph + `"Terms"`) composed as `label`, wrapping a `LabeledContent` agree-to-terms row — the node-label shape. |
| Styles | The same panel across the three `material` values (`frosted · regular · clear`), so the glass-material axis is visible side by side. |

## Variants

Panel's public axes are the **`material` of the glass surface** and the **shape
of `label`** (resolved structurally from what is passed, not from an enum). It
exposes no `variant` prop.

`material?: "frosted" | "regular" | "clear"` (inherited from
`PresentationalProps`, §06) — the glass posture of the surface, forwarded to the
engine (chain `prop ?? enclosing <Material default> ?? "regular"`). This is the
React translation of `GlassPanel.swift`'s `glass: Glass` parameter — the one
presentational container that surfaces `material` as a public knob.

| Material | Surface |
|---|---|
| `frosted` | The heaviest blur — the accessible tier; content behind reads as strongly diffused. |
| `regular` (default via engine chain) | The mid tier; the standard Liquid Glass posture. |
| `clear` | The lightest tier — least blur, the backdrop lenses through most sharply. |

Label-shape axis (orthogonal to `material`):

| Shape | SwiftUI analogue | Description |
|---|---|---|
| `label-string` | `GroupBox("Account") { … }` + `.glassEffect` / `GlassPanel(label:)` | `label` is a `string`; rendered through `TextLabel` into an internal `Text` (`variant="headline"`, `weight="semibold"`, `color="secondary"`) carrying the id the root's `aria-labelledby` targets. |
| `label-node` | `GroupBox { … } label: { Label("Terms", …) }` + `.glassEffect` | `label` is an arbitrary `ReactNode` (icon+text composite); passes through unwrapped, caller owns typography and the id it must supply for `aria-labelledby`. |
| `label-less` | `.glassEffect(...)` on bare content | `label` omitted, `false`, `null`, `true`, or `""` (any non-renderable value); no label region emitted, `children` is the only rendered slot; root carries no `aria-labelledby`. |

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `GlassPanel(label:)` / `GroupBox(_:content:)` — `String`/`LocalizedStringKey` title | `label?: string` | Routed through the `TextLabel` guard into an internal `Text` (ADR-0028). Mirrors `GlassPanel.swift`'s `Text(label)`. |
| `GroupBox(content:label:)` — custom `label` view | `label?: ReactNode` | Same `label` prop, union `string \| ReactNode`; a node label renders verbatim — the caller composes its own icon+text pairing. |
| `.glassEffect(_ glass: Glass, in:)` — `glass` level | `material?: "frosted" \| "regular" \| "clear"` | `GlassPanel.swift`'s `glass: Glass` parameter → the public `material` knob (inherited from `PresentationalProps`, §06); forwarded to `useGlass`. |
| `.glassEffect(in: RoundedRectangle(cornerRadius: 24))` — clip shape | (fixed) `--lq-radius-22` | The surface corner radius; `--lq-radius-22` is the nearest existing scale token to the source's 24pt (no `--lq-radius-24` exists — same posture DisclosureGroup takes for its 20pt). Not a prop. |
| `.glassEffect(...)` perf tier | `perf?: GlassPerf` | Inherited from `PresentationalProps`; forwarded as `data-glass-perf`, derives from the enclosing `<Backdrop type>` when omitted. |
| `{ … }` content closure | `children: ReactNode` (required, children role: `content`) | Content slot, content-agnostic; rendered verbatim, no restyle/restructure. |
| `.font(_:)` / `.foregroundStyle(_:)` on a `string` title | `labelProps?: LabelProps` | Per-instance typography override seam (ADR-0028), spread **last** onto the string-`label` path's internal `Text`. No effect on a `ReactNode` or omitted label. |
| `GroupBoxStyle` / `.groupBoxStyle(_:)` | — (Out of scope v1) | Only the default surface is authored; no custom-style plumbing. |
| `controlSize` | — | Non-sizable; no `size` prop (see Sizes). |
| `.tint(_:)` | — | Panel has no accent surface; no `tint` prop (glass posture only). |
| *(no analogue — web-only)* | `ref?: Ref<HTMLDivElement>` | `PanelProps extends PresentationalProps<HTMLDivElement>` (charter §4) — forwarded to the concrete `role="group"` glass root `<div>`. |

`PanelProps extends PresentationalProps<HTMLDivElement>` (ADR-0023; charter §4):
the presentational base (the only one permitted to carry `material`/`perf`),
narrowed to the concrete root element — so **no** `tint`/`size`/`value`. There is
**no controlled triad** here (ADR-0015/0017): Panel holds no value/state of its
own, so `label`, `material`, and `children` are one-directional display content,
not a controlled/uncontrolled pair — there is nothing for a consumer to "change
back", and the `controlled_props` checker does not fire.

## States

Panel has **no interactive or runtime state machine** of its own — it is a pure
function of its props, re-evaluated on every render, mirroring
`GroupBox`/`LabeledContent`/`Gauge`'s posture. Its "states" are the mutually
exclusive content/material shapes it can present:

| State | Condition | Behaviour |
|---|---|---|
| `label-string` | `label` is a non-empty `string`/`number` | Card renders a semibold headline title top-left; root carries `aria-labelledby` → the title's id. |
| `label-node` | `label` is a renderable `ReactNode` | Card renders the caller's icon+text composite top-left, unwrapped; root's `aria-labelledby` resolves to the id the caller's node exposes. |
| `label-less` | `label` omitted, or a non-renderable value (`false`/`null`/`true`/`""`) | No label region; root carries no `aria-labelledby`, no `aria-label` — an intentionally unnamed group. |
| `material=frosted` | `material="frosted"` | Root's `lq-glass` surface resolves the frosted (heaviest-blur) engine tier. |
| `material=regular` | `material="regular"` or omitted (engine default) | Root resolves the regular glass tier. |
| `material=clear` | `material="clear"` | Root resolves the clear (lightest-blur) engine tier. |

The label-shape axis and the material axis are **orthogonal** — any combination
is valid (e.g. `label-string` + `material=clear`).

Full transition matrix: because Panel holds no internal state, **every**
transition is prop-driven only — any state above may move to any other on the
next render, and the two axes move independently. A caller may:
`label-string → label-node → label-less` (clearing/replacing the title) in any
direction; and independently `material=frosted ↔ regular ↔ clear` in any
direction. There is no state to persist across a re-render; each render is fully
determined by its props alone — identical to
`GroupBox`/`LabeledContent`/`Gauge`'s transition model. No transition is
animated (see Interaction §Motion): a `material` change swaps the glass tier on
the next paint with no tween.

## Sizes

**Not sizable.** `PanelProps extends PresentationalProps<HTMLDivElement>`
(ADR-0023; charter §4) — no `size` axis; geometry is fixed. The presentational
base carries `material`/`perf` but **no `size`**, so the
`size_sized_controls_only` checker is satisfied by construction and no
`PanelSize` type is authored. The `<HTMLDivElement>` argument narrows the
inherited `ref` to the concrete `role="group"` glass root `<div>`. The demo
exercises no `.controlSize`/`GroupBoxStyle`/size sweep for the glass panel, so
no size axis is inferred. Panel has no interactive hit target of its own to
clamp — it is not focusable (see Accessibility), so `--lq-hit-target-touch` does
not apply to it directly; any focusable control a caller nests in `children`
clamps its own hit target.

## Interaction

- **Controlled: no** value axis (ADR-0015/0017 marker). Panel has no
  `value`/`checked` state, no `defaultValue`, and no `onChange` — `label`,
  `material`, and `children` are **display content**, not controlled state,
  flowing one direction (props → render). The controlled-mode convention
  (`value !== undefined`, audit §16) is inapplicable: there is no `value`. The
  `controlled_props` checker does not fire.
- **Collection items:** Panel owns no collection; it renders a single label +
  a single content slot. The audit's "consumer-supplied stable `id` on every
  collection item" rule (§16) has no surface here — the one `id` Panel manages
  is the internal `labelId` linking `aria-labelledby` to the rendered label, and
  a consumer `id` on the root forwards through untouched.
- **Pointer / keyboard / drag:** none intrinsic. Panel is not actionable — no
  gesture, no `tabindex`, no keys do anything. Any interactive descendant a
  caller nests (e.g. a `Toggle`) owns its own gesture and focus entirely.
- **Focus order:** excluded from the tab sequence itself; any focusable
  descendant inside `children` is reached in natural DOM order (Panel neither
  adds nor traps focus).
- **Motion:** none. The surface is static once laid out — no entrance, loop, or
  state-transition animation on the card, label, or glass fill. A `material`
  swap is an instantaneous next-paint change, not a tween.
  `prefers-reduced-motion` has nothing to suppress on Panel itself; the engine's
  idle mode handles any glass shimmer, no component work.

## Accessibility

- **Role:** `role="group"` — a labelled grouping region (WAI-ARIA `group`
  pattern). No dedicated WAI-ARIA APG pattern governs a titled container; `group`
  is the closest correct primitive (a titled group is a labelled generic
  container, not an interactive widget), plus whatever pattern governs a nested
  interactive `children` control (ADR-0019).
- **Labelled variant** (`label-string` / `label-node`): `aria-labelledby` points
  at the rendered label element's `id`, so AT announces the group by its title.
  For the icon-label case the accessible name comes from the label's **text**
  alone; a purely decorative leading glyph carries `aria-hidden="true"` and is
  not separately announced.
- **`label-less` variant:** no `aria-labelledby`, no `aria-label` — an
  intentionally **unnamed** group. Panel never synthesizes a name from
  `children`; this applies identically whether `label` is omitted or supplied as
  a non-renderable value (`false`/`null`/`true`/`""`) — no consumer-supplied
  value ever produces a rendered-but-empty label region or a dangling
  `aria-labelledby` pointing at nothing (audit §8).
- **Focus:** Panel itself is not focusable and takes no tab stop (no `tabindex`);
  focus order is purely its content's, per ADR-0019. No keyboard interaction map
  exists — nothing to operate at the container level. No announcements are
  emitted by the container (it has no state changes to announce).
- **Nesting:** a nested `Panel`/`GroupBox` renders its own `role="group"` region
  with its own (possibly absent) `aria-labelledby`; AT reads the nesting via
  ordinary DOM structure, no extra ARIA relationship required.
- **Color-only (ADR-0019):** not applicable — Panel conveys no state via colour;
  the glass material tier is an aesthetic surface, never the sole carrier of
  meaning.
- **Contrast:** content legibility over a translucent glass surface follows
  Apple HIG materials guidance (frosted is the accessible/high-blur tier); per
  ADR-0005 the e2e axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast`
  to a warning, never a failure. The engine's `-ic` increased-contrast palette
  is automatic via the token cascade (`data-glass-contrast`); the component
  hand-names no `-ic` colour.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (ADR-0003/0025); resolution is via plain element/class
selectors and `data-*` attribute hooks, never inline `style` (only the glass
engine's own custom-prop carve-out via `useGlass`/`GlassPrimitive` is allowed
inline).

### Spacing / geometry

- `--lq-panel-pad` — the single padding token feeding **both** axes of the root
  container directly (composed from `--lq-space-*`, ADR-0026). Panel has no
  thumb/track — it is a static, non-interactive padded card sized to its content
  — so it is correctly excluded from `padding_symmetry`'s
  `MOVING_THUMB_REGISTRY` (audit §6.8/§16.5: a static presentational component
  needs no fake track/thumb tokens); no `--lq-panel-track-h`/`-thumb-h`/`-hpad`
  anchor tokens exist, and none should be added.
- `--lq-panel-label-gap` — the label-to-content vertical gap (composed from
  `--lq-space-*`).
- `--lq-radius-22` — the surface corner radius: the nearest existing scale token
  (`4 · 6 · 8 · 10 · 14 · 22 · pill`) to `GlassPanel.swift`'s
  `RoundedRectangle(cornerRadius: 24)` (no `--lq-radius-24` exists — the same
  posture DisclosureGroup takes for its 20pt source, resolving to `--lq-radius-22`).

### Glass

- Panel **applies `lq-glass`** on its root — it is a real Liquid Glass surface
  (the material distinction from `GroupBox`). The full `--lq-glass-*` engine
  surface (blur, specular highlight, edge refraction, fill) is reached via
  `useGlass({ material, perf })`, which writes the `--lq-glass-*` custom
  properties and the `lq-glass` class onto the root; CSS only consumes them. The
  `material` prop selects the tier (`frosted · regular · clear`), `perf` selects
  the filter budget — both consumer-tunable (the `PresentationalProps` base).
- Panel references **no** raw glass values directly — the engine owns all
  `--lq-glass-*`. Any token gap is closed by adding a semantic token to
  `@liquidify/tokens` and amending this section — never by inlining a raw value.

### Colour

- **Label text:** `--lq-color-label-secondary` — semibold headline-weight,
  dark-grey in light / light-grey in dark via `light-dark()` (`Text`
  `variant="headline"` `weight="semibold"` `color="secondary"`), mirroring
  `GlassPanel.swift`'s `Text(label)`.
- **Content / secondary text inside `children`:** owned by the nested content
  itself (e.g. `LabeledContent`'s own `--lq-color-label-secondary`), not by
  Panel.
- **Border / stroke:** none — elevation reads from the glass surface itself
  (specular edge from the engine), not a drawn separator.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and
  automatic via the token cascade — every colour token referenced here has an
  `-ic` sibling; Panel does nothing extra and hand-names no `-ic` colour.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both light and
dark schemes are required (cited above for the label colour, and the glass
surface resolves per-scheme through the engine). Panel carries no component-owned
interactive platform delta — it is not focusable and has no touch hit-target of
its own to clamp. The only platform axes exercised are the glass material
posture (resolved by the engine per §04/§06) and typography/colour scheme
(`light-dark()`).

HIG / API references:
- SwiftUI `GroupBox` (the title/content initialiser family Panel mirrors):
  https://developer.apple.com/documentation/swiftui/groupbox
- Apple HIG — Materials (the Liquid Glass surface tiers, `frosted · regular ·
  clear`): https://developer.apple.com/design/human-interface-guidelines/materials
- No dedicated Apple HIG page or public SwiftUI type exists for a "Panel"; the
  glass-surface identity is distilled (ADR-0005) from the private
  `GlassPanel.swift` helper plus the `GroupBox` initialiser family.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop (Panel has none). The matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the `Content` and `Styles` StorySections
(light + dark) on Chromium across the five viewport widths as full-viewport
screenshots over the diagonal backdrop. Device-emulated `ios`/`ipados` projects
and full material × label-shape parametrisation are a v0.1 follow-up (LQ-tbd),
consistent with the rest of the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the `Content`
   and `Styles` StorySections (light + dark) are captured on Chromium across the
   5 viewport widths as full-viewport screenshots, with `maxDiffPixelRatio`
   ≤ 0.005. Full StorySection/material coverage is the v0.1 follow-up (LQ-tbd),
   not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `padding_symmetry.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `css_namespaced.py`, `theme_aware_color.py`, `story_sections.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green
   (`PanelProps extends PresentationalProps<HTMLDivElement>`; exposes `material`/
   `perf` but no `tint`/`size`/`value`; `useGlass({ material, perf })` applies
   `lq-glass` on the root every render).
6. `role="group"` is present on every render; `aria-labelledby` points at the
   label's `id` when `label` is a renderable node (`label-string`/`label-node`),
   and is absent entirely when `label` is omitted or a non-renderable value
   (`false`/`null`/`true`/`""`); the root carries no `tabindex` — verified by a
   unit test covering all shapes.
7. `material="frosted" | "regular" | "clear"` each resolve the corresponding
   engine glass tier on the `lq-glass` root (asserted via the engine's
   `data-glass-*`/`--lq-glass-*` output); omitting `material` resolves the
   engine default (`regular` absent an enclosing `<Material>`) — verified by a
   unit test, distinguishing Panel from `GroupBox` (which never applies
   `lq-glass`).
8. A `string` `label` renders through `TextLabel` at `variant="headline"`
   `weight="semibold"` `color="secondary"` (overridable per-instance via
   `labelProps`, spread last); a `ReactNode` `label` passes through unwrapped,
   unaffected by `labelProps` — verified by a unit test.
9. `ref` forwards to the concrete `role="group"` glass root `<div>`, typed
   `Ref<HTMLDivElement>` (charter §4) — verified by a unit test binding
   `createRef<HTMLDivElement>()` and asserting `instanceof HTMLDivElement`.
   `className`, `id`, `material`, and `perf` all forward to the root; no
   inherited prop is silently discarded (audit §8).

## Out of scope

- **Panel-vs-GroupBox decision (BLOCKING, precedes implementation).** This spec
  assumes future **(c) DISTINCT** (Panel = glass-surfaced titled container vs
  GroupBox = opaque grouped-background card). The human must still choose between
  **(a) DROP** `panel` as a duplicate of LQ-742/`group-box` (the only
  *authenticated* frame is the shared "Group Box" screen), **(b) ALIAS** Panel →
  GroupBox (naming ergonomics only, zero new behaviour), or **(c) DISTINCT** (as
  specified). Under (a)/(b) this spec is discarded. Under (c) a **fresh capture
  of a glass-surfaced panel is required** before locking — no authenticated
  glass-panel frame exists today; the glass identity is inferred from the
  private `GlassPanel.swift` helper only.
- **Opaque grouped-background fill** — that is `GroupBox`'s posture, not Panel's.
  Panel is glass-surfaced by definition; it never paints the opaque
  secondary-grouped-background card. If the human wants an opaque titled card,
  that component already ships as `group-box`.
- **Two-tier nesting fill** — `GroupBox`'s opaque grouped-background elevation
  step (one shade lighter on nesting) does not apply to a glass surface. Nested
  `Panel`s each mount their own independent `lq-glass` surface (glass-on-glass);
  no fill-elevation ladder and no depth-step prop ships in v1.
- **`tint`** — not exposed; `GlassPanel.swift` takes no accent, only a glass
  level. `PanelProps extends PresentationalProps`, not `TintableControlProps`.
- **`size` axis** — non-sizable; no `controlSize`/`GroupBoxStyle` reference
  render exists (ADR-0018).
- **`GroupBoxStyle` / custom style plumbing** — only the default glass surface is
  authored; no custom-style protocol, no `style`/`variant` prop in v1.
- **Icon-only label (no text)** — every icon-bearing label pairs a glyph with
  visible text; a label of an icon alone with no accessible text is unsupported
  in v1, mirroring `GroupBox`/`LabeledContent`.
- **`asChild` / Slot composition** — omitted: Panel's anatomy (an optional label
  region + a content region on a glass root) is a fixed composition with no
  single mergeable root semantics beyond that pairing (ADR-0016 applies `asChild`
  "where meaningful").
- **Overlay/portal behaviour** — Panel is an inline flow surface, not
  popover/dialog/menu/tooltip; it does not compose over the shared Popup/Overlay
  primitives (audit §16) because it never portals or floats.
- **GPU shader passes** — CSS/SVG-only glass (ADR-0011); the surface is the
  engine's material, no shader.

---

**Spec status:** DRAFT — unlocked, pending the Panel-vs-GroupBox human
checkpoint (open question #1). Do not create `spec.lock` until sign-off.
