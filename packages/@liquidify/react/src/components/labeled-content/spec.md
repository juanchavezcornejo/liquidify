# LabeledContent

A static, non-interactive detail row pairing a leading label with a trailing
value — the canonical "key: value" line inside a settings screen, an info
panel, or a card. The web analogue of SwiftUI `LabeledContent`. Like
`EmptyState` and `Gauge`, LabeledContent renders **no Liquid Glass material of
its own** — a static, glass-free detail row. The obligatory glass engine seam
(`useGlass`) is still called every render (ADR-0012 D3) but its props are
never applied.

## Purpose

Show a label/value pair — "Version … 2.6.0", "Wi-Fi … Liquid-5G"
— without inventing a bespoke flex-row per screen. Apple ships no dedicated
HIG page for `LabeledContent` (unlike Progress Indicators or Sliders); design
intent here is distilled from the SwiftUI API docs
(`developer.apple.com/documentation/swiftui/labeledcontent`) per ADR-0005,
plus the demo-app's own one-liner: *"A leading label paired with a trailing
value — the canonical detail row."*

`LabeledContent` is **purely presentational and non-interactive**: no gesture,
no focus, no controlled/uncontrolled duality (see Interaction). Its web
adaptation exposes a named `role="group"` through `aria-labelledby`.
This associates the descriptor with the group without flattening descendants
or promising one combined screen-reader announcement (`LabeledContent` is a
term/value pairing, not a control).

**Phase 3 migration (LQ-747):** this spec was retrofitted per the binding
cross-component API charter (`docs/api-conventions.md`) and the drift findings
at `docs/audit-2026-07-unified.md` §7 (P2, line 266) + cross-component items
1/7/8 — no prop renamed; a ref retype (`ControlProps<HTMLDivElement>`), two
additive typography seams (`labelProps`/`valueProps`), and a dev-mode
`value`/`children` exclusivity warning. See breaking-change table in
`docs/breaking-changes-phase-3.md`.

The headline fidelity finding, cited at
`refs/sim/labeled-content/{light,dark}/all-sections.png`: the row carries
**no glass surface of its own**. The `"Value rows"` and `"With icon label"`
sections render on the bare background — only the demo harness's outline-only
`DemoSection` chrome surrounds them, no fill. The demo's `"On glass"` section
does wrap two stacked rows in a `.glassEffect(...)` panel, but that glass is a
property of the surrounding **container**, not of `LabeledContent`; the row
itself never draws a material (see Out of scope — grouping is an external
composition).

## Anatomy

DOM root is a single non-interactive `<div role="group"
aria-labelledby={labelId}>`. There is **no moving element** — LabeledContent
is static, like `EmptyState` and `Gauge`; nothing repositions, resizes, or
transitions on its own.

The root calls the glass engine seam (`useGlass`) to satisfy the obligatory
glass contract (ADR-0012 D3), but **never applies** `lq-glass` — its props are
discarded, exactly like `Gauge`/`EmptyState`. LabeledContent renders **no
glass surface**: no root material, no panel, no thumb.

Inside the root, in leading→trailing reading order:

1. **Label** (`.lq-labeled-content-label`, `id={labelId}`) — the caller's
   `label: ReactNode`. A `string | number` routes through the `TextLabel`
   guard into an internal `Text` (default `color="primary"`, ADR-0028) with
   the caller's `labelProps?: LabelProps` (the shared `Pick<TextProps,
   "variant"|"weight"|"color"|"tint"|"tracking"|"transform"|"italic"|
   "lineHeight"|"wrap">` from `shared/text-label`) spread **last**, so an
   explicit consumer override wins over the `primary` default; any other
   `ReactNode` (e.g. an icon+text composite) passes through unwrapped —
   `labelProps` is ignored — so the caller keeps ownership of its own
   typography and icon.
2. **Value** (`.lq-labeled-content-value`) — either the `value: string` path
   (routed through `TextLabel`, default `color="secondary"`) or the
   `children: ReactNode` path (rich/formatted content — a styled `Text`, a
   formatted date — passed through `TextLabel` the same way: a bare
   `string | number` child is wrapped `color="secondary"`, any element passes
   through unchanged). Both a string `value` and a bare-string/number
   `children` accept the caller's `valueProps?: LabelProps` (same shared
   `Pick`) spread **last** into the value `TextLabel`; a `ReactNode`
   `children` passes through unwrapped and ignores `valueProps`. Exactly one
   of `value` / `children` is supplied per instance — supplying both is a
   misuse the component surfaces in dev (see Variants / States).

`children` role: `content` (charter §8) — the free-form value slot, exclusive
with `value`.

Label and value sit at opposite ends of the row with a flexible gap between
(space-between layout) and share one text baseline when they fit on one line.
Slots move onto separate flex lines when necessary; each slot is bounded by
the row width and long text can break within it. The label does not shrink
into the value, and the value remains trailing-aligned on a wrapped line.
Wrapped lines have a `--lq-space-4` gap; the existing
`--lq-labeled-content-gap` remains the horizontal gap.

`labelProps.wrap` and `valueProps.wrap` remain explicit typography overrides
for primitive text. In particular, `nowrap` deliberately prevents wrapping
inside that text, so callers must provide enough space or an appropriate
scrolling presentation. Rich children keep their own sizing, wrapping and
semantics; fixed-width custom content must handle its own narrow layout.

```tsx
// Long primitive values reflow without requiring a wrapping prop.
<LabeledContent label="Server" value="https://example.com/a/long/unbroken/identifier" />

// The component identifies its label wrapper, including composite labels.
<LabeledContent label={<span>Wireless network</span>} value="Office" />

// A group's descriptor does not replace an interactive child's own name.
<LabeledContent label="Notifications" align="center">
  <input type="checkbox" aria-label="Enable notifications" />
</LabeledContent>
```

The `DemoSection` outline card visible around each section in the
sim frames is demo-harness chrome, **not** part of LabeledContent, and must
not be reproduced.

Storybook page (`Presentational/LabeledContent`) — the locked
**StorySections** (drawn from `STORY_SECTION_VOCAB`), each rendered light +
dark:

| StorySection | Shows |
|---|---|
| Content | The four `"Value rows"` rows verbatim: `label`+`value` string pairs ("Version"/"2.6.0", "Wi-Fi"/"Liquid-5G") and `label`+`children` content pairs ("Storage"/"128 GB", "Downloaded"/formatted date "7 Jul"). |
| Icons | The `"With icon label"` row: an icon+text composite in `label` ("Bluetooth" + `dot.radiowaves.right` glyph), value "On". |

## Variants

**No material variant.** LabeledContent has no `variant` prop — it renders no
glass surface in any state (see Anatomy). The demo's `"On glass"` section
draws glass on the surrounding container, not the row, so no per-row material
switch is warranted (contrast `EmptyState`, whose `variant` also switches copy
source). The only axis LabeledContent exposes is cross-axis `align` below.

### Alignment

`align?: "baseline" | "center"`, default `"baseline"`. Resolved via the
`data-align` attribute selector — a **pure cross-axis switch**; anatomy and
content resolution are identical in both states.

| Align | Description |
|---|---|
| `"baseline"` (default) | Label and trailing slot share one text baseline — the text `key: value` posture (`.lq-labeled-content { align-items: baseline }`). |
| `"center"` | Label and trailing slot are vertically centred — the settings-row posture when the trailing slot holds a control (Toggle/Slider/Picker) taller than one text line. This is the layout absorbed from the removed `Form.Body.Row`, letting a single `LabeledContent` seat either a value or a control against its label. |

`align` adds no token — it toggles only `align-items` on the existing flex
root; the label↔value gap (`--lq-labeled-content-gap`) is shared by both.

### SwiftUI → React prop map

| SwiftUI init / modifier (verbatim signature) | In demo? | React prop / shape |
|---|---|---|
| `init(_ titleKey: LocalizedStringKey/String, value: V)` (`V: Text`) | ✅ | `<LabeledContent label="Version" value="2.6.0" />` — string `label` + string `value` |
| `init(_ titleKey:, @ViewBuilder content:)` | ✅ | `<LabeledContent label="Storage">128 GB</LabeledContent>` — `children` = the value slot |
| `init(@ViewBuilder content:, @ViewBuilder label:)` | ✅ | `label` accepts an arbitrary `ReactNode` (icon+text composite) + `children` = the value slot |
| `init(_ titleKey:, value: V, format: FormatStyle)` | ~ (via `Text(Date(), format:)` inside a `content:` closure) | Folds into the `children` path — React's value slot accepts any formatted/rich node, not only plain strings; no dedicated `format` prop. |
| `init(_ configuration: LabeledContentStyleConfiguration)` | ✗ | Style-plumbing internal; not a public React prop. |
| `.labeledContentStyle(_:)` | ✗ (no custom style used in the demo) | Not surfaced; only the default/automatic layout ships in v1 (see Out of scope). |
| `Label(_:, systemImage:)` in the `label` slot | ✅ | `label` is a plain `ReactNode` — the caller composes its own icon+text node (e.g. `<><Icon name="wifi" />Bluetooth</>`); no dedicated `icon` prop in v1 (see Out of scope). |
| `.foregroundStyle(.secondary)` on value content | ✅ (explicit on "Storage", matching the automatic default) | `value`/`children` default to `color="secondary"` via the internal `TextLabel` routing — overridable via `valueProps` below, never opted out entirely. |
| `.font(_:)` / `.foregroundStyle(_:)` on the label | ~ (web-only seam, ADR-0028) | `labelProps?: LabelProps` — the shared `Pick<TextProps, …>` from `shared/text-label`, spread last into the label `TextLabel`. Applies only to a `string \| number` label; a composite `ReactNode` label bypasses it. |
| `.font(_:)` / `.foregroundStyle(_:)` on value content | ~ (web-only seam, ADR-0028) | `valueProps?: LabelProps` — same shared `Pick`, spread last into the value `TextLabel`. Applies only to a `string \| number` `value` or bare `string \| number` `children`; a `ReactNode` child bypasses it. |
| `.glassEffect(in: .rect(cornerRadius: 20))` on a row container | ✅ | Not a LabeledContent prop — glass belongs to the surrounding container, an external composition (see Out of scope). |
| `Divider()` between stacked rows | ✅ | Not a LabeledContent primitive — external composition (see Out of scope). |

**Controlled-triad splits:** none. `LabeledContent` has no controlled value —
`value`/`children` are **display content**, not state; ADR-0015/0017 (the
controlled-triad marker) do not apply. There is no `onChange`.

## States

LabeledContent has **no interactive or runtime state machine** of its own —
it is a pure function of its props, re-evaluated on every render, mirroring
`Gauge`/`EmptyState`'s posture. Its "states" are the mutually exclusive
content/material shapes actually exercised by the reference:

| State | Condition | Behaviour |
|---|---|---|
| `value-string` | `value` supplied, `children` absent | Trailing text renders `value` through `TextLabel` (`color="secondary"`, overridable via `valueProps`) — the "Version … 2.6.0" / "Wi-Fi … Liquid-5G" shape. |
| `value-content` | `children` supplied, `value` absent | Trailing content renders `children` through `TextLabel` (a bare string/number defaults `color="secondary"`, overridable via `valueProps`; a `ReactNode` passes through unwrapped and ignores `valueProps`) — the "Storage … 128 GB" / "Downloaded … 7 Jul" shape. |
| `value-and-children` (misuse) | both `value` and `children` supplied | `value` wins deterministically (the `value !== undefined` gate is retained, so a legitimate empty-string `value` still renders and beats `children`); dev builds additionally fire a `console.error` — this axis is a mutual-exclusivity violation, not a supported combination (charter §8, audit §7 P2 line 266). |
| `label-node` | `label` is a `ReactNode` other than a bare string/number | Leading label renders the caller's composite unwrapped (icon+text) — the "Bluetooth" row; orthogonal to the `value-*` axis (demonstrated paired with `value-content`, but valid with `value-string` too — untested combination, inference). |

Full transition matrix: because LabeledContent holds no internal state, every
transition is prop-driven only — any state above may go to any other on the
next render (e.g. a caller re-renders `value-string` → `value-content` as a
formatted value replaces a plain one). There is no state to persist across a
re-render; each render is independently and fully determined by its props,
identical to `Gauge`/`EmptyState`'s transition model.

## Sizes

**Not sizable.** `LabeledContentProps extends ControlProps<HTMLDivElement>`
(ADR-0023; charter `docs/api-conventions.md` §4/§7) — **not**
`SizedControlProps` — no `size` axis. The demo exercises no
`.controlSize`/`SizeSweep` for `LabeledContent` (ADR-0018/0020), so no
`LabeledContentSize` type is authored. LabeledContent has no interactive hit
target of its own to clamp — it is not focusable (see Accessibility) — so
`--lq-hit-target-touch` does not apply to it directly; any focusable control a
caller nests in `children` clamps its own hit target.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). LabeledContent has no
  `value`/`checked` state, no `defaultValue`, no `onChange` — `value` and
  `children` are **display content**, not controlled state, flowing one
  direction (props → render), identical to SwiftUI's static-container
  semantics. The `controlled_props` checker does not fire.
- **Pointer / keyboard / drag:** none intrinsic. LabeledContent is not
  actionable — no gesture, no `tabindex`, no keys do anything. If a caller
  nests an interactive control inside `children` (SwiftUI notes a `Toggle`
  can live in the content slot), that control owns its own semantics and
  focus order entirely; LabeledContent adds none.
- **Focus order:** excluded from the tab sequence itself; any focusable
  descendant inside `children` is reached in natural DOM order.
- **Motion:** none. Content is static once laid out — no entrance, loop, or
  state-transition animation on the label/value
  (`refs/sim/labeled-content/**` shows only settled rows in both themes).
  `prefers-reduced-motion` has nothing to suppress on the component itself —
  LabeledContent renders no glass surface, so there is no material to relight
  or refract, and it triggers no in-component motion of its own.

## Accessibility

- **Container role:** `role="group"` on the root, `aria-labelledby`
  referencing the automatically generated label wrapper's `id`. This names
  the group; it does not merge descendant accessibility nodes. Exact spoken
  output and navigation stops depend on the browser and assistive technology
  and require real screen-reader testing, which has not been completed.
- **Ref target:** `ref?: Ref<HTMLDivElement>` (charter §4 rule 1/2) forwards
  to this same `role="group"` `<div>` — a type narrow from the previously
  inherited bare `Ref<HTMLElement>`, no runtime retarget.
- **Considered alternative — description list.** A `<dl>`/`<dt>`/`<dd>`
  term/definition pairing was weighed (Open Question 7, understand.md) since
  `LabeledContent` is semantically a term/value pair, not a widget. Rejected
  for v1: `<dl>` semantics describe a *list* of terms, which fits a stacked
  card of rows better than a single row, and forcing each standalone
  `LabeledContent` into a one-row `<dl>` gains nothing over `role="group"` +
  `aria-labelledby` while adding heavier markup. A future multi-row
  `Card`/`List` composition (see Out of scope) may wrap several
  `LabeledContent` rows in a `<dl>` at that composition's discretion; this
  component's own root stays `role="group"`.
- **Label:** the accessible name source. A `string | number` label renders
  through `TextLabel` inside the automatically identified label wrapper.
  A `ReactNode` label (icon+text composite) passes through `TextLabel`
  unchanged inside that same wrapper. Callers provide readable label content,
  not the generated `id` (an icon-only label with no text content
  is out of scope — see Out of scope).
- **Icon (label composite):** decorative — `aria-hidden="true"` on the glyph
  when a caller composes an icon into `label` (inference: the accessible name
  should come from the text, "Bluetooth", not the glyph, matching the render
  where the SF Symbol conveys no information the text does not).
- **Value:** static text remains part of the group's content; no additional
  `id`/`aria-describedby` is required for a text value. An interactive child
  must have its own accessible name: the group's name does not label nested
  inputs, switches or buttons. Preserve those controls' roles and states.
- **Keyboard map:** none. Not focusable, not in the tab order — consistent
  with a non-interactive presentational container. If `children` contains a
  focusable control, that control's own APG pattern governs its keyboard
  behaviour; LabeledContent contributes no keys of its own.
- **Reflow:** default text remains within the available row width, including
  long unbroken values. Slots wrap without overlap at narrow widths and
  larger text sizes. Explicit `nowrap` and fixed-width rich children remain
  caller-owned layout choices.
- **Focus order:** n/a for the row itself (see Interaction); a nested
  interactive `children` control is reached in natural DOM order.
- **Color-only (ADR-0019):** not applicable — LabeledContent conveys no state
  via colour. The label/value colour split (primary vs. secondary) is pure
  visual hierarchy, never the sole carrier of meaning.
- **Contrast:** follows Apple HIG label-colour pairings (primary label vs.
  secondary value); per ADR-0005 the e2e axe gate (`runAxeWithHigPolicy`)
  downgrades `color-contrast` to a warning, never a failure.
- No dedicated APG pattern governs a label/value detail row; `role="group"` +
  `aria-labelledby` is the closest correct primitive, plus whatever APG
  pattern governs a nested interactive `children` control.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via the `data-align`
attribute selector, never inline `style`.

### Spacing / geometry

- `--lq-labeled-content-pad` — the single padding token (ADR-0026
  `padding_symmetry`), composed from `--lq-space-*`. LabeledContent has no
  thumb/track and draws no inset of its own — the row sizes to its content —
  but the checker's two-axis contract still applies uniformly across the
  catalog, so the token is declared as a vestigial anchor (never applied),
  mirroring `EmptyState`/`Gauge`'s pattern:
  - `--lq-labeled-content-track-h` — vestigial checker anchor (never applied
    to layout).
  - `--lq-labeled-content-thumb-h` — vestigial: `track-h − 2·pad` (checker
    reads it; never applied).
  - `--lq-labeled-content-hpad` — pure alias of `pad` (vestigial checker
    anchor; never applied — the row sizes to its content with no inset of its
    own).
- `--lq-labeled-content-gap` — the flexible label↔value gap (space-between
  layout; composed from `--lq-space-*`), applied horizontally. Wrapped lines
  use `--lq-space-4` vertically.

`labelProps` / `valueProps` add **no token** — both retype the existing
`Text`/`TextLabel` typography axes already covered above (ADR-0028/0003); no
new `--lq-*` custom property is introduced by either seam.

### Colour

- **Label:** `--lq-color-label-primary` — inverts black↔white light/dark
  (`Text` `color="primary"`), matching `.primary`'s scheme-adaptive behaviour
  cited in both `all-sections.png` frames.
- **Value:** `--lq-color-label-secondary` — stable mid-grey, slightly lighter
  in dark (`Text` `color="secondary"`), matching `.secondary`'s cited
  behaviour.
- **`-ic` increased contrast** (ADR-0019) is colour-only and automatic via the
  token cascade — every colour token referenced here has an `-ic` sibling;
  LabeledContent does nothing extra.

### Glass

- **None applied.** `useGlass({ material: "clear", perf: "low" })` is called
  every render to satisfy the obligatory-glass contract (ADR-0012 D3), but its
  returned props are never spread onto the root — no `--lq-glass-*` token
  resolves visually, identical to `Gauge`/`EmptyState`'s posture. LabeledContent
  draws no material, panel, or corner radius of its own.

Any token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both light
and dark schemes are required (both cited above for every colour token).
LabeledContent carries no component-owned interactive platform delta — it is
not focusable and has no touch hit-target of its own to clamp. The only
platform axis exercised is typography/colour scheme, resolved uniformly via
`light-dark()`, identical to `Gauge`/`EmptyState`'s platform posture.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires). The matrix asserts every (platform, viewport)
cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `LabeledContent`: https://developer.apple.com/documentation/swiftui/labeledcontent
- No dedicated Apple HIG page exists for labeled-content rows (unlike
  Progress Indicators / Sliders); design intent is distilled from the
  SwiftUI API docs (ADR-0005), the same posture `Gauge` takes for
  `ContentUnavailableView`/`Gauge` itself.

Initial Playwright coverage captures the `Content` and `Icons` StorySections
(light + dark) on Chromium across the five viewport widths as full-viewport
screenshots. The device-emulated `ios`/`ipados` projects are a v0.1 follow-up
(LQ-tbd), consistent with the rest of the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   `Content` and `Icons` StorySections (light + dark) are captured on
   Chromium across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. Device-emulated `ios`/`ipados` projects are
   the v0.1 follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `padding_symmetry.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `css_namespaced.py`, `theme_aware_color.py`, `tsdoc_presence.py`,
   `tsdoc_syntax.py`, and `mutation_probe.py` all green
   (`LabeledContentProps extends ControlProps<HTMLDivElement>`; no
   `material`/`perf`/`size`/`tint`; `useGlass()` called every render, its
   props never applied — no glass surface). Candidate gates for this
   migration: `ref_concrete_type`, `labelprops_seam`, `children_role`.
6. `role="group"` with `aria-labelledby` pointing at the label's `id` is
   present on every render, and the root carries no `tabindex` — verified by
   a unit test.
7. Exactly one of `value` / `children` is supplied per instance. Both
   supplied is a misuse: `value` wins deterministically in every environment
   (`value !== undefined` retained, so a legitimate empty-string `value`
   still beats `children`), and a dev build additionally fires a
   `console.error` (charter §8; audit §7 P2 line 266). A unit test asserts
   the `value` path and the `children` path each render their content
   trailing, `color="secondary"`-styled when the content is a bare
   string/number, and that both-supplied warns in dev while `value` still
   wins in the DOM.
8. The root never carries the `lq-glass` class or `data-glass-*` attributes —
   LabeledContent renders no glass surface — verified by a unit test asserting
   their absence.
9. `labelProps`/`valueProps` seams: (a) each overrides its `TextLabel`
   default axes for a `string | number` source (unit test); (b) a
   `ReactNode` label/child ignores its seam and passes through unwrapped
   (unit test).
10. `ref` is typed `Ref<HTMLDivElement>` and its runtime target is the
    `role="group"` `<div>` (unit + type test); `LabeledContentProps` does not
    accept a `size` prop (type test) — it does not extend
    `SizedControlProps`.

## Out of scope

- **Multi-row card + divider grouping** — the `"On glass"` demo section
  stacks two `LabeledContent` rows with a `Divider()` inside one glass
  container. `LabeledContent` itself ships as a **single row**; card/divider
  grouping — and any glass the container draws around such a group — is an
  external composition (a future `List`/`Card` primitive), not a
  `LabeledContent` prop or child-count behaviour.
- **`Divider` primitive** — no `--lq-color-separator` hairline is drawn by
  this component; deferred to the future grouping primitive above.
- **`size` axis** — non-sizable; no `controlSize` reference render exists
  (ADR-0018).
- **`tint`** — not exposed; no `.tint(...)` in the SwiftUI source or demo.
  `LabeledContentProps extends ControlProps`, not `TintableControlProps`.
- **Dedicated `icon` prop** — `label` accepts an arbitrary `ReactNode`; the
  caller composes its own icon+text pairing (e.g. `<Icon>` + text). A
  structured `{ icon, text }` composite prop (mirroring `EmptyState`'s
  `title`+`icon` split) is deferred — naming is a `/reactify-component`
  decision once a second icon-bearing use case exists.
- **`.labeledContentStyle(_:)` / custom style plumbing** — no custom
  `LabeledContentStyle` is authored; only the default/automatic layout ships.
- **Icon-only label (no text)** — the reference always pairs an icon with
  visible label text; a label consisting of an icon alone with no accessible
  text is unsupported in v1 (would need an explicit `aria-label` escape
  hatch not currently exposed).
- **Value formatting helpers** — `Text(value, format: .dateTime…)` is the
  caller's responsibility inside `children`; `LabeledContent` exposes no
  formatting prop, mirroring `Gauge`'s `currentValueLabel` formatting
  position.
- **`asChild` / Slot composition** — omitted: `LabeledContent`'s anatomy
  (label + value) is a fixed two-slot composition with no single mergeable
  root semantics beyond that pairing (ADR-0016 applies `asChild` "where
  meaningful").
- **Any glass/material variant** — LabeledContent renders no glass surface in
  any state; the `useGlass()` seam is called only to satisfy the obligatory-
  glass contract, never applied. Glass around a group of rows belongs to the
  external grouping container above, not to this component.
- **`.search`/generic-preset style variants** — n/a; `LabeledContent` has no
  material variant family at all.

---

**Spec sign-off:** Juan Chavez · 2026-07-15 · LQ-747
