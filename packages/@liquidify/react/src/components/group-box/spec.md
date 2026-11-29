# GroupBox

A static, non-interactive titled container that groups related content behind
a single opaque card — the web analogue of SwiftUI `GroupBox`. Unlike every
tinted or glass-surfaced control in the catalog, and unlike `LabeledContent`'s
opt-in `translucent` variant, GroupBox paints an **opaque grouped-background
fill by default** — it is material-less in the same sense as `Gauge` and
`EmptyState` (no `lq-glass` surface ever mounts) but, unique among the plain
presentational family, it is never transparent either: the fill hides the
backdrop completely.

## Purpose

Wrap a related cluster of content — account details, a terms toggle, a
storage meter — behind one titled, visually-distinct card, so a screen reads
as sections rather than an undifferentiated list. Apple's
[Boxes HIG](https://developer.apple.com/design/human-interface-guidelines/boxes)
provides grouping, concise-title, spacing and platform guidance; the
[SwiftUI GroupBox API](https://developer.apple.com/documentation/swiftui/groupbox)
supplies the optional-label and arbitrary-content concept. The web component
uses a fixed inside-title, opaque presentation modeled on iOS-like grouping.
Native macOS places a box title above its surface; that platform-specific
placement is an intentional web adaptation, not a claim of pixel parity.
Prefer spacing and alignment over excessive nested boxes, and use a succinct
title when it helps people understand the grouped content.

`GroupBox` is **purely presentational, non-interactive, and non-sizable**: it
has no value, no controlled state (see Interaction), and no gesture. Any
statefulness inside it — a nested `Toggle`'s `isOn`, a `ProgressView`'s
`value` — belongs entirely to its children; GroupBox itself is a pure function
of `label` + `children`, re-evaluated on every render.

The headline fidelity finding, cited at
`refs/sim/group-box/{light,dark}/all-sections--default.png`: despite the demo
subtitle's "glass card" wording, the authentic default `GroupBox` render shows
**no Liquid Glass whatsoever** — no refraction, no lensing, no translucency.
Every card (`"Account"`, `"Terms"`, `"Storage"`) paints an **opaque
secondary-grouped-background fill**; the diagonal test backdrop never bleeds
through it, only through the demo harness's own transparent `DemoSection`
wrapper around each card. This is a third material posture, distinct from
both halves of the catalog seen so far: `Gauge`/`EmptyState` are material-less
**and transparent** (the backdrop shows straight through); `LabeledContent`'s
`translucent` variant is glass **and translucent**; `GroupBox` is
material-less **and opaque** — the fill hides the backdrop but is not a glass
surface.

## Anatomy

DOM root is a single non-interactive `<div role="group" aria-labelledby=
{labelId | undefined}>` (`.lq-group-box`), rendered by the **shared `Card`
primitive** (`shared/card.tsx`, LQ-721) — the same opaque grouped-background
surface (fill + `--lq-radius-14` + symmetric inset) that `Section`/`Form.Body`
use. GroupBox reuses `Card`'s `role="group"` verbatim (so no second grouping
node mounts) and rides its `.lq-group-box` scoping class alongside `Card`'s
`.lq-card` base, which supplies the visible surface. GroupBox passes
`separators={false}`, opting out of `Card`'s auto-inserted hairline row
`<Divider>`s: unlike a `Section` card, GroupBox hosts arbitrary content with
**no row rules** (SwiftUI `GroupBox` draws none). There is **no moving
element** — GroupBox is static, like `LabeledContent`/`EmptyState`/`Gauge`;
nothing repositions, resizes, or transitions on its own.

The root calls the glass engine seam (`useGlass`) to satisfy the obligatory
glass contract (ADR-0012 D3) but **never applies `lq-glass`** — identical to
`Gauge`/`EmptyState`'s posture as plain presentational primitives. Unlike
those two, though, the root is not left transparent: it always paints the
opaque grouped-background fill described in Tokens. There is no
`GlassPrimitive`, no glass surface, no refraction anywhere in the component —
**the "glass surface" for GroupBox is a purely notional slot that is always
empty**; the card's visible surface is a flat token-driven fill, not glass.

Inside the root, in fixed vertical order:

1. **Label** (`.lq-group-box-label`, `id={labelId}`, present only when
   `label` is a **renderable node** — a non-empty `string`/`number` or a
   `ReactNode` other than `null`/`undefined`/`true`/`false`/`""`) — sits
   top-left, above the content, sharing the content's leading inset. A
   `string` routes through the `TextLabel` guard into an internal `Text`
   (`variant="headline"`, `weight="semibold"`, `color="secondary"` by
   default, overridable per-instance via `labelProps`, ADR-0028) — the
   headline-weight title matching the sim's own render (`"Account"`,
   `"Storage"`); the `secondary` colour resolves through `light-dark()`, so
   the title reads dark-grey on light and light-grey on dark. A `ReactNode`
   label (e.g. a leading SF-Symbol-style glyph + text composite, the
   `"Terms"` row) passes through unwrapped so the caller keeps ownership of
   its own icon+text layout (`labelProps` has no effect on this shape); the
   icon sits leading, baseline-aligned with the bold text, small gap
   (`light/all-sections--default.png` middle card). `label={false}`,
   `label={null}`, `label={true}`, and `label=""` all render **no** label
   region and set **no** `aria-labelledby` — treated identically to an
   omitted `label` (label-less; fixes a prior spec-drift bug where the
   `!== undefined` presence check rendered an empty label region for these
   values — audit §7).
2. **Content** (`.lq-group-box-content`, children role: `content`) — the
   caller's `children`, rendered verbatim with no restyling and no
   restructuring, even for an arbitrary mixed-node tree. Inset from the card
   edges on all sides with comfortable padding, sharing the label's leading
   inset. Content-agnostic: the reference hosts `LabeledContent` rows, a
   `Toggle`, a `ProgressView`, and a nested `GroupBox`.

When a `GroupBox` is mounted inside another `GroupBox`'s content slot, the
inner root is detected via a CSS descendant selector
(`.lq-group-box .lq-group-box`) and steps its fill one shade toward the
foreground — near-white on grey in light, a lighter grey on dark-grey in dark
(`"Nested"` bottom card, both frames) — with no explicit prop: nesting is
purely a structural/CSS-cascade consequence of composition, per the render's
"standard grouped-background layering, depth without borders." The inner card
keeps the outer's inset but takes a concentric corner radius — the enclosing pad
minus the root radius (the enclosing padding minus `--lq-radius-14`, capped at the outer radius), a
tighter rounding than the outer's `--lq-radius-14`. There is no
third elevation step: a `GroupBox` nested three or more levels deep reuses the
same one-step-lighter fill as a two-level nest (see Out of scope) — Apple's
reference composition uses two elevation tiers
(`systemGroupedBackground` → `secondarySystemGroupedBackground`), not an
arbitrary ladder.

No border/stroke is drawn on the card itself at any nesting depth — elevation
reads entirely from fill contrast (`light/all-sections--default.png`,
`dark/all-sections--default.png`). The outer faint-hairline rounded rect
visible around each section in the sim frames is the demo harness's
`DemoSection` chrome, **not** part of GroupBox, and must not be reproduced.

Storybook page (`Presentational/GroupBox`) — the locked **StorySections**
(drawn from `STORY_SECTION_VOCAB`), mapped 1:1 onto the three demo-app
sections per `sim-brief.md`'s proposed vocabulary, each rendered light + dark:

| StorySection | Shows |
|---|---|
| Content | The `"Labeled"` section verbatim: `GroupBox("Account")` wrapping two `LabeledContent` rows (`"Name" … "Ada Lovelace"`, `"Plan" … "Pro"`). |
| Icons | The `"Label with icon"` section: a `<Label>` (`doc.text` glyph + `"Terms"`) composed as `label`, wrapping a `LabeledContent` agree-to-terms row. |
| Layout | The `"Nested"` section: an outer `GroupBox("Storage")` wrapping a label-less inner `GroupBox` hosting a `ProgressView`, demonstrating the two-tier elevation fill. |

## Variants

GroupBox exposes no explicit `variant` prop — its only visual/behavioural
axis is the **shape of `label`**, resolved structurally from what is passed,
not from an enum. All three shapes are exercised verbatim by the reference:

| Shape | SwiftUI analogue | Description |
|---|---|---|
| `label-string` | `GroupBox("Account") { … }` — `GroupBox(_:content:)` | `label` is a `string`; rendered through `TextLabel` into an internal `Text` (`variant="headline"`, `weight="semibold"`, `color="secondary"`) carrying the id the root's `aria-labelledby` targets. |
| `label-node` | `GroupBox { … } label: { Label("Terms", systemImage: "doc") }` — `GroupBox(content:label:)` | `label` is an arbitrary `ReactNode` (icon+text composite, e.g. a `<Label>` with a `doc.text` glyph); passes through unwrapped, caller owns typography and the id it must supply for `aria-labelledby` to resolve. |
| `label-less` | `GroupBox { … }` — `GroupBox(content:)` | `label` omitted, `false`, `null`, `true`, or `""` (any non-renderable value); no label region emitted, `children` is the only rendered slot; root carries no `aria-labelledby`. |

Nesting (the fill-elevation step described in Anatomy) is orthogonal to the
label-shape axis — the `"Nested"` demo section pairs `label-string` (outer,
`"Storage"`) with `label-less` (inner) but any combination is valid.

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `GroupBox(_:content:)` — `String`/`LocalizedStringKey` title | `label?: string` | Routed through the `TextLabel` guard into an internal `Text` (ADR-0028). |
| `GroupBox(content:label:)` — custom `label` view | `label?: ReactNode` | Same `label` prop, union `string \| ReactNode`; a node label renders verbatim — the caller composes its own icon+text pairing. |
| `GroupBox(content:)` — label-less | `label` omitted (or `false`/`null`/`true`/`""`) | No label region emitted; `children` is the only slot. |
| `GroupBox(label:content:)` (deprecated) | — | Not surfaced; superseded by `content:label:` in the demo and in SwiftUI's own docs. |
| `{ … }` content closure | `children: ReactNode` (required, children role: `content`) | Content slot, content-agnostic — hosts `LabeledContent`, `VStack`-equivalent layout, `Toggle`, `ProgressView`, or a nested `GroupBox`. |
| `init(_ configuration: GroupBoxStyleConfiguration)` / `.groupBoxStyle(_:)` / `GroupBoxStyle` protocol | — (Out of scope v1) | Only the default (`.automatic`/`DefaultGroupBoxStyle`) is exercised by the demo; no custom-style plumbing ships in v1. |
| `controlSize` | — | Non-sizable; no size prop (see Sizes). |
| `.tint(_:)` | — | GroupBox has no tint surface; no `tint` prop. |
| `.font(_:)` / `.foregroundStyle(_:)` on a `string` title | `labelProps?: LabelProps` | Per-instance typography override seam (ADR-0028, charter §2), spread **last** onto the string-`label` path's internal `Text` so an explicit consumer value wins over the `headline`/`semibold`/`secondary` default. No effect when `label` is a `ReactNode` (passes through `TextLabel` unwrapped) or omitted/non-renderable. |
| *(no analogue — web-only)* | `ref?: Ref<HTMLDivElement>` | `GroupBoxProps extends ControlProps<HTMLDivElement>` (charter §4) — forwarded to the concrete `role="group"` root `<div>` (the shared `Card` primitive's rendered element), not a bare `Ref<HTMLElement>`. |

`GroupBoxProps extends ControlProps<HTMLDivElement>` (ADR-0023; charter §4): a
plain control base narrowed to the concrete root element, so no
`material`/`perf` (opaque-but-not-glass, confirmed above) and no `tint`/`size`.
The `<HTMLDivElement>` argument types the inherited `ref` as
`Ref<HTMLDivElement>`, truthfully targeting the `role="group"` root `<div>`
GroupBox always renders (the shared `Card` primitive).

There is no controlled triad here (ADR-0015/0017): GroupBox holds no
value/state of its own, so `label` and `children` are one-directional display
content, not a controlled/uncontrolled pair — there is nothing for a consumer
to "change back."

## States

GroupBox has **no interactive or runtime state machine** of its own — it is a
pure function of its props, re-evaluated on every render, mirroring
`LabeledContent`/`Gauge`/`EmptyState`'s posture. Its "states" are the mutually
exclusive content/elevation shapes actually exercised by the reference:

| State | Condition | Behaviour |
|---|---|---|
| `label-string` | `label` is a `string` | Card renders a semibold headline title top-left; root carries `aria-labelledby` → the title's id — the `"Account"`/`"Storage"` shape. |
| `label-node` | `label` is a `ReactNode` | Card renders the caller's icon+text composite top-left, unwrapped; root's `aria-labelledby` resolves to whatever id the caller's node exposes — the `"Terms"` shape. |
| `label-less` | `label` omitted, or a non-renderable value (`false`/`null`/`true`/`""`) | No label region; root carries no `aria-labelledby`, no `aria-label` — an intentionally unnamed group — the inner `"Nested"` card's shape. |
| `top-level` | Not nested inside another `.lq-group-box` | Fill = the base secondary-grouped-background token (see Tokens). |
| `nested` | Rendered inside another `.lq-group-box`'s content slot | Fill steps one shade toward the foreground via the descendant selector (see Anatomy); corner radius uses `min(--lq-radius-14, --lq-group-box-pad − --lq-radius-14)`; same inset otherwise. |

The label-shape axis (`label-string`/`label-node`/`label-less`) and the
elevation axis (`top-level`/`nested`) are orthogonal — any combination is
valid, though the reference only exercises `label-string`+`top-level` and
`label-node`+`top-level` (outer cards) and `label-less`+`nested` (inner card).

Full transition matrix: because GroupBox holds no internal state, every
transition is prop-driven or structural only — any state above may go to any
other on the next render (e.g. a caller re-renders `label-string` →
`label-less` as a title is cleared, or moves a `GroupBox` from top-level into
another `GroupBox`'s `children`, flipping it `top-level` → `nested`). There is
no state to persist across a re-render; each render is independently and
fully determined by its props and its position in the DOM, identical to
`LabeledContent`/`Gauge`/`EmptyState`'s transition model.

## Sizes

**Not sizable.** `GroupBoxProps extends ControlProps<HTMLDivElement>`
(ADR-0023; charter §4) — no `size` axis. The `<HTMLDivElement>` argument
narrows the inherited `ref` to the concrete `role="group"` root `<div>`
GroupBox renders (the shared `Card` primitive's own root). The demo
exercises no `.controlSize`/`SizeSweep` for `GroupBox` (ADR-0018/0020), so
no `GroupBoxSize` type is authored. GroupBox has no interactive hit target
of its own to clamp — it is not focusable (see Accessibility) — so
`--lq-hit-target-touch` does not apply to it directly; any focusable control
a caller nests in `children` clamps its own hit target.

## Interaction

- **Controlled: no** value axis (ADR-0015/0017 marker). GroupBox has no
  `value`/`checked` state, no `defaultValue`, and no `onChange` — `label` and
  `children` are **display content**, not controlled state, flowing one
  direction (props → render). The `controlled_props` checker does not fire.
- **Pointer / keyboard / drag:** none intrinsic. GroupBox is not actionable —
  no gesture, no `tabindex`, no keys do anything. The only interactive
  descendant in the reference is the nested `Toggle` ("I agree to the
  terms"); it owns its own gesture and focus semantics entirely — GroupBox
  contributes none.
- **Focus order:** excluded from the tab sequence itself; any focusable
  descendant inside `children` is reached in natural DOM order.
- **Motion:** none. Content is static once laid out — no entrance, loop, or
  state-transition animation on the card, label, or fill
  (`refs/sim/group-box/**` shows only settled cards in both themes).
  `prefers-reduced-motion` has nothing to suppress on GroupBox itself; the
  nested `Toggle`'s thumb-slide animation belongs to Toggle, not GroupBox.

## Accessibility

- **Role:** `role="group"` — a labelled grouping region (WAI-ARIA `group`
  pattern). No dedicated APG pattern governs a titled container; `group` is
  the closest correct primitive, plus whatever APG pattern governs a nested
  interactive `children` control.
- **Labelled variant** (`label-string` / `label-node`): `aria-labelledby`
  points at the rendered label element's `id`, so AT announces the group by
  its title — `"Account"`, `"Terms"`, `"Storage"`. For the icon-label case,
  the accessible name comes from the label's text (`"Terms"`) alone; the
  decorative glyph carries `aria-hidden="true"` and is not separately
  announced (inference: the SF-Symbol glyph conveys no information the text
  does not, matching every icon-bearing label in the catalog).
- **`label-less` variant:** no `aria-labelledby`, no `aria-label` — an
  intentionally **unnamed** group. GroupBox never synthesizes a name from
  `children`; do not invent one. This applies identically whether `label`
  is omitted or supplied as a non-renderable value (`false`/`null`/`true`/
  `""`) — no consumer-supplied value ever produces a rendered-but-empty
  label region or a dangling `aria-labelledby` pointing at nothing.
- **Focus:** GroupBox itself is not focusable and takes no tab stop (no
  `tabindex`); focus order is purely its content's, per ADR-0019. No keyboard
  interaction map exists — nothing to operate at the container level.
- **Nesting:** a nested GroupBox renders a nested `role="group"` region with
  its own (possibly absent) `aria-labelledby`; AT reads the nesting via
  ordinary DOM structure, no extra ARIA relationship is required.
- **Color-only (ADR-0019):** not applicable — GroupBox conveys no state via
  colour; the nested-fill elevation step is a depth cue, never the sole
  carrier of meaning (nesting is structurally evident from the DOM/role
  hierarchy regardless of fill).
- **Contrast:** follows Apple HIG label-colour pairings (primary label
  vs. the opaque grouped-background fill); per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via plain element/class
selectors and the `.lq-group-box .lq-group-box` descendant selector for
nesting, never inline `style`.

### Spacing / geometry

- `--lq-group-box-pad` — the single padding token feeding both axes of the
  root container directly: `--lq-space-20` below 48rem,
  `--lq-space-24` from 48rem, and `--lq-space-32` from 80rem. GroupBox has no
  thumb/track — it is a static, non-interactive padded card sized to its
  content — so it is correctly excluded from `padding_symmetry`'s
  `MOVING_THUMB_REGISTRY` (audit §6.8/§16.5: "a static presentational
  component needs no fake track/thumb tokens"); no `--lq-group-box-track-h`/
  `-thumb-h`/`-hpad` anchor tokens exist, and none should be added.
- `--lq-group-box-label-gap` — the label-to-content vertical gap (composed
  from the same `--lq-group-box-pad` value as the inset; both grow together).
- `--lq-radius-14` — the card corner radius. The render shows a medium
  continuous radius visibly smaller than the `DemoSection` wrapper's own
  large radius; `--lq-radius-14` (0.875rem) is the existing scale member
  nearest that render (confirmed against the token scale: `4 · 6 · 8 · 10 ·
  14 · 22 · pill` — no gap here, unlike the background fill below). A **nested**
  card tightens this to the concentric `calc(--lq-group-box-pad − --lq-radius-14)`
  capped at the outer radius: 6px, 10px and 14px at the three default insets
  (0.375rem, 0.625rem and 0.875rem), keeping its corner inside the outer edge.

### Colour

The regular semantic palette is unchanged. OS increased contrast and
`IncreaseContrast` use the same existing `-ic` counterparts, including
secondary labels. Shared opaque surfaces and `Text` carry a color-only scope;
an inner `off` or `auto` restores the ambient OS-aware palette without changing
material, typography or layout. `labelProps` remains the caller typography seam.

- **Card fill (top-level, default):** the shared `.lq-card` surface (via the
  `Card` primitive) — `light-dark(var(--lq-color-bg-secondary),
  var(--lq-color-system-gray-5-default-dark))`: the pale-neutral-grey
  (`≈ systemGray6`) fill on light, a darker system grey on dark so the card
  sits clearly lighter than the near-black page.
- **Card fill (nested, one token clearer):**
  `light-dark(var(--lq-color-bg-primary),
  var(--lq-color-system-gray-4-default-dark))` — applied by the
  `.lq-group-box .lq-group-box` descendant selector, which overrides the
  `.lq-card` base (specificity `0,2,0 > 0,1,0`). It lifts **one valid token**
  off the root's effective fill in each scheme: light `bg-secondary →
  bg-primary` (`#F2F2F7 → #FFFFFF`, the "near-white on grey" step seen in
  `"Nested"`); dark `gray-5 → gray-4` (`#2C2C2E → #3A3A3C`), one grouped-
  elevation tier lighter than the root.
- **Closed token-scale gap (inherited from understand.md open question
  Q7):** `--lq-color-bg-primary`/`-secondary`/`-tertiary` are still declared as
  single fixed values with **no scheme-aware `-light`/`-dark` pair** (unlike
  `--lq-color-label-*`). Both GroupBox tiers now sidestep that gap via
  `light-dark()`: the **top-level** fill pairs `bg-secondary` with
  `--lq-color-system-gray-5-default-dark` (`≈ #2C2C2E`) on the shared `.lq-card`
  surface, and the **nested** step pairs `bg-primary` with
  `--lq-color-system-gray-4-default-dark` (`≈ #3A3A3C`) — so in dark mode the
  nested card reads as one clearer grouped tier above the root rather than the
  flat `bg-primary` white it fell back to before. A fully scheme-aware
  grouped-background token set (`--lq-color-bg-secondary-{light,dark}` /
  `--lq-color-bg-tertiary-{light,dark}`, mirroring `--lq-color-label-*`) remains
  tracked as follow-up — see Out of scope.
- **Label text:** `--lq-color-label-secondary-light` and
  `--lq-color-label-secondary-dark` — semibold headline-weight,
  dark-grey in light / light-grey in dark via `light-dark()` (`Text`
  `variant="headline"` `weight="semibold"` `color="secondary"`), matching the
  sim's own headline render.
- **`LabeledContent` value / secondary content inside `children`:** owned by
  the nested content itself (e.g. `LabeledContent`'s own
  `--lq-color-label-secondary-light` / `--lq-color-label-secondary-dark`), not by GroupBox.
- **Border / stroke:** none — no separator token is referenced; elevation
  reads from fill contrast only, per the render.
- **`-ic` increased contrast** (ADR-0019) is colour-only and automatic via
  the token cascade — every colour token referenced here has an `-ic`
  sibling; GroupBox does nothing extra (though the flat-value gap above
  means the fill tokens' `-ic` siblings are equally scheme-unaware today).

### Glass

GroupBox references **no** `var(--lq-glass-*)` tokens — it renders no glass
material of its own (confirmed opaque-but-material-less,
`all-sections--default.png` both themes: stripes absent inside every card).
`useGlass()` is called only to satisfy the obligatory-glass contract
(ADR-0012 D3), never to apply `lq-glass`. Any token gap is closed by adding a
semantic token to `@liquidify/tokens` and amending this section — never by
inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both light
and dark schemes are required (both cited above for every colour token, with
the noted background-fill gap). GroupBox carries no component-owned
interactive platform delta — it is not focusable and has no touch hit-target
of its own to clamp. The only platform axis exercised is typography/colour
scheme, resolved uniformly via `light-dark()` where the underlying tokens
support it, identical to `LabeledContent`/`Gauge`/`EmptyState`'s platform
posture.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop (GroupBox has none). The
matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `GroupBox`: https://developer.apple.com/documentation/swiftui/groupbox
- SwiftUI `GroupBoxStyle`: https://developer.apple.com/documentation/swiftui/groupboxstyle
- Boxes HIG: https://developer.apple.com/design/human-interface-guidelines/boxes
- The fixed inside-title web presentation adapts iOS-like grouping; native
  macOS title-above placement is not reproduced.

Initial Playwright coverage captures the `Content` and `Icons` StorySections
(light + dark) on Chromium across the five viewport widths as full-viewport
screenshots. The `Layout` (nested) StorySection and device-emulated `ios`/
`ipados` projects are a v0.1 follow-up (LQ-tbd), consistent with the rest of
the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   `Content` and `Icons` StorySections (light + dark) are captured on
   Chromium across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. Full StorySection coverage (`Layout`
   included) is the v0.1 follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `padding_symmetry.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `css_namespaced.py`, `theme_aware_color.py`, `story_sections.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green
   (`GroupBoxProps extends ControlProps<HTMLDivElement>`; no
   `material`/`perf`/`size`/`tint`; `useGlass()` called every render, its
   `lq-glass` class never applied, while the root always paints the opaque
   grouped-background fill).
6. `role="group"` is present on every render; `aria-labelledby` points at the
   label's `id` when `label` is a renderable node (`label-string`/
   `label-node`), and is absent entirely when `label` is omitted or a
   non-renderable value — `false`/`null`/`true`/`""` (`label-less`); the root
   carries no `tabindex` — verified by a unit test covering all shapes.
7. A `GroupBox` rendered inside another `GroupBox`'s `children` resolves the
   one-token-clearer nested fill (`light-dark(bg-primary, gray-4-default-dark)`
   vs. the outer's `light-dark(bg-secondary, gray-5-default-dark)`) via the
   descendant selector, with no prop
   required to opt in — verified by a unit test asserting the computed
   background differs between a top-level and a nested instance.
8. A `string` `label` renders through `TextLabel` at `variant="headline"`
   `weight="semibold"` `color="secondary"` (overridable per-instance via
   `labelProps`, spread last); a `ReactNode` `label` passes through unwrapped,
   unaffected by `labelProps` — verified by a unit test.
9. `ref` forwards to the concrete `role="group"` root `<div>`, typed
   `Ref<HTMLDivElement>` (charter §4) — verified by a unit test binding
   `createRef<HTMLDivElement>()` and asserting `instanceof HTMLDivElement`.

## Out of scope

- **`GroupBoxStyle` / `.groupBoxStyle(_:)` / custom style plumbing** — only
  the default/automatic style is authored; no custom `GroupBoxStyle` ships,
  and no `style`/`variant` prop exists in v1 (see Variants).
- **`tint`** — not exposed; no `.tint(...)` in the SwiftUI source or demo.
  `GroupBoxProps extends ControlProps<HTMLDivElement>`, not
  `TintableControlProps`.
- **`size` axis** — non-sizable; no `controlSize` reference render exists
  (ADR-0018).
- **Scheme-aware grouped-background tokens** — `--lq-color-bg-primary`/
  `-secondary`/`-tertiary` are still flat, non-`light-dark()` values (see
  Tokens). Both GroupBox tiers now resolve dark mode correctly by pairing those
  flat light values with system-grey dark siblings via `light-dark()`: the
  **top-level** fill through the shared `.lq-card` surface's
  `light-dark(bg-secondary, gray-5-default-dark)`, and the **nested** step
  through `light-dark(bg-primary, gray-4-default-dark)`. Baking a fully
  scheme-aware `--lq-color-bg-secondary-{light,dark}` /
  `--lq-color-bg-tertiary-{light,dark}` set (mirroring the `--lq-color-label-*`
  convention) into `@liquidify/tokens` so these fills invert without a
  component-local `light-dark()` pairing is deferred to a follow-up ticket
  (LQ-tbd), not this component's spec.
- **Elevation beyond two tiers** — a `GroupBox` nested three or more levels
  deep reuses the same one-step-lighter fill as a two-level nest; this component's
  grouped-background treatment uses two tiers, and the demo exercises
  only one level of nesting (see Anatomy).
- **Icon-only label (no text)** — every icon-bearing label in the reference
  pairs a glyph with visible text; a label consisting of an icon alone with
  no accessible text is unsupported in v1, mirroring `LabeledContent`'s same
  caveat.
- **`asChild` / Slot composition** — omitted: GroupBox's anatomy (an optional
  label region + a content region) is a fixed composition with no single
  mergeable root semantics beyond that pairing (ADR-0016 applies `asChild`
  "where meaningful").
- **GPU shader passes** — moot; GroupBox has no glass surface and no motion
  to shade (ADR-0011).
- **`DemoSection` wrapper chrome** — the outer hairline-bordered, transparent
  card visible around each section in the sim frames is demo-harness
  scaffold, not part of GroupBox, and is not reproduced by this component.

---

**Spec sign-off:** Juan Chavez · 2026-07-07 · LQ-tbd
