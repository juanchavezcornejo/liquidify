# DisclosureGroup

An always-visible header row that shows or hides a content region below it,
including nested groups. The web analogue of SwiftUI `DisclosureGroup(_
titleKey:, isExpanded:, content:)`.

## Purpose

A disclosure widget: a single tappable header (a label + a trailing chevron
indicator) that toggles the visibility of arbitrary content beneath it.
Unlike `Sheet`/`Alert`/`ContextMenu` (LQ-721's Overlay-backed presentation
surfaces), DisclosureGroup is a plain **inline, interactive control** — no
scrim, no portal, no focus trap; the header is a real `<button>` in normal
document flow and the revealed content simply grows/shrinks the surrounding
layout. It answers the same show/hide question as those surfaces (open vs.
closed) but at document-flow scale rather than overlay scale, which is why
its boolean state follows their **presentation triad** shape
(`expanded`/`defaultExpanded`/`onExpandedChange`, mirroring
`open`/`defaultOpen`/`onOpenChange`) rather than a value-bearing control's
`checked`/`onChange` shape (see Interaction).

Two content states — **collapsed** (content absent from layout) and
**expanded** (content present, following layout pushed down) — plus the
standard `disabled` control state. DisclosureGroup is **non-sizable**
(ADR-0018/0020 — no `.controlSize` axis is exercised in the reference) and,
like `LabeledContent`, renders **no Liquid Glass material of its own by
default**: only the opt-in `translucent` variant carries glass, matching the
demo's "Nested on glass" section where a single top-level group is wrapped in
`.glassEffect(in: .rect(cornerRadius: 20))` while the "Basic" section's rows
sit on the plain background.

Primary render truth: `refs/sim/disclosure-group/{light,dark}/*.png`
(iPhone 17 Pro, iOS 26.5, diagonal background). Naming authority: demo-app
`Sources/Screens/Controls/DisclosureGroupDemo.swift` (read-only, ADR-0027).
No dedicated Apple HIG page exists for `DisclosureGroup` (unlike Progress
Indicators or Sliders); design intent is distilled from the SwiftUI API docs
per ADR-0005, the same posture `LabeledContent`/`Gauge` take.

### Imports and direction

Import the component from its supported subpath for a small standalone consumer:

```tsx
import { DisclosureGroup } from "@liquidify/react/disclosure-group"
```

Import `@liquidify/react/styles.css` once at the application boundary. This
aggregate stylesheet also imports the base tokens and glass styles. The root
`@liquidify/react` export remains supported; subpath savings depend on other
imports in the final consumer, and the aggregate CSS cost is shared.

The default indicator points right when collapsed in LTR, left when collapsed
in RTL, and down when expanded in either direction. Both `icon={null}` and an
omitted icon select this default. Custom icons keep their caller-owned direction
and the existing 0° to 90° rotation. Nested groups and local `dir` overrides
resolve their own state and direction independently.

Initially expanded server-rendered groups hydrate at rest without a roll or
server/client animation-state mismatch. Later changes still animate normally,
including interrupted reopening; reduced motion continues to collapse instantly.

## Anatomy

- **Root** (`.lq-disclosure-group`, `data-variant="plain" | "translucent"`,
  `data-expanded` reflecting the resolved boolean) — one DOM unit per
  `<DisclosureGroup>` instance. A nested `<DisclosureGroup>` supplied inside
  `children` renders its **own** independent root; the parent imposes no
  wrapper indent (see Content, below). `ref?: Ref<HTMLDivElement>` forwards to
  this root `<div>` (charter `docs/api-conventions.md` §4; the DOM target is
  unchanged from the pre-Phase-3 API — only the declared type narrows from the
  inherited bare `HTMLElement`).
- **Header** (`.lq-disclosure-group-header`, `<button type="button"
  aria-expanded aria-controls={hasContent ? contentId : undefined}>`) — the sole interactive element
  and the entire hit target for the row (label + chevron together). Contains,
  leading → trailing:
  - **Label** (`.lq-disclosure-group-label`) — the caller's `label:
    ReactNode`. A `string | number` routes through the shared `TextLabel`
    guard into an internal `Text` styled `variant="headline"`, `weight="bold"`,
    `color="primary"` — the fixed header typography (ADR-0028). Any other
    `ReactNode` (e.g. the caller's own `<Text>`) passes through unwrapped and
    owns its typography. This is the button's accessible name. Per-instance
    restyling of a string/number label uses `labelProps?: LabelProps` (the
    shared `Pick<TextProps, …>` from `shared/text-label`, ADR-0028 rule 2),
    spread last into the header's primary `TextLabel`; a caller-supplied
    `<Text>` node still passes through unwrapped and owns its own axes.
  - **Chevron** (`.lq-disclosure-group-chevron`, a wrapper `<span
    aria-hidden="true">` around the caller's `icon: ReactNode`, defaulting to
    `<Icon name="chevron-right" tint="accent">`) — **the moving element**: the
    wrapper is rotated via CSS `transform: rotate(90deg)` when expanded (so a
    custom `icon` still animates), never swapped for a second glyph. The
    default is the web-conventional icon name, not the SF Symbol dotted name
    (`chevron.right`/`chevron.down` are the source citation only — no Apple SF
    Symbol asset is bundled, per the `Icon` primitive's licensing rule).
- **Content region** (`.lq-disclosure-group-content`, `id={contentId}`) — the
  caller's optional `children`. A childless group mounts no region and omits
  the header's `aria-controls` relationship.
  Mounted while expanded and retained on the same DOM node through an
  animated exit. The region becomes inert and hidden from accessibility as
  soon as collapse is requested, then unmounts when the exit completes. With
  animation disabled or reduced motion, collapse unmounts immediately. Once
  unmounted it contributes no layout or tab stops. Imposes no alignment of its own: children lay out in
  normal block flow, so a leading-aligned column and a plain text node render
  exactly as their own styling dictates (see Out of scope for the one
  reference pixel this deliberately does not reproduce). children role:
  content (the disclosed panel; `label` prop is the header).
- **The glass surface** — conditional, mirroring `LabeledContent`'s posture
  exactly: the **root itself**, not a separate panel, becomes a Liquid Glass
  surface when `variant="translucent"`; `variant="plain"` (default) applies no
  material. `useGlass()` is called on every render (ADR-0012 D3 obligatory
  contract); its props are spread onto the root only when translucent.

Storybook page (`Controls/DisclosureGroup`) — the locked **StorySections**
(drawn from `STORY_SECTION_VOCAB`), each rendered light + dark:

| StorySection | Shows |
|---|---|
| States & Content | The `"Basic"` section verbatim: `"Advanced options"` — controlled (`expanded`/`onExpandedChange`), default expanded, revealing a pair of `<LabeledContent>` toggle rows (`"Reduce Motion"`, `"High Contrast"`); `"Collapsed by default"` — uncontrolled (`defaultExpanded`), default collapsed, revealing a secondary `Text`. |
| Translucent | The `"Nested on glass"` section: a `variant="translucent"` top-level group on a frosted glass panel. |
| Content | The nested-disclosure depth: `"Network"` → `"Wi-Fi"` / `"Cellular"`, two levels deep, each revealing a `<LabeledContent>` row (`"SSID"`→`"Liquid-5G"`, `"Carrier"`→`"Glass Mobile"`) — reusing the existing `<LabeledContent>` component rather than re-implementing a label/value row. |

(`Sizes` is intentionally omitted — no size axis is exercised; DisclosureGroup
is non-sizable, see Sizes below.)

## Variants

`variant?: "plain" | "translucent"`, default `"plain"`. A pure material
switch — anatomy and content resolution are identical in both states, only
the root's glass presence changes (identical axis shape to `LabeledContent`).
This is the disclosure presentation axis, with its Apple analogue documented
per row below (charter §6 rule 3).

| Variant | SwiftUI analogue | Description |
|---|---|---|
| `"plain"` (default) | No modifier applied — the demo's `"Basic"` section rows | No fill, no material; the background shows straight through. `useGlass()` is called (ADR-0012 D3) but its props are never applied. |
| `"translucent"` | `.glassEffect(in: .rect(cornerRadius: 20))` wrapping a group (`"Nested on glass"` section) | The root becomes a Liquid Glass surface — **frosted** material (fixed, not a consumer `material` prop — DisclosureGroup extends `ControlProps`, not `PresentationalProps`, ADR-0023), corner radius `--lq-radius-22` (nearest existing token to the source's 20pt — no `--lq-radius-20` exists in the scale), padding `--lq-space-16`. `useGlass({ material: "frosted", perf: "low" })`'s props are spread onto the root. |

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `DisclosureGroup(_ titleKey:, content:)` (string label) | `label: ReactNode` | Title/header. A `string`/`number` routes through the internal `Text` (`variant="headline"`, `weight="bold"`, `color="primary"`, ADR-0028); any other node passes through unwrapped. Becomes the header button's accessible name. |
| `init(content:, label:)` (custom label view) | `label: ReactNode` | Same prop covers the custom-label case — element labels pass through `TextLabel` unwrapped. |
| `content:` closure (`@ViewBuilder`, may be `EmptyView`) | `children?: ReactNode` | Arbitrary revealed content; supports a nested `<DisclosureGroup>` (no auto-indent — see Anatomy). **Optional** — a childless group is a pure header toggle whose effect is its callbacks; no content region mounts and the header omits `aria-controls`. |
| `isExpanded: Binding<Bool>` (controlled) | `expanded?: boolean` + `onExpandedChange?: (expanded: boolean) => void` | The binding splits into the controlled-state prop + change callback — the presentation triad (ADR-0015), not the value-bearing `checked`/`onChange` shape (see Interaction). No public click-level prop exists (charter §1 rule 5): DisclosureGroup's header button is an internal interactive element, so `onExpandedChange(next)` is the sole semantic callback. |
| bare init (uncontrolled, self-managed) | `defaultExpanded?: boolean` (default `false`) | Uncontrolled seed. SwiftUI's own default is collapsed. |
| `.disabled(_:)` | `disabled?: boolean` | Standard control state; not exercised in the demo, part of the full SwiftUI surface. |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | `labelProps?: LabelProps` | Structured, token-backed typography override seam (ADR-0028) spread last into the header's primary `TextLabel`; a whole `<Text>` node passed as `label` bypasses it and owns its own axes. |
| disclosure-indicator glyph (SF Symbol `chevron.right`) | `icon?: ReactNode` (default `<Icon name="chevron-right" tint="accent" />`) | The header's trailing glyph. Renders inside the rotating `.lq-disclosure-group-chevron` wrapper, so a custom `<Icon>` still animates on expand. Pass your own node to change glyph or colour. |
| `.glassEffect(in: .rect(cornerRadius: 20))` wrapper (`"Nested on glass"`) | `variant?: "plain" \| "translucent"` (default `"plain"`) | The glass panel applies ONLY to the translucent variant — mirrors `LabeledContent`'s `variant="translucent"` convention exactly. |
| `disclosureGroupStyle(_:)` | — | Not mapped for v1 — the demo exercises only the default `AutomaticDisclosureGroupStyle` (see Out of scope). |

## States

| State | Condition | Behaviour |
|---|---|---|
| `collapsed` | `expanded` (resolved) is `false` | Chevron points right (rest orientation); content region unmounted, contributing no layout or tab stops. `aria-expanded="false"`. |
| `expanded` | `expanded` (resolved) is `true` | Chevron rotated 90° (points down); content region mounted, pushing following layout down. `aria-expanded="true"`. |
| `disabled` | `disabled` prop is `true` | Header renders a native `disabled` button — dimmed (`--lq-opacity-muted`), removed from tab order, not activatable; the group's current `collapsed`/`expanded` content freezes at whatever it was. Shape N: the native `disabled` attribute lives on the header `<button>`, mirrored as `data-disabled` on the root (charter §3). |
| `focused` | `:focus-visible` on the header | Visible keyboard focus ring; no visual effect on the chevron/content. |

Full transition matrix: `collapsed → expanded` and `expanded → collapsed` both
fire on (a) a pointer click anywhere in the header row, (b) `Space`, (c)
`Enter` — every path calls `onExpandedChange(next)` and, when uncontrolled,
updates internal state. `disabled` is orthogonal: it may be toggled true/false
independently of the current `collapsed`/`expanded` value and, while true,
suppresses all three activation paths (no state change reaches
`onExpandedChange`). A controlled `expanded` prop overridden by the consumer
between renders is a same-instant `collapsed ⇄ expanded` jump with no
intermediate state — the resolved state is always derived fresh, exactly like
`Sheet`/`Alert`'s `open`. Nested `<DisclosureGroup>` instances transition
fully independently of their parent and of each other (no accordion
coordination — see Accessibility).

## Sizes

**Not sizable.** `DisclosureGroupProps extends ControlProps<HTMLDivElement>`
(ADR-0023) — no `size` axis; geometry is fixed. It does NOT extend
`SizedControlProps` (charter §7). On coarse pointers the header's hit target
clamps up to `--lq-hit-target-touch` (44pt).

## Interaction

- **Controlled: no** value axis in the ADR-0015 `checked`/`onChange` sense —
  DisclosureGroup's boolean is a *presentation* state (content shown/hidden),
  not a form value, so it follows the **overlay suite's presentation triad**
  verbatim (`Sheet`/`Alert`/`ActionSheet`/`ContextMenu`, this same LQ-721
  branch), renamed to the SwiftUI `isExpanded:` vocabulary: `expanded?:
  boolean` (controlled), `defaultExpanded?: boolean` (uncontrolled seed,
  default `false`), `onExpandedChange?: (expanded: boolean) => void`. Passing
  `expanded` switches to controlled mode; otherwise `defaultExpanded` seeds
  internal state. `onExpandedChange` always fires with the next boolean on
  every toggle path. (The `controlled_props` checker's `value`/`checked` +
  `onChange` contract is Toggle/Slider/Picker's value-bearing shape and
  intentionally does not apply here — see Acceptance criteria.)
- **Pointer:** a click anywhere in the header row (label + chevron together)
  toggles `expanded`.
- **No click-level prop:** the header `<button>`'s interactive element is
  internal — DisclosureGroup exposes no click-level prop (charter §1 rule 5).
  Its only semantic callback is `onExpandedChange(next)`, which fires on every
  activation (pointer + `Space`/`Enter`). Internal `onClick` wiring on the
  header stays an implementation detail.
- **Keyboard:** `Tab` focuses the header button; `Space` **and** `Enter`
  toggle expansion (WAI-ARIA Disclosure pattern); arrow keys do nothing — this
  is a disclosure, not an accordion or tree, so there is no roving tabindex
  across sibling groups.
  Nested groups are independently focusable buttons reached in DOM order.
- **Drag:** none.
- **Nesting:** a `<DisclosureGroup>` inside `children` toggles independently
  of its parent — expanding/collapsing a parent mounts/unmounts the nested
  group's own header at its *current* expanded/collapsed value; it does not
  reset. No group ever force-closes a sibling (disclosure, not accordion).
- **Motion:** expanding rotates the chevron 90° and mounts the content, which
  pushes following layout down; collapsing reverses both, and the layout
  reflows up as the content unmounts. When `variant="translucent"`, the glass
  panel resizes to fit its content along with the reflow. `prefers-reduced-
  motion: reduce` collapses both directions to an instant show/hide — no
  chevron tween, no slide/fade — matching every other component's reduced-
  motion posture in this catalog (Sheet, Alert). `animated?: boolean` (default
  `true`) suppresses the roll AND its deferred unmount per-instance —
  `animated={false}` shows/hides `children` instantly, exactly like reduced
  motion, regardless of the OS setting; under `prefers-reduced-motion: reduce`
  the component never animates regardless of `animated`. Load-bearing for
  DatePicker's month/year wheel disclosure, which must not animate.

## Accessibility

WAI-ARIA **Disclosure (Show/Hide)** pattern
(`w3.org/WAI/ARIA/apg/patterns/disclosure/`) — this is a disclosure, not an
accordion: sibling groups (including nested ones) are independent, with no
single-open coordination and no roving tabindex (ADR-0017).

- **Role / element:** the header is a native `<button type="button">`.
- **`aria-expanded`:** `"true"` when expanded, `"false"` when collapsed, on
  the header button (APG disclosure required state).
- **`aria-controls`:** a children-bearing header references the content
  region's `id`. A permanently childless callback toggle omits this relationship
  while retaining `aria-expanded` and its callbacks. Use a Button when the
  operation does not represent expanded state.
- **Accessible name:** the string `label` names the button directly (its text
  content); a custom-node `label` supplies the name via its own visible text.
- **Keyboard map:** `Tab` moves focus to the header button; `Space` and
  `Enter` both toggle; arrow keys are not handled (disclosure, not
  accordion/tree).
- **Focus order:** header button → (when expanded) the content's own
  focusables in source order → next sibling. Collapsed content is unmounted,
  so its descendants are never tab stops.
- **Colour-independence (ADR-0019):** expanded vs. collapsed is conveyed by
  chevron orientation + `aria-expanded` + presence/absence of the content
  region — never by colour alone (the chevron's accent tint and the label's
  primary colour are both constant across the two states).
- **Focus ring:** `.lq-disclosure-group-header:focus-visible` joins the shared
  LIBRARY FOCUS RING block (single source of truth, parity with
  `.lq-button`/`.lq-picker-trigger`) — a token-driven `outline`, WCAG 2.2
  SC 2.4.13.
- **Disabled:** native `disabled` on the header button — removed from tab
  order, not focusable, `data-disabled` styling hook.
- **Hit target:** the whole header row is the tap target, clamped to
  `--lq-hit-target-touch` (44pt) on coarse pointers.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning,
  never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via `data-variant` /
`data-expanded` attribute selectors, never inline `style`.

### Spacing / geometry

- `--lq-disclosure-group-pad` — the single padding token feeding both axes of
  the header row (ADR-0026), composed from `--lq-space-*`. Like
  `LabeledContent`, DisclosureGroup has no thumb-in-track geometry (its moving
  element is a rotating chevron, not a sliding thumb), so the checker's
  two-axis contract is satisfied via the same vestigial-anchor pattern:
  - `--lq-disclosure-group-track-h` — vestigial checker anchor (never applied
    to layout).
  - `--lq-disclosure-group-thumb-h` — vestigial: `track-h − 2·pad` (checker
    reads it; never applied).
  - `--lq-disclosure-group-hpad` — pure alias of `pad` (the horizontal inset
    the header row's own padding actually uses).
- `--lq-disclosure-group-gap` — the label↔chevron gap inside the header row.
- Content region carries no component-owned padding of its own; it sizes to
  `children` (matching SwiftUI, where the content view controls its own
  insets).

### Focus

- `.lq-disclosure-group-header:focus-visible` joins the shared LIBRARY FOCUS
  RING selector list (single source of truth) —
  `outline: var(--lq-space-2) solid var(--lq-focus-ring-color,
  var(--lq-color-accent))` at `outline-offset: var(--lq-space-2)`, WCAG 2.2
  SC 2.4.13. DisclosureGroup has no `tint` axis, so `--lq-focus-ring-color` is
  unset and the ring always resolves to `--lq-color-accent`.

### Colour

- **Label:** `--lq-color-label-primary` via the internal `Text color="primary"`
  (headline/bold) — inverts black↔white light/dark. (A caller who passes their
  own `<Text>` owns its colour.) A `labelProps` override composes over this
  default (e.g. `color="secondary"` swaps the token), spread last so an
  explicit value wins.
- **Chevron:** `--lq-color-accent` (system blue by default) via the default
  `<Icon tint="accent">` — follows the app's system accent. The wrapper's own
  `--lq-color-label-primary` `color` is only the currentColor fallback for an
  untinted custom `icon`.
- **`-ic` increased contrast** (ADR-0019) is colour-only and automatic via the
  token cascade; the component references only base tokens.

### Motion

- Chevron rotation and the content **roll** run on the same
  `--lq-duration-standard` / `--lq-easing-standard`, so the glyph and the reveal
  move as one. The roll is a grid-row `0fr↔1fr` animation (height-agnostic, no
  measured max-height) with the inner wrapper clipping overflow; roll-IN plays
  on the expand, roll-OUT keeps the region mounted (`forwards`) and unmounts on
  its `animationend`. The roll is gated on a `data-animate` latch that is absent
  on the initial render, so a `defaultExpanded` group (and SSR/hydration)
  renders at its resting height with **no roll on load** — the animation appears
  only after a real toggle. Only a children-bearing group rolls.
  `prefers-reduced-motion: reduce` collapses both to an instant show/hide (and
  the JS skips the deferred unmount, so collapse is immediate). `animated=
  {false}` collapses both directions to the same instant show/hide
  per-instance, independent of the OS reduced-motion setting (see
  ## Interaction).

### Glass (`translucent` variant only)

- `--lq-radius-22` — the root's corner radius (nearest token to the source's
  `.rect(cornerRadius: 20)`; no `--lq-radius-20` exists in the scale, same
  reuse `LabeledContent`/`Sheet` make).
- `--lq-space-16` — the root's inner padding when translucent, matching the
  demo's `.padding(16)`.
- The full `--lq-glass-*` engine surface (blur, specular highlight, edge
  refraction) reached via `useGlass({ material: "frosted", perf: "low" })`'s
  spread props — frosted whitish translucent fill + top-left specular sheen in
  light, dark frosted fill + faint top rim-light in dark, per
  `refs/sim/disclosure-group/{light,dark}/05-*.png`. `perf: "low"` matches the
  component's lack of continuous motion (no edge-lensing needed for a panel
  that only resizes discretely on expand/collapse).
- In `variant="plain"`, `useGlass()` is still called (ADR-0012 D3 obligatory
  contract) but its returned props are never applied.

Any token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt
touch clamp on the header is the iOS override; both light and dark schemes
are required). The rotating-chevron indicator (not a macOS-style disclosure
triangle) is the fidelity target on every platform for v1 — see Out of scope.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the `States & Content` StorySection
(light + dark) on Chromium across the five viewport widths as full-viewport
screenshots. `Translucent` / `Content` StorySection coverage and
device-emulated `ios`/`ipados` projects are a v0.1 follow-up (LQ-tbd),
consistent with the rest of the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   `States & Content` StorySection (light + dark) is captured on Chromium
   across the 5 viewport widths, `maxDiffPixelRatio` ≤ 0.005. Full
   StorySection coverage (`Translucent`, `Content`) is the v0.1 follow-up
   (LQ-tbd).
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. A unit test asserts the header button carries `aria-expanded` reflecting
   the resolved state and, when children are supplied, `aria-controls` referencing the content region's
   `id`, and that the content region is absent from the DOM when collapsed.
6. A unit test exercises both the controlled path (`expanded` +
   `onExpandedChange`, no internal state change when the consumer does not
   re-render with the new value) and the uncontrolled path (`defaultExpanded`
   seeds internal state, toggles on activation, `onExpandedChange` still
   fires).
7. A unit test asserts `variant="translucent"` applies `lq-glass` +
   `--lq-radius-22`; `variant` omitted or `"plain"` applies neither.
8. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `padding_symmetry.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `css_namespaced.py`, `theme_aware_color.py`, `tsdoc_presence.py`,
   `tsdoc_syntax.py`, and `mutation_probe.py` are all green. `controlled_props.py`
   is a deliberate no-op here: the spec omits the value-control marker
   (ADR-0015) because that checker's contract is the value-bearing
   `value`/`checked` + `onChange` shape (Toggle, Slider, Picker), not the
   `expanded`/`defaultExpanded`/`onExpandedChange` presentation triad this
   component exposes (identical posture to `Sheet`/`Alert`/`ContextMenu`,
   which also omit the marker for the same reason).
9. Phase 3 migration (charter `docs/api-conventions.md`): (a) the header
   carries a token-driven `:focus-visible` ring via the shared LIBRARY FOCUS
   RING block; (b) `onClick` is not a public prop; (c) `labelProps` overrides
   the header label typography; (d) `ref` is typed `Ref<HTMLDivElement>` and
   attaches to the root `<div>` in a real fixture; (e) `animated={false}` and
   reduced-motion instant-show/hide are both covered by unit tests.

## Out of scope

- **`disclosureGroupStyle(_:)` / custom style plumbing** — not exercised in
  the demo (default `AutomaticDisclosureGroupStyle` only); no style-swap axis
  ships in v1.
- **macOS disclosure triangle** — iOS/iPadOS/macOS all render the same
  rotating chevron for v1; a native macOS triangle indicator is a platform
  style-swap deferred alongside `disclosureGroupStyle`.
- **Per-level nesting indent** — nested `<DisclosureGroup>` content shares its
  parent's leading edge (fidelity to the reference's flat, non-stair-step
  render); a consumer wanting visual nesting depth applies their own padding
  inside `children`.
- **Bare-child centering artifact** — the reference's `"Collapsed by default"`
  row happens to render its single `Text` child horizontally centered (a
  SwiftUI `VStack` default-alignment quirk, not a deliberate design choice).
  The React content region imposes no alignment (plain block flow, effectively
  leading-aligned by the platform default), so this specific pixel is not
  reproduced; `"Advanced options"`'s leading-aligned content (the actually
  representative case) is matched exactly.
- **Single-open / accordion coordination** — sibling and nested groups are
  always independent; a coordinating "only one open at a time" behaviour is a
  separate `Accordion` composition, not a `DisclosureGroup` prop.
- **Keyboard arrow navigation across groups** — this is the WAI-ARIA
  Disclosure pattern, not Tree/Accordion; no roving tabindex.
- **Consumer-selectable `material` / `perf`** — `DisclosureGroupProps extends
  ControlProps` (ADR-0023); the translucent variant's material is fixed to
  `"frosted"`, not a consumer-tunable prop, mirroring `LabeledContent`.
- **`tint`** — not exposed; no `.tint(...)` in the SwiftUI source or demo.
  `DisclosureGroupProps extends ControlProps`, not `TintableControlProps`.
- **`size` axis** — non-sizable; no `.controlSize` reference render exists
  (ADR-0018).
- **`asChild` / Slot composition** — omitted: the header/content two-slot
  anatomy has no single mergeable root semantics beyond that pairing
  (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011); the chevron rotation is a
  plain CSS transform, no shader.

---

**Spec sign-off:** Juan Chavez · 2026-07-07 · LQ-721
