# Segmented

A single-select segmented control rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Picker(…).pickerStyle(.segmented)` /
`UISegmentedControl`.

## Purpose

A horizontal track of 2–N mutually-exclusive segments where exactly one is
selected — the canonical glass segmented picker. The track reads as a neutral
translucent grey rounded-rect; a glass "indicator" pill sits behind the
selected segment and **glides** to a new segment when the selection changes.
The signature behaviour is the liquid-lens indicator: on selection the opaque
pill lifts off the track into a translucent, velocity-stretched glass form that
elongates along the travel axis at peak slide speed (~1.8×), then settles
opaque on the destination — the selection is read by indicator **position** +
label **weight**, never by colour alone.

Unlike Toggle (which floods a saturated accent) the selected indicator is the
**neutral glass coat itself**, not a saturated accent, per HIG. Segmented
reuses the `data-tint` CSS axis Toggle established: the `tint` prop recolours
only the focus ring (the indicator stays neutral glass). Like Slider, Segmented
keeps the `LiquidComponentProps` default `tint="accent"` (= system blue).

## Anatomy

DOM root is a `<div role="radiogroup">` with a required accessible name
(`aria-label` / `aria-labelledby`; it renders no group text of its own). The
root *is* the track and the `useGlass` surface (`material="clear"`, so the glass
pill reads through). It carries `data-state` (idle / dragging), `data-disabled`,
`data-size`, and `data-tint`. The track is a CSS grid of equal-width columns
(`grid-template-columns: repeat(N, 1fr)`) — equal-width segments, no hairline
dividers (the inset pill alone implies separation, confirmed from the reference
frames). The component forwards a `ref` to the root.

Inside the track:

1. **Indicator pill** — one `GlassPrimitive material="clear" perf="high"
   shape="pill"` wrapping one `aria-hidden` opaque "coat" whose opacity is
   `calc(1 - var(--lq-lens-progress))`, so the pill reads solid at rest and
   reveals the glass mid-glide (identical to the Toggle/Slider coat). It is
   `position: absolute`, sized to one segment, inset a few `--lq-space-*` from
   the track edge, and moved by `transform: translateX(var(--lq-lens-x))
   scaleX(var(--lq-lens-stretch, 1))`.
2. **Segments** — one focusable element per item, each `role="radio"` +
   `aria-checked`, carrying the `label` (text or icon), sitting above the pill.
   Selected label is `--lq-color-label-primary` weight 600; unselected is
   `--lq-color-label-secondary` weight 400.

The lens is bound to the **indicator** (the lab binding — the pill is the only
moving element; no second element needs `--lq-lens-x`). The selected **index**
is derived from the resolved `value` for the lens geometry
(`moveTo(index * segWidth)`), the `value` string is the public API. Segment
geometry (`segWidth`) is measured live off `getBoundingClientRect`, so px is
never re-encoded in JS and the pill follows `data-size` + container width.

Storybook page (the existing `Controls/Segmented` page is the visual base) —
these are the locked **StorySections**, each rendered light + dark:

| StorySection  | Shows                                                          |
|---------------|----------------------------------------------------------------|
| Counts        | 2-seg (On/Off), 3-seg (Day/Week/Month), 5-seg (1–5).           |
| Icons         | icon-only segments (list / grid / rows) — the icon variant.    |
| States        | enabled and disabled (whole-control dimmed) side by side.      |
| Sizes         | `small` and `regular`, to verify track/pill/label geometry.    |
| Tint palette  | the focus ring across the system-colour `tint` set.            |

## Variants

Segmented has two variants on one axis — segment **content**:

| Variant   | Trigger                       | Behaviour                            |
|-----------|-------------------------------|--------------------------------------|
| `text`    | `label` is text              | Standard text segments (default).    |
| `icon`    | `label` is an icon node      | Icon-only segments; same geometry.   |

Both are equal-width and share every other axis; content is the only
difference. The shared `material` axis (`frosted · regular · clear`) is
inherited from `LiquidComponentProps`, but the indicator pill is fixed to
`material="clear"` so its glass reads through the coat. The accent colour is the
orthogonal `tint` axis (see Tokens), which recolours only the focus ring — not a
variant. There are **no** hairline dividers (out of scope) and no multi-select.

## States

| State        | Behaviour                                                       |
|--------------|----------------------------------------------------------------|
| `idle`       | Opaque pill on the selected segment; track neutral grey. `data-state="idle"`. |
| `dragging`   | Active pill lifts to the translucent, velocity-stretched glass (`grab`); coat fades; follows the pointer. `data-state="dragging"`. |
| `focused`    | `:focus-visible` ring on the roving segment; visible only on keyboard. |
| `disabled`   | Whole control dimmed; `aria-disabled`; `pointer-events: none`; removed from tab order (`data-disabled`). |

Per-segment `disabled` greys that segment, sets `aria-disabled` on it, and makes
it ignore taps and be skipped by keyboard navigation. State is derived from the
resolved `value` (controlled or internal), the `disabled` prop
(`data-disabled` + `aria-disabled`), and runtime (`:focus-visible`, the
in-flight lens drives `data-state`). The selection is conveyed by indicator
**position** + label **weight** (600 vs 400) + the indicator itself, not colour
alone (ADR-0019).

## Sizes

`export type SegmentedSize = Extract<Size, "small" | "regular">`, default
`regular`. Geometry resolves via `data-size` attribute selectors in CSS off the
shared `--lq-space-*` / `--lq-radius-*` scale — never inline px.

| Size      | Track                       | Notes                              |
|-----------|-----------------------------|------------------------------------|
| `small`   | compact (shorter, lighter)  | Toolbars / dense list rows.        |
| `regular` | iOS standard (~28–32pt)     | Default; the standard control.     |

`mini` / `large` / `xlarge` are intentionally excluded — Apple ships
essentially one segmented size (ADR-0018). On coarse pointers each segment's hit
target clamps up to `--lq-hit-target-touch` (44pt) via `(pointer: coarse) and
(hover: none)`, so `small` never falls below the touch floor.

## Interaction

- **controlled: yes.** VALUE-bearing controlled triad (ADR-0015): string
  `value` (controlled), `defaultValue` (uncontrolled seed, default
  `items[0].value`), `onChange(next: string)`. Passing `value` switches to
  controlled; otherwise `defaultValue ?? items[0].value` seeds internal state.
  `onChange` always fires with the next selected item's `value`.
- **Value model:** `items: SegmentedItem[]` where `SegmentedItem = { value:
  string; label: ReactNode; disabled?: boolean }` (2..N segments, equal width).
  The resolved value maps to a selected **index**
  (`items.findIndex(i => i.value === resolved)`) used only for the lens geometry
  (`moveTo(index * segWidth)`); the public surface is always the string value.
- **Tap a segment** → select it: `grab()`, then after ~90ms inflate-in-place
  `moveTo(index * segWidth)` + `release()` → the pill glides and
  velocity-stretches to the target and lands opaque; `onChange(value)`. A tap on
  a `disabled` segment is ignored.
- **Drag the active pill** (iOS semantics — a drag begins only when the
  pointer-down is on/near the active segment): `setPointerCapture` + `grab()`;
  past a ~4px deadzone `moveTo(x, { follow: true })` so the pill tracks the
  finger; on up `select(round(x / segWidth))`. A press on a *non-active* segment
  is a tap-select, not a drag.
- **Keyboard** (ARIA-APG radiogroup, ADR-0017): `←`/`↑` previous, `→`/`↓` next —
  each move **changes selection and animates the glide** (APG radio: arrows move
  and select); `Home` → first, `End` → last. Disabled segments are skipped.
  Recommend NO wrap — clamp at the ends. Each keypress `preventDefault`s,
  commits the value, and `lens.moveTo(index * segWidth)` (spring, no `follow`).
- **Roving tabindex:** exactly one segment is tab-stoppable — `tabIndex={0}` on
  the selected segment, `tabIndex={-1}` on the rest; `Tab` enters/leaves the
  group as a single stop.
- **Touch:** 44pt minimum hit target per segment.
- **Disabled (whole control):** `aria-disabled`, not focusable
  (`tabIndex={-1}`), `pointer-events: none`.
- **Motion:** reuse the lab `useLiquidLens` indicator (`shape: "pill"`) verbatim,
  **tuned to the reference**: velocity-coupled stretch to ~1.8× (the lab default
  `stretchMax≈1.45` is too low for the captured motion); glide ≈ 450–500ms
  spring with a slight overshoot and **no bounce** (response ≈ spring(stiffness
  ≈260, damping ≈26, mass ≈1)); the indicator frosts/translucent mid-glide
  (velocity-floored `--lq-lens-progress`) and settles opaque on arrival. Keep the
  lab's drag-the-active-pill gesture. No JS layout animation — geometry is pure
  CSS off `--lq-lens-x` / `--lq-lens-progress` / `--lq-lens-stretch`.
  `prefers-reduced-motion: reduce` is honoured by the engine idle mode (snap, no
  glide/stretch); no component work.

## Accessibility

- **WAI-ARIA radiogroup pattern (not tablist):** Segmented is a *value-select*
  control with no associated view panels — selecting a segment changes a value,
  it does not switch a visible `tabpanel`; APG `tab`/`tablist` is correct only
  when each tab controls a panel via `aria-controls`. The root is
  `<div role="radiogroup">`; each segment is `role="radio"` +
  `aria-checked={selected}` (ADR-0017). A future panel-wiring consumer is served
  by a separate `Tabs` component — out of scope here.
- **Accessible name** is required — supply `aria-label` or `aria-labelledby` on
  the root; the control renders no group text of its own.
- **Roving tabindex:** exactly one segment is tabbable (`tabIndex={0}` on the
  selected, `tabIndex={-1}` on the rest); `Tab` is one stop into/out of the
  group; `←/→/↑/↓` move focus AND selection within the group; `Home` → first,
  `End` → last (APG radio: arrows both move and select). `disabled` segments are
  skipped.
- **Keyboard** matches the APG radio pattern (see Interaction).
- **Disabled:** whole-control disable uses `aria-disabled` + a `data-disabled`
  styling hook + `pointer-events: none`, and removes the group from tab order
  (`tabIndex={-1}`). Per-segment disable sets `aria-disabled` on that segment.
- **Color-only** (ADR-0019): the selection is conveyed by indicator *position* +
  label *weight* (600 vs 400) + the indicator pill — never colour alone,
  satisfied by construction. The `-ic` increased-contrast palette is automatic
  via the token cascade (`data-glass-contrast`); the component references only
  base tokens — no engine demotion.
- **Focus ring** meets WCAG 2.2 SC 2.4.13 on `:focus-visible` of the focused
  (roving) segment as the two-stop box-shadow stack: a 2px halo of
  `--lq-color-bg-primary` immediately around the segment, then a 2px ring of
  `--lq-color-accent` outside it. The accent ring follows the `tint` axis.
- **Contrast** (system-colour pairings) follows Apple HIG; per ADR-0005 the e2e
  axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning,
  never a failure. Use the shared helper, not `AxeBuilder` directly.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (the lab source's `42px` / `15px` / hard-coded greys are
tokenised). Resolution is via `data-*` attribute selectors in the component CSS,
not inline `style` (only the engine's lens custom-prop carve-out via
`GlassPrimitive` is allowed inline).

- **Track background:** neutral translucent systemFill grey — `light-dark(
  var(--lq-color-system-gray-5-default-light),
  var(--lq-color-system-gray-4-default-dark))` (≈ `#E8E8EB` light / `#202022`
  dark). Radius `--lq-radius-pill`.
- **Selected indicator (glass pill):** `GlassPrimitive material="clear"`; the
  rest coat is white (light) / translucent grey glass (dark) =
  `light-dark(var(--lq-color-bg-primary), …translucent-grey…)` +
  `--lq-shadow-ambient-1`, opacity `calc(1 - var(--lq-lens-progress))`. The
  indicator is the **neutral glass coat itself**, not a saturated accent (HIG) —
  it stays neutral even when `tint` is set.
- **Selected label:** `--lq-color-label-primary` (light-dark, `#000` / `#FFF`),
  **weight 600** — the primary non-colour distinguishing cue.
- **Unselected label:** `--lq-color-label-secondary` (light-dark, ≈ `#8E8E93`),
  **weight 400**.
- **Tint:** `data-tint` recolours **only the focus ring** (the indicator stays
  neutral glass). Default `accent` (= system blue). Reuse Slider's `[data-tint]`
  block verbatim (`accent`/`gray` → `--lq-color-accent`; named tints →
  `light-dark(var(--lq-color-system-<tint>-default-light,
  var(--lq-color-accent)), var(--lq-color-system-<tint>-default-dark,
  var(--lq-color-accent)))`).
- **Geometry:** component-local `--lq-segmented-*` custom props keyed by
  `data-size` (track-h, pill inset, label size), composed from `--lq-space-*` /
  `--lq-radius-*`; `--lq-hit-target-touch` (44pt clamp).
- **Motion:** the lens custom props (`--lq-lens-progress`, `--lq-lens-x`,
  `--lq-lens-stretch`) are owned/written by the glass engine (`useLiquidLens`);
  CSS only consumes them.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling (`system-gray-ic-*`,
  `label-secondary-ic`, …) and the component does nothing. The selection cue is
  position + weight + indicator, never colour alone.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through `useGlass()`; Segmented never references glass tokens directly. Any token
gap is closed by adding a semantic token to `@liquidify/tokens` and amending this
section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the iOS
proportions and 44pt touch clamp are the iOS overrides; both light and dark
schemes are required).

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT the `Sizes` prop. The
component renders at its `data-size` geometry inside each viewport; the matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default-regular 3-segment control
(rest, light + dark) across the five viewports on Chromium per scheme;
device-emulated `ios`/`ipados` projects and size×tint×count parametrisation are
a v0.1 follow-up (LQ-tbd), consistent with Toggle/Slider.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-regular 3-segment control (rest, light + dark) is captured on
   Chromium across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. Full (platform × size × tint × count) matrix
   coverage is the v0.1 follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `no_default_export.py`, `no_raw_css_units.py`, `tsdoc_presence.py`,
   `tsdoc_syntax.py`, and `mutation_probe.py` all green.

## Out of scope

- **Hairline dividers** — the inset glass pill alone implies separation
  (confirmed from the reference frames); no drawn separators in v1.
- **Multi-select** — Segmented is single-select (one `aria-checked` radio at a
  time); a multi-select control is a separate sibling spec.
- **`role="tablist"` / panels** — Segmented is panel-less value-select
  (`radiogroup`); panel-wiring (`tab`/`tabpanel` + `aria-controls`) belongs to a
  separate `Tabs` component.
- **Momentum / free-drag beyond the active pill** — only the active pill is
  draggable (iOS semantics); no inertial scrubbing past it.
- **Vertical orientation** — horizontal-only for v1; vertical is deferred.
- **`asChild` / Slot composition** — omitted: the control is fixed internal
  elements with engine-driven motion, so merging onto an arbitrary child is not
  meaningful (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011); the lens glide/stretch is the
  engine's custom-property motion, no shader.

---

**Spec sign-off:** Juan Chavez · 2026-06-14 · LQ-712
