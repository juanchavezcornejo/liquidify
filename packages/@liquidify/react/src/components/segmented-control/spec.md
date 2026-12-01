# SegmentedControl

A single-select segmented control rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Picker(…).pickerStyle(.segmented)` /
`UISegmentedControl`.

## Purpose

A horizontal track of 2–N mutually-exclusive segments where exactly one is
selected — the canonical glass segmented picker. The track reads as a **dark,
notably translucent** rounded-rect container (more see-through than a solid
fill — the striped backdrop shows through it in the reference); a **lighter
translucent grey glass** indicator pill sits behind the selected segment and
**glides** to a new segment when the selection changes. The indicator is glass,
not an opaque slab — it lifts the selected segment slightly off the dark track.

The signature behaviour is the liquid-lens indicator: on selection the resting
pill lifts off the track and **grows into a glassy magnifier lens** — the same
magnification box and feel as the Toggle / Slider thumb — that glides along the
travel axis and shows a chromatic edge mid-flight (the "magnifier moving" frames),
then settles back to the resting pill on the destination. The selection is read
by indicator **position** (the glass pill) + label colour, never by colour alone
— the pill position is the non-colour cue (ADR-0019).

Unlike Toggle (which floods a saturated accent), the selected indicator is the
**neutral glass coat itself** — SegmentedControl has **no tint axis at all**. There is
no saturated accent and no recoloured focus ring colour to choose; the indicator
is always neutral glass per HIG.

## Anatomy

DOM root is a `<div role="radiogroup">` with a required accessible name
(`aria-label` / `aria-labelledby`; it renders no group text of its own). The
root *is* the track and the `useGlass` surface — it follows the ambient
`<Material>` (material) and `<Backdrop>` (perf) like Button, exposing no
`material` / `perf` prop. Only the indicator pill is fixed to `material="clear"`.
It carries `data-state` (idle / dragging), `data-disabled`,
`data-size`, `data-count`, and `data-distribution` (`"fill"` — the default — fills the
container; `"fit"` hugs the content). There is **no `data-tint`** —
SegmentedControl has no tint axis. The track is a CSS grid of equal-width columns
(`grid-auto-columns: 1fr`) — equal-width segments, no hairline
dividers (the inset pill alone implies separation, confirmed from the reference
frames). The default `data-distribution="fill"` is a block-level grid (`display: grid`)
that fills the parent; `data-distribution="fit"` is an inline-level grid
(`display: inline-grid`) that hugs its content. The component forwards a `ref` to
the root — typed `Ref<HTMLDivElement>` (`SegmentedControlProps extends
SizedControlProps<HTMLDivElement>`, charter §4 rule 1), the `role="radiogroup"`
`<div>`.

**children role: `items`** — SegmentedControl's `children` is the collection of
segments: only `SegmentedControl.Item` children are read (via `Children.toArray`
filtering to `type === SegmentedControl.Item`). Any non-`Item` node (a `Fragment`,
a wrapper component, stray text) is a **dev-mode `console.error`** and is filtered
in production so a shipped app degrades rather than crashes (charter §8 `items`
role). Each `SegmentedControl.Item`'s own **children role: `label`** — the visible
segment content (text or an icon node). Segment identity is the `Item`'s required
`value` (the collection identity, resolved through the shared `shared/collection`
contract — never the label), so duplicate visible **labels** are supported while
duplicate `value`s are a dev-mode error (first wins in production).

Inside the track:

1. **Indicator pill** — one `GlassPrimitive material="clear" perf="high"
   shape="pill"` wrapping one `aria-hidden` opaque "coat" whose opacity is
   `calc(1 - var(--lq-lens-progress))`, so the pill reads as a solid translucent
   grey glass slab at rest and reveals the magnifier lens mid-glide (identical
   coat mechanism to the Toggle/Slider thumb). It is `position: absolute`, sized
   to one segment, inset a few `--lq-space-*` from the track edge, and moved by
   `transform: translateX(var(--lq-lens-x))` with both axes scaled below 1 off the
   velocity signal `--lq-lens-stretch` — `scaleX`/`scaleY` =
   `calc(1 − (var(--lq-lens-stretch, 1) − 1) × --lq-segmented-control-contract)` —
   a subtle velocity-coupled CONTRACTION (the pill pulls in on both axes while it
   glides and snaps back to 1×1 on landing, never widening past its segment),
   while its box grows toward the magnifier dimensions as `--lq-lens-progress`
   rises (see Tokens · Motion).
2. **Segments** — one focusable element per item, each `role="radio"` +
   `aria-checked`, carrying the `label` (text or icon), sitting above the pill.
   Selected label is `--lq-color-label-primary`; unselected is
   `--lq-color-label-secondary`. Both render at the same weight (no bold step) —
   the indicator pill position carries the selection.

The lens is bound to the **indicator** (the lab binding — the pill is the only
moving element; no second element needs `--lq-lens-x`). The selected **index**
is derived from the resolved `value` for the lens geometry
(`moveTo(index * segWidth)`), the `value` string is the public API. Segment
geometry (`segWidth`) is measured live off `getBoundingClientRect`, so px is
never re-encoded in JS and the pill follows `data-size` + container width.

Storybook page (the existing `Controls/SegmentedControl` page is the visual base) —
these are the locked **StorySections**, each rendered light + dark. The
black-background "fill" section is removed; **States** leads:

| StorySection      | Shows                                                          |
|-------------------|----------------------------------------------------------------|
| States & Content  | rest and disabled (whole-control dimmed, greyed like Toggle/Slider) side by side. |
| Counts            | 2-seg (On/Off), 3-seg (Day/Week/Month), 5-seg (1–5).           |
| Styles            | text segments vs icon-only segments (list / grid / rows).      |
| Sizes             | all five — `mini · small · regular · large · xlarge` — to verify the box scales while the label font-size stays constant. |
| Controlled        | a live, controlled control — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed value. |

There is **no Tint palette section** — SegmentedControl has no tint axis.

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Linked member contracts are derived from the actual exported callables, including overloads and native ref types.

## Variants

SegmentedControl has two variants on one axis — segment **content**:

| Variant   | Trigger                       | Behaviour                            |
|-----------|-------------------------------|--------------------------------------|
| `text`    | `label` is text              | Standard text segments (default).    |
| `icon`    | `label` is an icon node      | Icon-only segments; same geometry.   |

Both are equal-width and share every other axis; content is the only
difference. The shared `material` axis is **not** exposed as a prop (ADR-0016) —
the track follows the ambient `<Material>` / `<Backdrop>` like Button, while the
indicator pill is fixed to `material="clear"` so its glass reads through the
coat. There is **no `tint` axis** (owner change):
the indicator is always neutral glass, so there is no accent to recolour and no
tint variant. There are **no** hairline dividers (out of scope) and no
multi-select.

A **text** segment label is rendered through the `Text` primitive
(`variant="body"`, `color="inherit"`) so it adopts the segment's own colour —
system-gray-1 when unselected, primary when selected — which the
`.lq-segmented-control-label` class still owns; `Text` takes over only
font-size / line-height (ADR-0028). An **icon** segment passes through the
`TextLabel` guard unwrapped, so it stays a direct `> svg` child and keeps the
icon-size rule. A per-instance `labelProps` (`Pick<TextProps, …>`, token-backed
axes only) forwards to the segment `Text`; spread last, so an explicit value
wins. Applies only to text segments.

### SwiftUI → React prop map

The public surface mapped to its SwiftUI / Apple source (charter §6 rule 3,
audit §11):

| React prop | SwiftUI / Apple source | Default | Controlled role | Notes |
|---|---|---|---|---|
| `value` | `Picker(selection:)` get | — | controlled selection | string identity |
| `defaultValue` | `@State` initial selection | first `.Item`'s `value` | uncontrolled seed | web-only idiom (ADR-0015) |
| `onChange` | `Picker(selection:)` set | — | change callback (both modes) | `(next: string) => void` |
| `children` (`.Item`) | `content:` `ForEach { … .tag(_:) }` | — | — | children role: `items` |
| `.Item.value` | `.tag(_:)` | — | identity | required, unique |
| `.Item.disabled` | `.disabled(_:)` on the tagged view | `false` | — | per-segment skip |
| `.Item.children` | the `Text`/`Image` label view | — | — | children role: `label` |
| `disabled` | `.disabled(_:)` on the `Picker` | `false` | — | Shape W (§3): `aria-disabled` + `data-disabled` |
| `size` | `.controlSize(_:)` (`ControlSize`) | `regular` | — | full 5-step (toolbar-density, §7) |
| `distribution` | AppKit `NSSegmentedControl.Distribution` (`.fill`/`.fit`) | `fill` | — | no SwiftUI analogue; Apple-API pedigree (§5) |
| `labelProps` | label-view modifiers (`.font`/`.fontWeight`/`.foregroundStyle`) | — | — | ADR-0028 seam; text segments only |
| `className` | — | — | — | web-only glass surface override |
| `ref` | — | — | — | web-only; `Ref<HTMLDivElement>` (radiogroup) |
| `aria-label` / `aria-labelledby` | `.accessibilityLabel(_:)` / label view | — | — | required accessible name |

## States

| State        | Behaviour                                                       |
|--------------|----------------------------------------------------------------|
| `idle`       | Resting translucent grey glass pill on the selected segment; track dark translucent. `data-state="idle"`. |
| `dragging`   | Active pill lifts into the glassy magnifier lens (`grab`); coat fades; follows the pointer with the chromatic edge. `data-state="dragging"`. |
| `focused`    | `:focus-visible` ring on the roving segment; visible only on keyboard. |
| `disabled`   | Whole control dimmed (greyed exactly like Toggle / Slider); `aria-disabled`; `pointer-events: none`; removed from tab order (`data-disabled`). |

Per-segment `disabled` greys that segment, sets `aria-disabled` on it, and makes
it ignore taps and be skipped by keyboard navigation. State is derived from the
resolved `value` (controlled or internal), the `disabled` prop
(`data-disabled` + `aria-disabled`), and runtime (`:focus-visible`, the
in-flight lens drives `data-state`). The selection is conveyed by indicator
**position** + the indicator pill itself, never colour alone (ADR-0019).

## Sizes

Size tokens define the minimum single-line track height. When labels need more
space, equal-width columns wrap complete text and the row grows to the tallest
label; the resting indicator follows that row height with its normal insets.
Both fill and fit distributions stay within the available container. Short labels
retain their normal single-line sizing; no truncation or alternate control is
introduced.

`export type SegmentedControlSize = Extract<Size, "mini" | "small" | "regular" | "large" | "xlarge">`
(an explicit **own** `Extract` over the shared union, NOT a bare `Size` alias — no
cross-aliasing, so sizable-ness stays readable from the type graph, charter §7
rules 3–4), default `regular`. SegmentedControl ships all five canonical sizes:
`mini · small · regular · large · xlarge`; the resolved union is byte-identical to
the full `Size` scale (all five members) — the `Extract` is a cosmetic
type-source change so the scale can evolve without aliasing bare `Size`. Geometry
resolves via `data-size` attribute selectors in CSS off the shared `--lq-space-*`
/ `--lq-radius-*` scale — never inline px.

Across the five sizes only the **control box scales** — track height, vertical
padding, indicator inset, and overall control footprint grow from `mini` to
`xlarge`. The **label font-size stays CONSTANT** across all five sizes (confirmed
from the reference: the box grows but the "A B C" text is the same size on every
row). This is the explicit SegmentedControl rule — `--lq-segmented-control-label-size` is a
single value not keyed by `data-size`, only the box tokens are.

| Size      | Track box                   | Label font-size | Notes                  |
|-----------|-----------------------------|-----------------|------------------------|
| `mini`    | shortest, tightest padding  | constant        | Dense toolbars.        |
| `small`   | compact                     | constant        | Dense list rows.       |
| `regular` | iOS standard (~28–32pt)     | constant        | Default control.       |
| `large`   | taller box, more padding    | constant        | Prominent placement.   |
| `xlarge`  | tallest box, most padding   | constant        | Hero / settings group. |

On coarse pointers each segment's hit target clamps up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`, so the
smaller sizes never fall below the touch floor.

## Interaction

Native ancestor-form reset restores the mount-time uncontrolled seed silently;
controlled selection continues to follow the current parent value. After the
browser action, native `checked`, `aria-checked`, roving tab stop and indicator
agree. Cancelled reset changes nothing; reset emits no `onChange` and cancels an
active gesture without a trailing selection. This adds no `name`/`form`/`required`
prop or submission-value API.

Nonactive presses retain native label focus/click behavior without pointer
capture. Temporary owner-document listeners complete an outside release/cancel;
they are removed on completion, disable and unmount. Only an active-pill press
arms dragging and pointer capture.

- **controlled: yes.** VALUE-bearing controlled triad (ADR-0015), run through the
  shared `useControllableState<string>` primitive (§6.1 shared triad, §8): string
  `value` (controlled), `defaultValue` (uncontrolled seed, default the first
  child's `value`), `onChange(next: string)`. Mode is `value !== undefined`,
  resolved per render; `defaultValue` seeds once (later changes ignored). Passing
  `value` switches to controlled; otherwise `defaultValue ?? firstChild.value`
  seeds internal state. `onChange` fires **at most once per accepted change** in
  both modes — a no-op re-selection (tapping the already-selected segment), a
  disabled interaction, and a parent-driven controlled `value` change all emit
  nothing. Switching between controlled and uncontrolled after mount is a
  **dev-mode `console.error`** (the `useControllableState` mode guard, §8) — decide
  the mode at mount and keep it for the component's lifetime.
- **Value model (collection identity):** `value` is the collection identity — the
  stable, consumer-supplied key required on every `SegmentedControl.Item`,
  resolved through the shared `shared/collection` contract (it is already the
  React key AND the controlled key, the faithful analogue of SwiftUI `.tag(_:)`;
  there is no separate `id` prop). **Duplicate `value`s are a dev-mode
  `console.error`** (first wins in production, via `resolveCollection`); duplicate
  visible **labels** are always supported (identity is `value`, never the label).
  **Non-`SegmentedControl.Item` children** (fragments, wrappers, stray text) are a
  dev-mode `console.error` and are filtered in production (charter §8 `items`
  role).
- **Missing / absent selection:** when the resolved `value` (controlled prop or
  uncontrolled seed) matches no `SegmentedControl.Item`, the control shows **no
  selection** — no segment is `aria-checked`, the indicator pill rests hidden at
  index 0 without claiming a segment, and roving `tabIndex={0}` falls to the first
  enabled segment for keyboard entry (via `shared/collection` `resolveActiveId`,
  §8 collection contract). It never silently selects index 0. Edge collections:
  **empty** (0 items) → an empty radiogroup, no selection, no crash; **one item**
  → that item selected, arrows are no-ops; **all-disabled** → no tabbable segment,
  keyboard is a no-op. Removing or reordering items re-resolves the selection by
  `value` (never by stale position).
- **Value model (compound children):** segments are passed as
  `<SegmentedControl.Item value disabled?>{label}</SegmentedControl.Item>` children
  (2..N, equal width) — there is **no `items` array prop**. `SegmentedControl.Item`
  is a typed marker whose props are `{ value: string; disabled?: boolean; children:
  ReactNode }`; it renders nothing itself — the root reads each child's props via
  `Children.toArray` (filtering to `type === SegmentedControl.Item`) into the
  internal segment model `{ value, label, disabled }`. The resolved value maps to a
  selected **index** used only for the lens geometry (`moveTo(index * segWidth)`);
  the public surface is always the string value.
- **Tap a segment** → select it: `grab()`, then after ~90ms inflate-in-place
  `moveTo(index * segWidth)` + `release()` → the pill grows into the magnifier,
  glides to the target, and lands back as the resting pill; `onChange(value)`. A
  tap on a `disabled` segment is ignored.
- **Drag the active pill** (iOS semantics — a drag begins only when the
  pointer-down is on/near the active segment): `setPointerCapture` + `grab()`;
  past a ~4px deadzone `moveTo(x, { follow: true })` so the magnifier tracks the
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
- **Motion (the magnifier — the biggest improvement):** reuse the lab
  `useLiquidLens` indicator (`shape: "pill"`) verbatim, **with the SAME
  magnification scale and feel as the Toggle / Slider thumb**. The resting pill
  grows into the magnifier lens on `grab`, glides between segments, and shrinks
  back to the resting pill on arrival — interpolating its box from the rest
  dimensions to the magnifier dimensions off `--lq-lens-progress` exactly as the
  Toggle/Slider thumb does (Toggle rest `34×24` → magnifier `48×40`; SegmentedControl's
  per-segment rest box grows by the **same `lens / thumb` magnification ratio**,
  carried as `--lq-segmented-control-{rest,lens}-*` tokens mirroring
  `--lq-toggle-{thumb,lens}-*`). Velocity-coupled stretch and the chromatic
  edge come from the engine lens at peak slide speed; glide ≈ 450–500ms spring
  with a slight overshoot and **no bounce** (response ≈ spring(stiffness ≈260,
  damping ≈26, mass ≈1)). No JS layout animation — geometry is pure CSS off
  `--lq-lens-x` / `--lq-lens-progress` / `--lq-lens-stretch`.
  `prefers-reduced-motion: reduce` is honoured by the engine idle mode (snap, no
  glide/magnify); no component work.

## Accessibility


### Consumer-owned text contract
The radiogroup root requires aria-label or aria-labelledby.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **WAI-ARIA radiogroup pattern (not tablist):** SegmentedControl is a *value-select*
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
  the indicator pill — never colour alone, satisfied by construction (and there
  is no tint colour in play at all). The
  `-ic` increased-contrast palette is automatic via the token cascade
  (`data-glass-contrast`); the component references only base tokens — no engine
  demotion.
- **Focus ring** meets WCAG 2.2 SC 2.4.13 on `:focus-visible` of the focused
  (roving) segment as the two-stop box-shadow stack: a 2px halo of
  `--lq-color-bg-primary` immediately around the segment, then a 2px ring of
  `--lq-color-accent` outside it. With no `tint` axis the ring is always the
  system accent (`--lq-color-accent`); there is no per-instance ring colour.
- **Contrast** (system-colour pairings) follows Apple HIG; per ADR-0005 the e2e
  axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning,
  never a failure. Use the shared helper, not `AxeBuilder` directly.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (the lab source's `42px` / `15px` / hard-coded greys are
tokenised). Resolution is via `data-*` attribute selectors in the component CSS,
not inline `style` (only the engine's lens custom-prop carve-out via
`GlassPrimitive` is allowed inline).

- **Track background (the Button `bordered` recipe):** `background-color:
  var(--lq-glass-fill-0)` — a transparent fill over the ambient glass material, so
  the visible capsule is the engine's refraction + specular rim (no painted grey
  rail). The track follows the enclosing `<Material>` / `<Backdrop>` like Button,
  exposing no `material` / `perf` prop. Radius `--lq-radius-pill`.
- **Selected indicator (lighter translucent grey glass pill):** `GlassPrimitive
  material="clear"`; the rest coat is a **translucent** lighter grey (NOT opaque)
  = `color-mix(in srgb, light-dark(var(--lq-color-bg-primary),
  …light-grey…) <indicator-alpha>%, transparent)` + `--lq-shadow-ambient-1`,
  opacity `calc(1 - var(--lq-lens-progress))`. `--lq-segmented-control-indicator-alpha`
  spec'd below the previous opaque value so the indicator reads as a lighter
  translucent glass pill over the dark track (the reference). The indicator is
  the **neutral glass coat itself**, never a saturated accent (HIG); there is no
  tint to apply.
- **Selected label:** `--lq-color-label-primary` (light-dark, `#000` / `#FFF`).
- **Unselected label:** `--lq-color-label-secondary` (light-dark, ≈ `#8E8E93`).
  Both labels render at the same weight; the indicator pill **position** is the
  non-colour distinguishing cue.
- **No tint:** SegmentedControl exposes **no `tint` axis** and writes **no `data-tint`**.
  The indicator is always neutral glass and the focus ring is always the system
  `--lq-color-accent`. (This is the deliberate divergence from Toggle / Slider,
  which do carry a `tint` axis.)
- **Distribution (fill vs hug):** the `distribution?: "fill" | "fit"` prop
  (default `"fill"`, the `NSSegmentedControl.Distribution` analogue) sets
  `data-distribution` on the root; CSS switches the grid between block-level
  (`display: grid`, fills the container — `"fill"`) and inline-level
  (`display: inline-grid`, hugs the content — `"fit"`). This is the only width
  axis — all other sizing (height, padding, indicator geometry) is unaffected.
- **Geometry (box scales, label constant):** component-local `--lq-segmented-control-*`
  custom props keyed by `data-size` for the BOX only — `--lq-segmented-control-track-h`,
  `--lq-segmented-control-pad`, `--lq-segmented-control-inset` scale across `mini · small ·
  regular · large · xlarge`, composed from `--lq-space-*` / `--lq-radius-*`. The
  **label font-size `--lq-segmented-control-label-size` is a single value NOT keyed by
  `data-size`** — it is constant across all five sizes (the owner rule).
  `--lq-hit-target-touch` (44pt clamp) applies on coarse pointers.
- **Magnifier geometry (match Toggle/Slider):** `--lq-segmented-control-rest-{w,h}` (the
  resting indicator box, per segment) and `--lq-segmented-control-lens-{w,h}` (the grown
  magnifier) mirror Toggle's `--lq-toggle-{thumb,lens}-{w,h}` so the indicator
  blooms by the **same magnification ratio** (`48/34` × `40/24` from the shipped
  Toggle/Slider thumb). The **resting width of the indicator fills the segment
  column** — `--lq-segmented-control-col-w` (= `100% / N − 2 × --lq-segmented-control-pad`), so
  the white capsule spans the selected segment edge-to-inset matching the sim
  reference. The bloom delta (`--lq-segmented-control-bloom-w`, a function of
  `--lq-lens-progress`) expands it further as the magnifier lifts. The pill box
  interpolates the HEIGHT axis between rest-h and lens-h off `--lq-lens-progress`,
  identical to `.lq-toggle-thumb` / `.lq-slider-thumb`.
- **Motion:** the lens custom props (`--lq-lens-progress`, `--lq-lens-x`,
  `--lq-lens-stretch`) are owned/written by the glass engine (`useLiquidLens`);
  CSS only consumes them. `useLiquidLens` is configured with the same lens params
  family as Toggle/Slider (`shape: "pill"`, velocity stretch, the glide spring),
  tuned to the captured glide.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling (`system-gray-ic-*`,
  `label-secondary-ic`, …) and the component does nothing. The selection cue is
  position + indicator pill, never colour alone.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through `useGlass()`; SegmentedControl never references glass tokens directly. Any token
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
device-emulated `ios`/`ipados` projects and size×count parametrisation are
a v0.1 follow-up (LQ-tbd), consistent with Toggle/Slider.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-regular 3-segment control (rest, light + dark) is captured on
   Chromium across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. Full (platform × size × count) matrix
   coverage is the v0.1 follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `size_sized_controls_only.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green.
7. The Phase-3 failing-first suites are green: the **controlled matrix**
   (later-`defaultValue`-ignored, mode-switch dev warning, parent-driven change
   fires no `onChange`, no-op re-selection is silent, StrictMode single-fire +
   timer cleanup, SSR `renderToString`), the **collection identity** scenarios
   (missing controlled `value` / bogus `defaultValue` select nothing, duplicate
   `value` dev-error + first-wins, duplicate labels independently selectable,
   non-`Item` children dev-error + filtered, empty / single / all-disabled edges,
   remove/reorder re-resolve by `value`), the **callback truth** assertions
   (`toHaveBeenCalledTimes`, `pointerCancel` clears the deflate timer), the
   **ref/native** type-level `@ts-expect-error` narrowing to `HTMLDivElement`, and
   the **teardown** suite (unmount mid-glide / mid-drag clears timers, no throw).
8. The component adopts the shared primitives: `shared/use-controllable-state`
   (the value triad) and `shared/collection` (`resolveCollection` +
   `resolveActiveId`, keyed on `value`) — the local `isControlled`/`useState`
   triad and the `-1 → 0` clamp on the selection path are removed (a render-safe
   `lensIndex = max(selectedIndex, 0)` is kept for pill geometry only).

## Out of scope

- **Tint axis** — SegmentedControl has **no `tint`**: the indicator is always neutral
  glass per HIG, so there is no accent to expose. `SegmentedControlProps extends
  SizedControlProps<HTMLDivElement>` — the sized base is **tint-free by
  construction** (no `Omit`): `tint` lives only on the opt-in
  `TintableControlProps` mixin, which SegmentedControl does not mix in, so `tint=`
  is a type error and no `data-tint` is written (charter §2/§6; P0.B6 lock).
- **Hairline dividers** — the inset glass pill alone implies separation
  (confirmed from the reference frames); no drawn separators in v1.
- **Multi-select** — SegmentedControl is single-select (one `aria-checked` radio at a
  time); a multi-select control is a separate sibling spec.
- **`role="tablist"` / panels** — SegmentedControl is panel-less value-select
  (`radiogroup`); panel-wiring (`tab`/`tabpanel` + `aria-controls`) belongs to a
  separate `Tabs` component.
- **Momentum / free-drag beyond the active pill** — only the active pill is
  draggable (iOS semantics); no inertial scrubbing past it.
- **Per-size label scaling** — the label font-size is constant across all five
  sizes by design; only the box scales. A size-scaled label is explicitly not
  wanted.
- **Vertical orientation** — horizontal-only for v1; vertical is deferred.
- **`asChild` / Slot composition** — out of scope: the control is fixed internal
  elements with engine-driven motion, so merging onto an arbitrary child is not
  meaningful (ADR-0016 applies `asChild` "where meaningful"). `asChild` lives on
  the opt-in `SlottableProps` mixin — it is **not** inherited from the sized base
  — so SegmentedControl simply does not mix it in and the surface type-rejects
  `asChild=` (it is a compile error, not an accepted-and-ignored prop).
- **GPU shader passes** — CSS/SVG only (ADR-0011); the lens glide/magnify is the
  engine's custom-property motion, no shader.

---

**Spec sign-off:** Juan Chavez · 2026-06-15 · LQ-712
