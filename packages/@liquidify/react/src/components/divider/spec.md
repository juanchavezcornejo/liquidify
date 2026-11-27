# Divider

A static, non-interactive hairline separator between content — the web
analogue of SwiftUI `Divider()`. Like `EmptyState` and `LabeledContent`-plain,
Divider renders **no Liquid Glass material of its own**: it is the single
plainest presentational primitive in the catalog, joining `Text` and
`EmptyState` under `components/`.

## Purpose

Draw a thin rule that separates adjacent content — the boundary between two
rows in a settings list, two labelled values, or two sections of a card.
Apple ships no dedicated HIG page for `Divider` (unlike Progress Indicators or
Sliders); design intent here is distilled from the SwiftUI API docs
(`developer.apple.com/documentation/swiftui/divider`) per ADR-0005, plus the
demo-app's own one-liner: *"A hairline separator between content, horizontal
and vertical."*

`Divider` is **purely presentational, non-interactive, and non-sizable**: it
has no value, no controlled state, and no glass material on the view itself.
SwiftUI's `Divider()` is parameter-less — its entire surface — and infers
orientation *implicitly* from the enclosing stack's minor axis (`VStack` ⇒
horizontal rule, `HStack` ⇒ vertical rule, standalone ⇒ horizontal). The web
has no implicit container axis, so this is the **one** meaningful prop this
spec adds: an explicit `orientation`. Every other SwiftUI default (thickness,
colour, length, glass) stays unset and resolves from the shared separator
token, never a per-instance override.

## Anatomy

DOM root is a single non-interactive element (`.lq-divider`,
`role="separator"`, `data-orientation="horizontal" | "vertical"`) — the
hairline itself. There is no separate "moving element": Divider is fully
static, like `EmptyState`/`LabeledContent`; nothing repositions, resizes, or
transitions. There are **no children** — Divider is a rule, not a container,
and accepts none (unlike `LabeledContent`, which wraps a label/value pair).

The root calls the glass engine seam (`useGlass`) to satisfy the obligatory
glass contract (ADR-0012 D3), but **never applies** `lq-glass` or spreads its
returned props. It forwards only the resolved `data-glass-contrast` attribute
for its local color selection. Divider remains material-less. There is no
glass surface anywhere in this component: glass, when present, always
belongs to the *container* the Divider sits inside (e.g. a
`variant="translucent"` `LabeledContent`/`GroupBox` card), never to the rule
itself (`DividerDemo.swift:33` — `.glassEffect` on the container, not the
`Divider()` call).

Storybook page (`Presentational/Divider`) — the locked **StorySections**
(drawn from `STORY_SECTION_VOCAB`), each rendered light + dark:

| StorySection | Shows |
|---|---|
| Layout | The demo's `"Horizontal"` section (rules between `Above`/`Between`/`Below` text in a column) and `"Vertical"` section (rules between `Left`/`Middle`/`Right` text in a 44pt-tall row) — the two `orientation` values side by side. |
| Translucent | The demo's `"On glass"` section: a `Divider` between two `LabeledContent` rows inside a `variant="translucent"` glass card — the one composition where Divider renders on top of a glass surface it does not itself own. |

## Variants

`orientation?: "horizontal" | "vertical"`, default `"horizontal"`. Resolved
via the `data-orientation` attribute selector — the sole axis this component
exposes; there is no `variant` prop distinct from it (unlike
`EmptyState`/`LabeledContent`, orientation is both the visual and the ARIA
axis in one).

| Orientation | SwiftUI analogue | Description |
|---|---|---|
| `"horizontal"` (default) | `Divider()` inside a `VStack` (or standalone, per Apple's "horizontal when not in a stack" default) | Full inline-width hairline; `block-size: var(--lq-space-1)`. Mirrors SwiftUI's own default when no enclosing stack forces vertical. |
| `"vertical"` | `Divider()` inside an `HStack` | Full block-size (stretches to fill the flex parent's height via `align-self: stretch`); `inline-size: var(--lq-space-1)`. Reuses the proven `.lq-stepper-divider` recipe verbatim (`styles.css:1650-1656`). |

There is no `tint`, no `size`, and no `material`/`perf` prop — `DividerProps`
extends the plain `ControlProps<HTMLDivElement>` base (ADR-0023; charter §4),
not `TintableControlProps`, `SizedControlProps`, or `PresentationalProps`.
Nothing in the demo or the HIG exercises a tinted, sized, or material-tunable
divider. The `<HTMLDivElement>` type argument narrows the inherited `ref` from
`Ref<HTMLElement>` to `Ref<HTMLDivElement>` (charter §4 rules 1/2/4), so the
forwarded ref attaches truthfully to the `role="separator"` root `<div>`.

### SwiftUI → React prop map

| SwiftUI init / behaviour | React prop | Notes |
|---|---|---|
| `Divider()` inside `VStack` (minor-axis = horizontal) | `<Divider />` / `<Divider orientation="horizontal" />` | Default. SwiftUI infers this from the parent stack's axis; the web has no implicit container axis, so orientation is promoted to an explicit prop. |
| `Divider()` inside `HStack` (minor-axis = vertical) | `<Divider orientation="vertical" />` | Web analogue of placing the rule inside a row; the caller opts in explicitly (no auto-detection of a flex parent's axis). |
| implicit thickness (OS 1-device-pixel hairline) | *(no prop)* | Fixed via `--lq-space-1` (see Tokens); not exposed — no `Divider()` call in the demo sets a custom `.frame(height:/width:)`. |
| implicit colour (`separator` role) | *(no prop)* | Fixed via the scheme-aware `light-dark()` over `system-gray-3` (light `#C7C7CC` / dark `#48484A`); no `tint`/`.foregroundColor`/`.overlay` anywhere in the demo or this component. |
| container length / default margin | *(no prop)* | Full inline-/block-size to the parent, plus a default `--lq-space-8` margin on the rule's minor axis so adjacent content never abuts the hairline. A caller-tunable `inset`/`margin` prop is deferred (see Out of scope). |
| `.glassEffect(...)` on the *container* | *(no prop — not part of `Divider`)* | Glass belongs to whatever wraps the Divider; the Divider itself never carries `material`/`perf`. |

**Controlled-triad splits:** none. `Divider` has no `value`/`checked` and no
`onChange` — ADR-0015/0017's controlled-triad marker does not apply; it is a
pure, stateless function of `orientation`, `className` and
`ref?: Ref<HTMLDivElement>`. Generic HTML attributes, `style` and `aria-*`
passthrough are not supported. Use the `className` token cascade for styling;
there is no decorative/`aria-hidden` override in this API.

## States

Divider has **no interactive or runtime state machine** of its own — it is a
pure function of its `orientation` prop, re-evaluated on every render,
mirroring `EmptyState`/`LabeledContent`'s posture. Its "states" are the two
mutually exclusive orientation renders actually exercised by the reference:

| State | Condition | Behaviour |
|---|---|---|
| `horizontal` (default) | `orientation` omitted or `"horizontal"` | Full inline-width hairline; `role="separator"` `aria-orientation="horizontal"`. The `"Horizontal"` and `"On glass"` demo sections. |
| `vertical` | `orientation="vertical"` | Full block-size, `align-self: stretch`; `role="separator"` `aria-orientation="vertical"`. The `"Vertical"` demo section. |

Full transition matrix: because Divider holds no internal state, every
transition is prop-driven only — `horizontal` → `vertical` and `vertical` →
`horizontal` are both valid on any re-render (e.g. a caller re-renders the
same `Divider` inside a layout that flips from a column to a row at a
breakpoint). There is no state to persist across a re-render; each render is
independently and fully determined by `orientation`, identical to
`EmptyState`/`LabeledContent`'s transition model. No hover/press/focus/disabled
states exist — Divider is never focusable and takes no gesture (see
Interaction).

## Sizes

**Not sizable.** `DividerProps extends ControlProps<HTMLDivElement>` (ADR-0023) — no `size`
axis; geometry is fixed. `Divider()` exposes no `controlSize` and is absent
from any `VariantGrid.swift` sweep (ADR-0018/0020), so no `DividerSize` type
is authored. Divider has no interactive hit target of its own to clamp — it
is not focusable (see Accessibility) — so `--lq-hit-target-touch` (44pt) does
not apply to it directly.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). Divider has no `value`,
  `checked`, or any other controlled/uncontrolled axis. It takes no
  `onChange`; its public props are `orientation`, `className` and `ref`.
  The surrounding contrast provider supplies its only contextual color state.
- **Pointer / keyboard / drag:** none. Divider is not actionable — no
  gesture, no `tabindex`, no keys do anything. It is not a tap/drag target
  (this is the static WAI-ARIA `separator`, not the focusable
  window-splitter variant of the pattern).
- **Focus order:** excluded entirely from the tab sequence — Divider is never
  reached by `Tab` and never receives focus.
- **Motion:** none. Divider is a fully static hairline — no entrance, loop,
  hover, press, or state-transition animation
  (`refs/sim/divider/{light,dark}/all-sections.png` — both frames are
  identical apart from theme). `prefers-reduced-motion` has nothing to
  suppress on this component.

## Accessibility

- **Role:** `role="separator"` on the root (WAI-ARIA `separator` pattern,
  static/non-focusable form) — programmatically exposes the boundary between
  adjacent content, per ADR-0019. This is the default for every instance;
  Divider does not default to `aria-hidden`.
- **Orientation:** `aria-orientation="horizontal"` (default, matching the
  WAI-ARIA `separator`'s implicit default) or `"vertical"`, driven 1:1 by the
  `orientation` prop.
- **Focus / keyboard:** none. The static `separator` form is not focusable
  and takes no keys — no `tabindex` is set, and Divider is never in the tab
  order (WAI-ARIA `separator`, static form).
- **Accessible name:** none required or given. A `separator` conveys grouping
  structure, not content; the sim's a11y read-back confirms the dividers
  themselves are absent from the tree — only the surrounding text literals
  (`Above`, `Between`, `Below`, …) are announced.
- **Announcements:** none. Divider is not a live region and triggers no
  announcement on mount, update, or orientation change.
- **Considered alternative — decorative-only (`aria-hidden`).** The live sim
  a11y tree treats every Divider as decorative (absent from the tree
  entirely, not merely unlabelled), which could argue for defaulting to
  `aria-hidden="true"` instead of a semantic role. Per ADR-0019 this spec
  defaults to the semantic `role="separator"` + `aria-orientation` anyway, so
  the boundary is programmatically exposed to AT that choose to surface
  separators (matching the WAI-ARIA APG `separator` pattern's own guidance)
  rather than silently matching Apple's stricter decorative posture. A
  dedicated `decorative`/`aria-hidden` escape hatch is deferred (see Out of
  scope) rather than shipped as the v1 default.
- No dedicated APG interactive pattern applies beyond the static `separator`
  role itself — there is no keyboard-adjustable "window splitter" behaviour
  in this component.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via the
`data-orientation` attribute selector, never inline `style`.

- **Rule colour:** `light-dark(var(--lq-color-system-gray-3-default-light),
  var(--lq-color-system-gray-3-default-dark))` = light `#C7C7CC` / dark
  `#48484A` (`system-color.json:60-61`) — a genuinely scheme-aware hairline,
  the same `light-dark()`-over-`system-gray-3` recipe the Slider/Progress rail
  uses (`styles.css:1060-1064`). This replaces `--lq-color-separator`, whose
  single `rgba()` does not invert light↔dark.
- **Increased contrast:** Divider selects the existing `system-gray-3-ic-light`
  / `system-gray-3-ic-dark` tokens under `prefers-contrast: more` or the nearest
  `<IncreaseContrast level="on">`. It forwards only the resolved
  `data-glass-contrast="on"` attribute from `useGlass`; it does not remap shared
  token definitions. Nested `off` or `auto` cancels ancestor app forcing, but
  cannot suppress the OS preference. Provider updates preserve the root node.
- **Forced colors:** an orientation-specific `CanvasText` border keeps the
  rule visible in the OS palette. `box-sizing: border-box` preserves its outer
  thickness and margins; the component still has no glass surface.
- **Thickness:** `--lq-space-1` = `1pt` — the 1-device-pixel hairline, Apple's
  authentic separator width and one step thinner than the old `--lq-space-2`
  (2pt). `1` is the sub-grid hairline step added to the shared space scale
  (`space.json`), not a Divider-local token; a named scale token, no calc.
- **Default margin:** `--lq-space-8` on the rule's minor axis —
  `margin-block` for `horizontal`, `margin-inline` for `vertical` — so a rule
  placed directly between two content blocks reserves breathing room without
  the caller adding a wrapper. The rule stays full-bleed on its major axis.
  No `--lq-divider-pad` custom property is declared, so `padding_symmetry.py`
  (ADR-0026) does not fire — there is no thumb/track two-axis contract here.
- **No glass tokens.** Divider references no `--lq-glass-*` surface token —
  it is material-less by construction (see Anatomy); `useGlass()` is called
  every render (ADR-0012 D3 obligatory contract). Only its contrast attribute
  is applied; its glass classes, material/performance attributes and inline
  surface styles are not forwarded.
- **Layout recipe** (component-local CSS structure, not a new token):
  - Base (both orientations): `border-radius: var(--lq-radius-pill)` rounds the
    rule's caps; at `--lq-space-1` thickness the pill radius clamps to half the
    hairline, giving fully rounded ends.
  - Horizontal: `inline-size: 100%`, `block-size: var(--lq-space-1)`,
    `margin-block: var(--lq-space-8)`, scheme-aware `light-dark()` gray-3
    `background-color`, `flex: none`, `pointer-events: none`.
  - Vertical: `inline-size: var(--lq-space-1)`, `align-self: stretch`,
    `margin-inline: var(--lq-space-8)`, scheme-aware `light-dark()` gray-3
    `background-color`, `flex: none`, `pointer-events: none` — the proven
    `.lq-stepper-divider` recipe (`styles.css:1650-1656`) plus the default
    margin and rounded caps, reused rather than re-derived.

**Scheme-aware colour (fixed here).** Divider binds
`light-dark()`-over-`system-gray-3` (light `#C7C7CC` / dark `#48484A`) rather
than the legacy `--lq-color-separator`, whose single translucent `rgba()` did
not invert light↔dark. The sim's dark-mode Divider reads as a faint **light**
line (`refs/sim/divider/dark/all-sections.png`); the darker gray-3 dark value
tracks Apple's genuinely inverting `separator`, closing the earlier render↔token
mismatch. This is the same recipe the Slider/Progress rail already ships
(`styles.css:1060-1064`), so it is consistent, not Divider-bespoke.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override. Divider
carries **no component-owned platform delta**: the same `system-gray-3`
/ `--lq-space-1` / `--lq-space-8` tokens resolve identically across all three platforms, and
it has no interactive hit target of its own to clamp (`--lq-hit-target-touch`
does not apply — a static, non-focusable separator is never a tap target on
any platform).

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT the `orientation` prop. The matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot
suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `Divider`: https://developer.apple.com/documentation/swiftui/divider
- No dedicated Apple HIG page exists for dividers/separators (unlike
  Progress Indicators / Sliders); design intent is distilled from the SwiftUI
  API docs (ADR-0005), the same posture `LabeledContent` takes.

Initial Playwright coverage captures the `Layout` StorySection (light + dark,
both orientations) on Chromium across the five viewport widths as
full-viewport screenshots. The `Translucent` StorySection and
device-emulated `ios`/`ipados` projects are a v0.1 follow-up (LQ-tbd),
consistent with the rest of the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   `Layout` StorySection (light + dark, both `orientation` values) is
   captured on Chromium across the 5 viewport widths as full-viewport
   screenshots, with `maxDiffPixelRatio` ≤ 0.005. `Translucent` StorySection
   coverage is the v0.1 follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `no_default_export.py`, `no_raw_css_units.py`, `css_namespaced.py`,
   `theme_aware_color.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green (`DividerProps` extends
   `ControlProps<HTMLDivElement>`; declares no `material`/`perf`/`size`/`tint`;
   no `--lq-divider-pad` declared, so `padding_symmetry.py` does not fire for
   this component).
6. `role="separator"` with `aria-orientation` mirroring the `orientation`
   prop (default `"horizontal"`) is present on every render, and the root
   carries no `tabindex` — verified by a unit test.
7. Divider draws no `lq-glass` class and no `--lq-glass-*` token —
   `useGlass()` is called every render (ADR-0012 D3 obligatory contract) but
   only its contrast attribute is applied. Tests assert the absence of
   `lq-glass`, material/performance attributes and inline surface styles.
8. Divider accepts no `children` — a unit test (or the component's type
   signature) confirms the prop shape carries no `children` field.
9. The public `ref` is `Ref<HTMLDivElement>` (charter §4 rule 4) and, in a
   real consumer fixture, `ref.current` is the `role="separator"` root
   `<div>` carrying `lq-divider` — verified by a unit test binding
   `createRef<HTMLDivElement>()`.

## Out of scope

- **Caller-tunable inset / margin prop** — the rule ships a fixed default
  `--lq-space-8` minor-axis margin (see Tokens); a per-instance `inset`/`margin`
  prop to override it is deferred to v1.1 pending a concrete caller need.
- **Dedicated `decorative`/`aria-hidden` escape hatch** — the live sim a11y
  tree treats every divider as fully decorative (absent from the tree), but
  this spec defaults to the semantic `role="separator"` (see Accessibility).
  An explicit prop to opt into `aria-hidden` instead is deferred pending a
  concrete caller need.
- **`tint`** — not exposed; no `.tint(...)` in the SwiftUI source or demo.
  `DividerProps extends ControlProps<HTMLDivElement>`, not `TintableControlProps`.
- **`size` axis** — non-sizable; `Divider()` exposes no `controlSize`
  (ADR-0018).
- **Custom thickness / colour props** — no `Divider()` call in the demo sets
  a custom `.frame`/`.foregroundColor`; a per-instance thickness or colour
  override is not exposed in v1 (bind the shared token or don't use
  `Divider`).
- **Glass on the rule itself** — Divider never renders `lq-glass`; only the
  container it sits inside (e.g. a `variant="translucent"` `LabeledContent`)
  may be glass. A "glassy divider" material is not a future direction this
  spec anticipates.
- **`asChild` / Slot composition** — omitted: Divider is a single fixed
  element with no children to merge onto (ADR-0016 applies `asChild` "where
  meaningful").
- **GPU shader passes** — moot; Divider has no motion to shade (ADR-0011).
- **Vertical divider without an explicit-height ancestor** — the `vertical`
  orientation stretches via `align-self: stretch`; a vertical Divider placed
  outside any flex/grid parent with a resolvable cross-size will collapse to
  zero height. This is standard CSS flex behaviour, not a component bug, and
  is not specially guarded against.

---

**Spec sign-off:** Juan Chavez · 2026-07-15 · LQ-747
