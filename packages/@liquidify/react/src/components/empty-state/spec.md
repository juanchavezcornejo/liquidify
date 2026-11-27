# EmptyState

A static, non-interactive placeholder view rendered in place of content that
genuinely cannot be displayed — an empty list, a network error, a search with
no matches. The web analogue of SwiftUI `ContentUnavailableView`. Unlike every
other control in the catalog, EmptyState renders **no glass material of its
own**: it is a centred vertical flex stack (icon → title → description →
children) on a fully transparent background, joining `Text` as a plain
presentational primitive under `components/`.

## Purpose

Show something purposeful instead of a blank screen when a list, search, or
feed has nothing to render. Apple ships no dedicated "empty states" HIG page;
design intent here is distilled from the `ContentUnavailableView` API
discussion plus the adjacent Searching / Search fields / Loading HIG pages
(ADR-0005): show it only when content truly cannot appear, keep the title
short, the description one explanatory sentence, and offer a recovery action
when one exists. `ContentUnavailableView`'s initialiser shapes — the
convenience `title`/`systemImage`/`description` form and the full
`label`/`description`/`actions` builder — collapse onto **one flat prop
surface**: `title` (required), `icon`, `description`, and a freeform
`children` slot for recovery actions. No `variant` axis: a search "no results"
state is just an author-supplied `title` + `description`, not a distinct
component mode.

EmptyState is **purely presentational, non-interactive, and non-sizable**: it
has no value, no controlled state, and no glass material on the view itself
(the diagonal test-background in `refs/sim/empty-state/{light,dark}/overview--top.png`
shows straight through the content in both themes). Any statefulness — "is the
list empty?", "did retry succeed?" — lives entirely in the caller, which
decides whether to mount EmptyState at all, mirroring SwiftUI's
`if results.isEmpty { ContentUnavailableView(...) }` overlay idiom.

## Anatomy

DOM root is a single non-interactive `<section>` (`.lq-empty-state`) carrying
no glass surface class. EmptyState does not participate in the glass engine at
all — it imports no `useGlass` and renders no `lq-glass` surface; it is
registered in the `glass_required` non-glass presentational exemption registry
(audit §7, coordinated with GroupBox/Text/Form). The `<section>` carries
`aria-labelledby` → the title's `id`, which gives it a
native `role="region"` mapping (no explicit `role` attribute — biome's
`useSemanticElements` rejects one on a named `<section>`). There is **no moving
element**: EmptyState renders no entrance, loop, or transition animation of its
own (see States / Interaction).

The root is a column flex container (`align-items: center`) laid out as three
top-level groups, in fixed vertical order:

1. **Icon** (`aria-hidden`) — the caller's `icon` `ReactNode` (e.g.
   `<Icon name="bookmark" />`). Always decorative. Optional.
2. **Body** (`.lq-empty-state-body`) — a nested column group carrying the
   tight intra-copy gap, holding:
   - **Title** — the accessible name; a heading-level (`h2` by default) node bearing the
     `id` referenced by the root's `aria-labelledby`. Required.
   - **Description** (optional) — secondary explanatory copy, a string or a
     `ReactNode`, bearing the `id` referenced by `aria-describedby`.
3. **Children** (`.lq-empty-state-actions`, optional) — the caller's freeform
   `children` (typically recovery `<Button>`s), wrapped in a single column
   group so the multiple actions inherit the root's column alignment and a
   tight inter-child gap rather than the larger group gap. children role:
   `accessory` (supplementary recovery-actions slot beside the prop-driven
   title/description; charter §8 applicability row).

Optional-slot presence (`icon`/`description`/`children`) is resolved with the
shared presence idiom (`!= null`): `null` and `undefined` both mean "absent"
(no node rendered, and no `aria-describedby` for `description`); a
defined-but-empty `ReactNode` is the caller's own concern. This fixes the
GroupBox-class `!== undefined` bug — which rendered an empty labelled node and
a dangling `aria-describedby` for `description={null}` — consistently with
sibling presentational components.

Content is centred horizontally and vertically within its host; a small
`--lq-empty-state-gap` sits between title→description and between multiple
children, while a larger `--lq-empty-state-group-gap` separates the three
top-level groups (icon → body → children;
`light/with-actions--default.png`, `dark/with-actions--default.png`). The
rounded-rect card visible around each section in the sim frames is the demo
harness's `DemoSection` chrome — **not** part of EmptyState — and must not be
reproduced.

Storybook page (`Presentational/EmptyState`) — the locked **StorySections**,
mapped onto the demo-app's sections per `sim-brief.md`'s proposed vocabulary,
each rendered light + dark:

| StorySection      | Shows                                                                 |
|-------------------|------------------------------------------------------------------------|
| States & Content  | "Basic" (icon + title + description), "Search" (a no-results title + description), and "With actions" (icon + title + description + children) — the empty-state scenarios. |
| Content           | The "With actions" composition in isolation, showing the full icon → title → description → children hierarchy (filled-capsule primary action + text secondary action). |

## Variants

**No variant axis.** EmptyState is a single content shape. `ContentUnavailableView`'s
`.search(text:)` system-derived preset is **not** modelled as a distinct
component mode — a search "no results" screen is composed the same way as any
other empty state: an author-supplied `title` (e.g. `No Results for "parrot"`),
a `<Icon name="search" />`, and a `description`. This keeps the prop surface
flat (`title`, `icon`, `description`, `children`) with no discriminated union
and no system-derived copy baked into the component.

The content-shape hierarchy is expressed purely through which optional props
are present: `title` is always required; `icon`, `description`, and `children`
are each independently optional (see States).

### SwiftUI → React prop map

| SwiftUI `ContentUnavailableView` | React `<EmptyState>` | Notes |
|-----------------------------------|-----------------------|-------|
| `init(_ title:, systemImage:, description:)` | `title: string` + `icon?: ReactNode` + `description?: ReactNode` | `systemImage:` → `icon` accepts a `ReactNode` (e.g. `<Icon name="bookmark" />`), never a raw SF-Symbol string — no Apple glyph vectors ship in this package (`icon.tsx`, SF Symbols License). |
| `init(_ title:, image:, description:)` | same as above | The `Image` overload collapses into the same `icon` `ReactNode` slot. |
| `init(label:, description:, actions:)` | `title` + `icon` (in place of the raw `label:` ViewBuilder) + `description` + `children` | Full builder. SwiftUI's icon+title `Label` is modelled as the idiomatic `title`+`icon` pair; **no raw `label` escape hatch** (see Out of scope). |
| `description: () -> Text?` | `description?: ReactNode` | Secondary copy. A string/number renders through the component's own token-styled text element (`--lq-font-size-body`, secondary label colour); a `ReactNode` passes through unwrapped. |
| `actions: () -> Actions` (ViewBuilder of `Button`s) | `children?: ReactNode` | A generic children slot — mirrors the SwiftUI ViewBuilder's flexibility. The caller composes its own `<Button>`s (e.g. `variant="borderedProminent"` for the primary, `variant="plain"` for the secondary); EmptyState does **not** enforce a structured `primaryAction`/`secondaryAction` pair. |
| `static func search(text:)` | `title` + `icon={<Icon name="search" />}` + `description` | No dedicated preset — the caller supplies the localized "No Results for …" title and copy directly. |

```ts
interface EmptyStateProps extends ControlProps {
  title: string
  headingAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  description?: ReactNode
  icon?: ReactNode
  children?: ReactNode
}
```

`ref` forwards to the `<section>` root, typed `Ref<HTMLElement>` (charter
§4 — `<section>` has no narrower DOM interface); it is the semantic-root
target policy of §4 rule 2.

EmptyState is a documented token-parity case (charter §2 rule 5): it exposes
**no** `labelProps`/`descriptionProps`. `title` and `description` render
as native nodes to retain the fixed body/actions anatomy and component-owned
`aria-labelledby`/`aria-describedby` IDs. `Text` also supports native IDs and
heading elements; it is not required for this composition. Typography uses the
tokens `<Text variant="title2" weight="bold" color="primary">` and `<Text
variant="body" color="secondary">` apply, so no per-instance typography seam
is exposed. `headingAs` accepts `h1` through `h6`, defaults to `h2`, and changes
only the semantic title element. The title class and visual tokens stay the same.

## States

EmptyState has no interactive or runtime state machine of its own — it is a
pure function of its props, re-evaluated on every render. Its "states" are the
mutually exclusive content shapes, each a fixed combination of which optional
props are present:

| State                | Behaviour                                                                 |
|----------------------|------------------------------------------------------------------------------|
| `described`          | `title` + `description`, no `children` — the "Basic" demo section. `role="region"`, `aria-labelledby` → title, `aria-describedby` → description. |
| `actionable`         | `title` + `description` + `children` — the "With actions" demo section. Same `role="region"` container; the `children` are focusable in source order. |
| `minimal`            | `title` only (`icon`/`description`/`children` absent) — icon + title, or title alone. Valid per the prop shape (all three are optional). |
| `search`             | `title` echoing a query (`No Results for "…"`) + `description` + `<Icon name="search" />` — the "Search" demo section. No distinct component mode; it is a `described` state with search-flavoured copy. |

Transition matrix: because EmptyState holds no internal state, every
transition is prop-driven only — any state above may go to any other on the
next render (e.g. a caller re-renders `described` → `search` as a user starts
typing into a search field, or `search` → `search` with a new query, or
unmounts EmptyState entirely once results arrive). There is no state to persist
across a re-render; each render is independently and fully determined by its
props.

## Sizes

**Not sizable.** `EmptyStateProps extends ControlProps` (ADR-0023) — no
`size` axis. `ContentUnavailableView` exposes no `controlSize` and is absent
from `VariantGrid.swift` sweeps (ADR-0018); the demo's `.frame(height: 240 |
280)` is an ephemeral catalog layout constraint, never an API dimension.
EmptyState has no interactive hit target of its own to clamp — the 44pt
`--lq-hit-target-touch` floor belongs to whichever action components (e.g.
`<Button>`) the caller places in `children`.

## Interaction

- **Controlled: no** (ADR-0017 marker). EmptyState has no `value`, `checked`,
  `selected`, or any other controlled/uncontrolled axis — ADR-0015's
  controlled triad does not apply. It takes no `onChange`; it is a pure
  function of `title`/`icon`/`description`/`children`. EmptyState takes no
  `value`/`onChange`/`onClick` and exposes no callbacks; the ten-case
  controlled matrix (§8/§9) is N/A and is asserted-absent by test, not merely
  omitted.
- **Pointer / keyboard / drag:** none intrinsic. Every observable interaction
  belongs to whatever the caller composes into `children` — hover, press,
  focus, and keyboard activation are entirely delegated to those components.
- **Focus order:** natural DOM order. The icon, title, and description are
  never focusable; the `children` are focusable in source order, matching
  their visual vertical order (e.g. Retry before Open Settings,
  `light/with-actions--default.png`).
- **Motion:** none of its own. Content is static once laid out — no entrance,
  loop, or state-transition animation (`refs/sim/empty-state/**` shows only
  settled stacks). `prefers-reduced-motion` has nothing to suppress on the view
  itself; any action's press feedback follows that action component's own
  motion and reduced-motion behaviour.

## Accessibility

- **Container role:** the root `<section>` carries `aria-labelledby` → the
  title's `id`, giving it a native `role="region"` whose accessible name is the
  title. Content is static once mounted — not a live region. No explicit `role`
  attribute is written (a named `<section>` maps to `region` natively, and
  biome's `useSemanticElements` rejects a redundant one).
- **No live region:** no `role="status"` and no live region is ever rendered;
  the root is a static `region`. "Search" is a composed `described` state, not
  a variant or a live-region mode.
- **Title:** the primary accessible name, rendered as a heading-level element
  (`h2` by default; `headingAs` selects `h1`–`h6`) bearing the `id` the root's `aria-labelledby`
  targets.
- **Description:** associated via `aria-describedby` → description `id` when a
  `description` is supplied; omitted from `aria-describedby` when absent.
- **Icon:** always decorative — `aria-hidden="true"` on the wrapping
  `.lq-empty-state-icon` span, regardless of what the supplied node itself
  sets. The glyph conveys no information the title does not.
- **Children placement:** the `children` render as a sibling group after the
  body, never inside the labelling/description text nodes, so an interactive
  control never rides inside the region's accessible name or description.
- **Keyboard map:** none of EmptyState's own. `Tab` moves through the
  `children` only, in source order; `Enter`/`Space` activate the focused action
  (delegated entirely to that action component — the APG Button pattern
  governs it, not EmptyState).
- **Color-only (ADR-0019):** not applicable — EmptyState conveys no state via
  colour. Icon/title/description colours are pure visual hierarchy.
- **Contrast:** follows Apple HIG label-colour pairings (secondary glyph and
  description vs. primary title); per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.
- No dedicated APG pattern governs "empty state" — it is a composition of
  static text (`region`) plus the APG Button pattern for whatever the caller
  places in `children`.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors, never inline `style`.

- **Padding:** `--lq-empty-state-pad` — the single padding token feeding both
  axes of the root container (ADR-0026 `padding_symmetry`), composed from
  `--lq-space-*`. `--lq-empty-state-track-h`/`-thumb-h` are the checker's
  two-axis safety-net tokens (never applied to layout).
- **Gaps:** `--lq-empty-state-gap` (small) — the title→description gap and the
  inter-child gap inside the `children` group; `--lq-empty-state-group-gap`
  (larger) — the gap between the three top-level groups (icon → body →
  children). Both composed from `--lq-space-*` (`light/with-actions--default.png`).
- **Icon:** sized via `--lq-empty-state-icon-size` (composed from
  `--lq-space-*`); coloured `light-dark(var(--lq-color-label-secondary-light),
  var(--lq-color-label-secondary-dark))` so the wrapped `<Icon>`'s
  `currentColor` glyph reads secondary grey in both themes — bookmark, search,
  and wifi.slash all render grey in both schemes (`light/overview--top.png`,
  `dark/with-actions--default.png`).
- **Title:** `--lq-font-size-title2` / `--lq-font-weight-bold` /
  `--lq-color-label-primary-{light,dark}` (near-black in light, near-white in
  dark) — byte-for-byte the tokens `<Text variant="title2" weight="bold"
  color="primary">` would apply.
- **Description:** `--lq-font-size-body` /
  `--lq-color-label-secondary-{light,dark}` (same grey both themes) —
  byte-for-byte `<Text variant="body" color="secondary">`.
- **Text reflow:** the body can shrink within the padded root and is bounded
  to its available inline size. Title and description are bounded to the body;
  inherited `overflow-wrap: anywhere` allows long URLs and unbroken queries to
  wrap without losing their beginning. Ordinary words retain normal wrapping.
  Custom description nodes retain their own display/layout; callers own any
  deliberate fixed-width or scrolling content they place inside that slot.
- **Token-parity case (charter §2 rule 5):** `title`/`description` render
  as native nodes in the fixed component anatomy, using the exact tokens above — no
  `labelProps`/`descriptionProps` seam is exposed; see §Variants.
- **Icons:** `bookmark`, `search`, and `wifi.slash` are self-drawn glyphs in
  `icon.tsx`'s `ICON_GLYPHS` registry (permissively-licensed or self-drawn
  paths — no SF Symbol vectors; licensing note in `icon.tsx`).
- **Children:** EmptyState owns no action-specific tokens. The caller's own
  `<Button>` components carry their own tokens (e.g. `borderedProminent`'s
  systemBlue fill for "Retry", `plain`'s systemBlue label for "Open Settings").
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token referenced here has an `-ic` sibling;
  EmptyState does nothing extra.

No `--lq-glass-*` surface tokens are referenced anywhere in the component —
EmptyState renders no glass material of its own (transparent background; the
diagonal test stripes show straight through in every frame). Any token gap is
closed by adding a semantic token to `@liquidify/tokens` and amending this
section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override. EmptyState
itself carries no component-owned platform delta: typography and label colours
resolve uniformly via `light-dark()`, and it has no interactive hit target of
its own to clamp on touch — any `--lq-hit-target-touch` (44pt) clamp belongs to
whichever action components the caller composes into `children`.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop (EmptyState has none). The
matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the Default story (the `described`,
`search`, and `actionable` compositions rendered together), light + dark, on
Chromium across the five viewport widths; device-emulated `ios`/`ipados`
projects are a v0.1 follow-up (LQ-tbd), consistent with the rest of the
catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the Default
   story (light + dark) is captured on Chromium across the 5 viewport widths as
   full-viewport screenshots, with `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `size_sized_controls_only.py`, `padding_symmetry.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `css_namespaced.py`, `theme_aware_color.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, `forced_colors_a11y.py`,
   `state_baselines.py`, and `mutation_probe.py` all green (EmptyState extends
   `ControlProps`, declares no `material`/`perf`/`size`/`tint`, and is
   registered non-interactive). `glass_required.py`: EmptyState is registered
   in the non-glass presentational exemption registry — it imports no
   `useGlass` at all, and the gate is satisfied by the registry entry, not by
   an inert engine seam.

## Out of scope

- **`variant` / `searchText` props** — the flat prop surface replaces the old
  discriminated `content`/`search` union; a search "no results" screen is
  composed from `title` + `description` + `<Icon name="search" />`, with no
  system-derived copy baked into the component.
- **`actions` prop** — recovery actions are the freeform `children` slot, not a
  named `actions` prop.
- **`size` axis** — non-sizable; `ContentUnavailableView` ships no
  `controlSize` (ADR-0018).
- **`label` node escape hatch** — SwiftUI's raw `label:` ViewBuilder collapses
  to the `title` + `icon` pair; no arbitrary custom label content in v1.
- **Structured `primaryAction`/`secondaryAction` props** — `children` is a
  generic `ReactNode` slot; the caller enforces the prominent-vs-plain
  hierarchy itself by choosing Button variants.
- **Glass material** — EmptyState renders no glass surface of its own;
  `material`/`perf` are not exposed (`ControlProps`, not `PresentationalProps`).
- **`tint`** — not exposed; no `.tint(...)` in the SwiftUI source, and the
  render's accent (Retry's blue) belongs to the caller's own `<Button>` in
  `children`, not to EmptyState.
- **`asChild` / Slot composition** — omitted: EmptyState is a fixed content
  composition (icon/title/description/children), so merging onto an arbitrary
  child is not meaningful (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — moot; EmptyState has no motion to shade
  (ADR-0011).
- **`labelProps` / `descriptionProps`** — token-parity case per charter §2
  rule 5 (see §Variants / §Tokens).

---

**Spec sign-off:** Juan Chavez · 2026-07-11 · LQ-721
