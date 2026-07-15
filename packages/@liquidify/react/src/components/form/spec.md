# Form

A grouped settings layout — a vertical stack of titled, opaque row-group
cards — the web analogue of SwiftUI `Form` (with `.formStyle(.grouped)`) and
its `Section` child. This one component folder ships **two distinct public
components**: `Form` (the page-level stack + optional grouped page fill) and
`Section` (the opaque inset card of rows, with header/footer typography and
auto-inserted row separators), because their anatomies are genuinely
different — see Anatomy. `Section` is exported standalone **and** re-attached
as `Form.Section` for discoverability, mirroring the SwiftUI call site
(`Form { Section("Profile") { … } }`).

## Purpose

Lay out a settings-style screen as sections of related controls, each with an
optional heading and explanatory footnote — "Profile" (name, theme), "Preferences"
(notifications, volume) — without hand-building the grouped-card chrome per
screen. Apple ships no dedicated HIG page for `Form`/`Section` (unlike Progress
Indicators or Sliders); design intent here is distilled from the SwiftUI API
docs (`developer.apple.com/documentation/swiftui/form`,
`developer.apple.com/documentation/swiftui/section`) per ADR-0005, informed by
the adjacent "Lists and tables" HIG page's grouped-list guidance, plus the
demo-app's own one-liner: *"Grouped, inset settings layout — sections of
controls with headers and footers."*

Both `Form` and `Section` are **purely presentational, non-interactive layout
containers**: neither has a value, a runtime state machine, or a gesture of
its own (see States) — each is a pure function of its props, re-evaluated
every render, mirroring `GroupBox`/`LabeledContent`'s posture. All observable
motion and interaction on a Form screen — a `Picker`'s menu popover, a
`Toggle`'s knob slide, a `Slider`'s thumb drag — belongs entirely to the row
controls composed into `children`; Form and Section restyle their layout
(grouped page fill, inset card, separators, header/footer typography) but
never own a row's state.

The headline boundary finding (`tmp/refs/form/understand.md` §0, cited
throughout this spec): `Form`/`Section` are **not** built by reusing `GroupBox`
as a component, even though the two share a visual family — a `GroupBox`'s
label lives *inside* its card; a `Section`'s header lives *outside/above* its
card, and only `Section` carries a footer and auto-inserted internal row
separators. What `Section` and `Form.Body` genuinely share — the opaque card
*fill* + *corner-radius* + symmetric *inset* + auto-inserted row *separators* —
is extracted into one internal shared primitive, `Card` (`shared/card.tsx`,
base class `.lq-card`; see Anatomy/Tokens). `GroupBox` still stands apart: it
shares only the fill/radius token pair at the CSS layer, not the `Card`
component (its label-inside-the-card anatomy has no header/footer/separator
behaviour to reuse). `Card` is a `shared/` primitive like `TextLabel` — not a
public export.

## Anatomy

DOM roots — two, one per public component, both non-interactive:

- **`Form`** — `<div role="group" class="lq-form" data-page-background="grouped" | "hidden">`
  (`.lq-form`). The DOM attribute name equals the `pageBackground` prop name
  (charter §9: every enum-valued visual axis resolves via a `data-<prop-name>`
  attribute). Contains its `children` (typically `Section`s) stacked
  vertically with a uniform inter-child gap (`--lq-form-gap`), inset from its
  own edges by a single page-level pad (`--lq-form-pad`). When
  `pageBackground="grouped"` (default) the root paints an opaque page fill
  (`--lq-color-bg-primary`); when `"hidden"` the root is transparent and the
  host backdrop shows straight through the inter-section gaps — the exact
  render cited at `refs/sim/form/{light,dark}/01-top.png`, where the diagonal
  test stripes bleed through the gaps (the demo uses
  `.scrollContentBackground(.hidden)`) but never through a card. **There is no
  moving element and no glass surface on `Form`** — like `GroupBox`, it calls
  `useGlass()` to satisfy the obligatory-glass engine seam (ADR-0012 D3) but
  never applies `lq-glass`; its visible surface (when not hidden) is a flat
  token-driven fill.
- **`Section`** — `<div role="group" class="lq-section">` wrapping, in fixed
  vertical order:
  1. **Header** (`.lq-section-header`, `id={headerId}`, present only when
     `title` or `header` is supplied) — prominent, secondary-grey, left-aligned,
     **title-case** text sitting *above* the card, sharing the card's leading
     inset (`refs/sim/form/{light,dark}/01-top.png` "Profile"/"Preferences").
     A `string` (`title`, or a string passed to `header`) routes through the
     `TextLabel` guard into an internal `Text` (`variant="headline"`,
     `color="secondary"`, ADR-0028); a `ReactNode` `header` passes through
     unwrapped, caller-owned. The `secondary` label colour resolves through
     `light-dark()`, so it reads dark-grey on light and light-grey on dark.
     **Deliberate deviation from the sim oracle:** the iOS-26 reference renders
     these headers small (footnote); this library sizes them up to a bolder
     headline by product decision, keeping the secondary-grey colour.
  2. **Card** (the shared `Card` primitive — `<div role="group"
     class="lq-card lq-section-card">`, with `aria-labelledby={headerId}` /
     `aria-describedby={footerId}` forwarded through) — the opaque inset
     row-group card
     (`light-dark(--lq-color-bg-secondary, --lq-color-system-gray-5-default-dark)`
     fill — light shared with `GroupBox`, dark darker (`#2C2C2E`, two steps
     below the gray-3 the row divider uses) so the card sits clearly darker than
     its rows in dark mode; `--lq-radius-14`
     radius, the same radius `GroupBox` uses, see Purpose). Wraps the caller's `children`
     (row controls) verbatim, one per direct child, with **auto-inserted
     hairline separators** between them: every direct child but the first is
     preceded by a shared `<Divider>` (`role="separator"`, horizontal), used
     verbatim with no Section-local style override — no separator above the
     first row or below the last (`refs/sim/form/{light,dark}/01-top.png`:
     one Name│Theme divider in card 1, one Notifications│Slider divider in
     card 2). The `<Divider>` spans the card's padded content box, so its
     ends align with the header/footer text and the row content — all inset
     by the card's shared `--lq-card-pad` (`padding-inline`); the Divider's
     own vertical margin supplies the row-to-rule breathing space.
  3. **Footer** (`.lq-section-footer`, `id={footerId}`, present only when
     `footer` is supplied) — caption-size, secondary-grey, left-aligned text
     sitting *below* the card (`refs/sim/form/{light,dark}/01-top.png`
     "Applies to this device only."). A `string` routes through `TextLabel`
     into an internal `Text` (`variant="caption"`, `color="secondary"`); a
     `ReactNode` passes through unwrapped.

  **There is no moving element and no glass surface on `Section`** either —
  the same `useGlass()`-called-but-never-applied posture as `Form`/`GroupBox`;
  the card's visible surface is the flat opaque fill above, never
  translucent. Real Liquid Glass on a Form screen appears **only** in a
  `Picker`'s menu popover (`refs/sim/form/{light,dark}/02-picker-open.png`) —
  that glass belongs to `Picker`, contributed nowhere by `Form`/`Section`.

- **`Form.Section`** — `Section` re-attached as a static property of `Form`
  (`Form.Section = Section`) purely for call-site discoverability
  (`<Form><Form.Section title="Profile">…</Form.Section></Form>`); it is the
  exact same component as the standalone `Section` export, not a variant.

- **`Form.Body`** — the shared `Card` primitive with the `lq-form-body`
  scoping class (`<div role="group" class="lq-card lq-form-body">`), the
  header/footer-less sibling of `Section`'s card: it paints an opaque inset card
  (`--lq-radius-14`) whose fill is scheme-aware —
  `light-dark(--lq-color-bg-secondary, --lq-color-system-gray-5-default-dark)`,
  the light value shared with `Section`/`GroupBox` and the dark value darker
  (`#2C2C2E`, two steps below the gray-3 the row divider uses) so the card sits
  clearly darker than its rows in dark mode (the flat `--lq-color-bg-secondary`
  alone has no scheme-aware pair) —
  and
  auto-inserts the same hairline `<Divider>` between every direct child but the
  first, but carries **no** header, **no** footer, **no** `title`, and **no**
  `aria-labelledby`/`aria-describedby` — an intentionally unnamed group for
  callers who want only the fill + separators + rows. Same
  `useGlass()`-called-but-never-applied posture as `Form`/`Section` (ADR-0012
  D3). A **Liquidify composition addition**, not a SwiftUI `Form` construct.
- **`Form.Header`** — `<div class="lq-form-header" id={headerId}>`, the
  standalone/composable counterpart to `Section`'s `title`/`header` prop: same
  headline/secondary typography (a `string` routes through the `TextLabel`
  guard into an internal `Text` `variant="headline"` `color="secondary"`, any
  other `ReactNode` passes through unwrapped; `labelProps` overrides a string's
  typography). Placed immediately **before** a `Form.Body`, `Form` auto-wires
  that Body's `aria-labelledby` to this region's `id` (see Accessibility). A
  **Liquidify composition addition**, not a SwiftUI `Form` construct.
- **`Form.Footer`** — `<div class="lq-form-footer" id={footerId}>`, the
  composable counterpart to `Section`'s `footer` prop: same caption/secondary
  typography. Placed immediately **after** a `Form.Body`, `Form` auto-wires that
  Body's `aria-describedby` to this region's `id`.
A `Body`'s rows are `LabeledContent`s: each seats a leading label that grows
against a trailing value or control that hugs the edge (`align="center"` centres
the label against a control) — the row layout `LabeledContent` owns directly, so
`Form` ships no row primitive of its own.

Division of labour (verbatim from `understand.md` §0, the resolved boundary):
`Form` owns the vertical stack of `children`, the inter-section gap, and the
optional page fill; it draws **no** card and **no** separator itself. `Section`
owns its own card, its header/footer typography, and its internal row
separators. Row controls (`LabeledContent`, `Picker`, `Toggle`, `Slider`) own
themselves entirely — `Form`/`Section` restyle their layout, never their
state.

Storybook page (`Presentational/Form`) — the locked **StorySections** (drawn
from `STORY_SECTION_VOCAB`), mapped onto the demo-app's one Form composition
per `sim-brief.md`'s proposed vocabulary, each rendered light + dark:

| StorySection | Shows |
|---|---|
| Layout | The full grouped/inset-grouped structure verbatim: `Form` with `pageBackground="hidden"` wrapping the two `Section` cards stacked with the inter-section gap — the demo's `.formStyle(.grouped)` + `.scrollContentBackground(.hidden)` composition. |
| Content | `Section` composition in isolation: the `"Profile"` string-title section (`LabeledContent` + `Picker` rows) and the `"Preferences"` header/footer section (`Toggle` + `Slider` rows), demonstrating both header shapes, the footer, and the auto-inserted row separator. |
| Rows | Composable `Form.Header` / `Form.Body` / `Form.Footer` with `LabeledContent` rows — Profile (`Name` / `Theme`) and Preferences (`Notifications` / `Volume`), a trailing footer. Each header names the Body it precedes; the footer describes the Body it follows. Each row is a `LabeledContent`: a leading label that grows against a trailing value or control that hugs the edge (`align="center"` centres the label against a control). |

`Density` (`STORY_SECTION_VOCAB`) is not shipped in v1 — Form/Section expose
no row-density axis (see Out of scope).

## Variants

`Form` exposes ONE presentational axis — `pageBackground` — which does not
change `Section`'s own anatomy. (An earlier draft also modelled a
single-member `formStyle` axis; it was never declared on `FormProps` — pure
spec/code drift, audit §6.10 — and is removed here. A future form-presentation-
style axis, if ever added, is spelled `variant` per charter §6, never
`formStyle`; see Out of scope.)

| Form axis | Values | Description |
|---|---|---|
| `pageBackground` | `"grouped"` (default) \| `"hidden"` | SwiftUI's `.scrollContentBackground(.hidden)` toggle, inverted into a positive-default prop: `"grouped"` paints the opaque page fill (Apple's own default); `"hidden"` leaves the root transparent so a host backdrop shows through the inter-section gaps — the shape the demo actually exercises, by explicitly opting in via `pageBackground="hidden"`. |

`Section` exposes one structural axis — the shape of its header/footer,
resolved from *which* props are supplied, not from an enum — mirroring how
`GroupBox`'s `label` shape resolves structurally:

| Section shape | SwiftUI analogue | Description |
|---|---|---|
| `title-only` | `Section(_ titleKey:, content:)` — `Section("Profile") { … }` | `title: string` convenience; routes through `TextLabel` into the header `Text`. No footer. The `"Profile"` demo section. |
| `header-and-footer` | `Section(content:header:footer:)` | `header`/`footer`: both `ReactNode` (a bare string auto-wraps via `TextLabel`, matching `Text("Preferences")`/`Text("Applies to this device only.")` in the demo's trailing-closure form). The `"Preferences"` demo section. |
| `header-only` | `Section(content:header:)` | `header` supplied, `footer` omitted — no footer text region emitted. |
| `footer-only` | `Section(content:footer:)` | `footer` supplied, `header`/`title` omitted — no header text region, card has no `aria-labelledby`. |
| `bare` | `Section(content:)` | Neither `title`, `header`, nor `footer` — an unlabelled, undescribed card of rows. |

`header` supersedes `title` if both are supplied (the general node shape wins
over the string convenience). The header/footer shape axis and `Form`'s
`pageBackground` axis are fully orthogonal — any combination is valid, though
the reference exercises exactly one: `pageBackground="hidden"` wrapping a
`title-only` section and a `header-and-footer` section.

### SwiftUI → React prop map

**Form**

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `Form(content:)` | `children: ReactNode` (required) | **children role: `items`** (charter §8) — `Section` / `Form.Body` / `Form.Header` / `Form.Footer` only. Strict direct-slot semantics: any other direct child — including a `Fragment` wrapping otherwise-valid slots, which `Children.toArray` does NOT unwrap — is a dev-mode `console.error` (still rendered — pass-through, mirroring `SegmentedControl`'s identical fragment/wrapper diagnostic, audit §7); production builds render silently. Spread slot elements as direct top-level children rather than wrapping them in a `Fragment`. |
| `.scrollContentBackground(.hidden)` | `pageBackground?: "grouped" \| "hidden"` (default `"grouped"`) | Inverted to a positive default: Apple's own default paints the page fill; the demo opts into `"hidden"`. |
| `.frame(height:)` | — | Demo-local layout, not a component prop. |
| `Form(_ configuration:)` / `FormStyle` protocol | — (out of scope v1) | Only the default grouped style is exercised; no custom-style plumbing. |
| `controlSize` / `.tint(_:)` | — | Non-sizable; `Form` has no tint surface. |

**Section**

| SwiftUI init | React prop | Notes |
|---|---|---|
| `Section(_:content:)` — `String`/`LocalizedStringKey` title | `title?: string` | String-header convenience; routes through `TextLabel` into the header `Text` (ADR-0028). Mutually exclusive convenience for `header`. |
| `Section(content:header:footer:)` | `header?: ReactNode`, `footer?: ReactNode` | `header` supersedes `title` if both are given. A bare string routes through `TextLabel`; any other node passes through unwrapped. |
| `Section(content:header:)` / `Section(content:footer:)` | subset of the above | Header-only / footer-only, by omitting the other prop. |
| `Section(content:)` | `header`, `footer`, `title` all omitted | Bare card of rows — no `aria-labelledby`, no `aria-describedby`. |
| `{ … }` content closure | `children: ReactNode` (required) | The rows. `Section` auto-inserts hairline separators between direct children (see Anatomy). |
| `.font(_:)` / `.foregroundStyle(_:)` on the header | `labelProps?: LabelProps` | Per-instance typography override forwarded to the header's internal `Text` (token-backed axes only, ADR-0028); applies only when the header resolves to a `string`. |
| `Section(_:isExpanded:content:)` / `init(isExpanded:content:header:)` (collapsible) | — (out of scope v1) | Not exercised (a `List`-sidebar affordance); would introduce a controlled `expanded`/`defaultExpanded`/`onExpandedChange` triad — deferred, see Out of scope. |
| `init(header:content:)` / `init(footer:content:)` / `init(header:footer:content:)` (deprecated) | — | Superseded by `content:header:footer:`; not surfaced. |

**Form.Body** (Liquidify composition addition — no SwiftUI init)

| Construct | React prop | Notes |
|---|---|---|
| `Form.Body` | `children: ReactNode` (required), `aria-labelledby?: string`, `aria-describedby?: string` | Header/footer-less opaque card; auto-inserts hairline separators between direct children, exactly like `Section`'s card. No `title`/`header`/`footer`. **children role: `content`.** A caller-supplied `aria-labelledby`/`aria-describedby` is preserved; when `Form` also wires in an adjacent `Header`/`Footer`'s id, the two are MERGED (caller value first, injected id space-appended, deduped) rather than overwritten — see Accessibility. Rows are `LabeledContent`s, which own their own two-slot layout. |
| `Form.Header` | `children: ReactNode` (required), `labelProps?: LabelProps`, `id?: string` | Composable section header: `string`→`TextLabel` (headline/secondary), `ReactNode` passthrough. **children role: `label`.** Placed before a `Body`, `Form` wires the Body's `aria-labelledby` to this region's `id` — a caller-supplied `id` is preserved and used as the wiring target; only an omitted `id` is generated. |
| `Form.Footer` | `children: ReactNode` (required), `labelProps?: LabelProps`, `id?: string` | Composable section footer: `string`→`TextLabel` (caption/secondary), `ReactNode` passthrough. **children role: `label`.** Placed after a `Body`, `Form` wires the Body's `aria-describedby` to this region's `id` — same caller-`id`-preserved posture as `Form.Header`. |

`FormBodyProps`/`FormHeaderProps extends ControlProps<HTMLDivElement>`
(ADR-0023, charter §4): plain presentational bases — no `material`/`perf`, no
`tint`, no `size`, no value-control marker. `ref` targets the rendered
`role="group"` (`Body`) / plain (`Header`/`Footer`) `<div>`. `Form.Header`/
`Form.Footer` share `FormHeaderProps`; a caller-supplied `id` is preserved
(see the prop-map notes above), never clobbered by `Form`'s auto-wiring.
`FormBodyProps` and `FormHeaderProps` are exported from the package root
alongside `FormProps`/`SectionProps`/`FormPageBackground` (audit §7 P2) — the
compound sub-components are part of the public API, so their prop types are
independently importable for JSX prop typing.

`FormProps`/`SectionProps extends ControlProps<HTMLDivElement>` (ADR-0023,
charter §4): both are plain presentational bases — no `material`/`perf`, no
`tint`, no `size`; `ref` targets the `role="group"` root `<div>` on each.
Neither component carries a value-control marker (ADR-0015/0017): `children`
(+ `title`/`header`/`footer`/`pageBackground`) is one-directional display
content, not controlled state, on either `Form` or `Section` — every row
control composed into `children` is independently controlled and owns its own
value/checked + default + onChange triad entirely on its own. `Form.children`
is role `items` (strict direct-slot, see the prop-map row above);
`Section.children` is role `content`.

## States

Neither `Form` nor `Section` has an interactive or runtime state machine of
its own — each is a pure function of its props, re-evaluated on every render,
mirroring `GroupBox`/`LabeledContent`'s posture. Their "states" are the
mutually exclusive content/layout shapes actually exercised (or structurally
valid) per the reference:

**Form**

| State | Condition | Behaviour |
|---|---|---|
| `background-grouped` | `pageBackground="grouped"` (default) | Root paints the opaque page fill (`--lq-color-bg-primary`); Apple's own default appearance, not exercised by the demo capture but the documented default. |
| `background-hidden` | `pageBackground="hidden"` | Root is transparent; host backdrop shows through the inter-section gaps — the exact shape of `refs/sim/form/{light,dark}/01-top.png`. |

**Section**

| State | Condition | Behaviour |
|---|---|---|
| `title-only` | `title` (or a string `header`) supplied, `footer` absent | Header renders, no footer region; card carries `aria-labelledby`, no `aria-describedby` — the `"Profile"` shape. |
| `header-and-footer` | `header` and `footer` both supplied | Both regions render; card carries both `aria-labelledby` and `aria-describedby` — the `"Preferences"` shape. |
| `header-only` | `header`/`title` supplied, `footer` absent | Same as `title-only` when the header is a string; also covers a `ReactNode` header (untested combination in the reference — inference, orthogonal to the header-shape/footer-presence axes). |
| `footer-only` | `footer` supplied, `header`/`title` absent | No header region, no `aria-labelledby`; footer renders with `aria-describedby` wired — valid per the prop shape, not exercised by the demo (inference). |
| `bare` | none of `title`/`header`/`footer` supplied | No header or footer region; card carries neither `aria-labelledby` nor `aria-describedby` — an intentionally unnamed, undescribed group. |
| `single-row` | exactly one direct child in `children` | No separator drawn (a lone row has no sibling to divide from). |
| `multi-row` | two or more direct children in `children` | `N − 1` hairline separators drawn, one above every child but the first — the `"Profile"` (2 rows, 1 divider) and `"Preferences"` (2 rows, 1 divider) shape, `refs/sim/form/{light,dark}/01-top.png`. |

The header/footer-shape axis and the row-count axis are orthogonal — any
combination is valid. The reference exercises `title-only` + `multi-row` and
`header-and-footer` + `multi-row`; `header-only`, `footer-only`, `bare`, and
`single-row` are valid, uncited combinations (inference, flagged as such).

Full transition matrix: because neither component holds internal state, every
transition is prop-driven or structural only — any state above may go to any
other on the next render (e.g. a caller re-renders `title-only` →
`header-and-footer` as a footer is added, `background-hidden` →
`background-grouped` as a host toggles the page fill, or `single-row` →
`multi-row` as a second row is appended to `children`, which redraws the
separator set). There is no state to persist across a re-render; each render
is independently and fully determined by its props, identical to
`GroupBox`/`LabeledContent`'s transition model.

## Sizes

**Not sizable.** `FormProps`/`SectionProps extends ControlProps<HTMLDivElement>` (ADR-0023) —
no `size` axis on either component; the demo exercises no `.controlSize`/
`SizeSweep` for `Form` or `Section` (ADR-0018/0020), so no `FormSize`/
`SectionSize` type is authored. Embedded row controls (`Picker`, `Toggle`,
`Slider`) carry their own independent size scale
(`mini · small · regular · large · xlarge`) — never inherited from, or
exposed by, `Form`/`Section`. Neither component has an interactive hit target
of its own to clamp — neither is focusable (see Accessibility) — so
`--lq-hit-target-touch` does not apply to either directly; any focusable row
control composed into `children` clamps its own hit target independently.

## Interaction

- **Controlled: no**, on either component (ADR-0015/0017 marker). `Form` and
  `Section` hold no `value`/`checked` state, no `defaultValue`, and no
  `onChange` — `children` (plus the display props above) flows one direction
  (props → render) on both. The `controlled_props` checker does not fire on
  either — the source omits the value-control marker entirely, and rightly
  so: every row control inside is independently controlled and owns its own
  triad. (The only place a controlled triad *could* enter is a future
  collapsible `Section`'s `expanded`/`defaultExpanded`/`onExpandedChange` —
  out of scope v1, see Out of scope.)
- **Pointer / keyboard / drag:** none intrinsic on either component. Neither
  `Form` nor `Section` is actionable — no gesture, no `tabindex`, no keys do
  anything at the container level. Every observable interaction on a Form
  screen belongs to a row control: `Picker`'s menu popover
  (`refs/sim/form/{light,dark}/02-picker-open.png`), `Toggle`'s switch knob
  slide, `Slider`'s thumb drag — each owns its own gesture and focus
  semantics entirely; `Form`/`Section` contribute none.
- **Focus order:** both are excluded from the tab sequence themselves (no
  `tabindex`); row controls inside `children` are reached in natural DOM
  order, `Section`-by-`Section`, row-by-row, matching their visual top-to-
  bottom order.
- **Motion:** none of either component's own. Content is static once laid
  out — no entrance, loop, or state-transition animation on the page fill,
  card, header, footer, or separators
  (`refs/sim/form/{light,dark}/01-top.png` shows only settled cards in both
  themes). `prefers-reduced-motion` has nothing to suppress on `Form`/
  `Section` themselves; a `Picker`'s menu spring-in, a `Toggle`'s thumb
  slide, and a `Slider`'s thumb drag each follow their own component's
  motion and reduced-motion behaviour.

## Accessibility

- **`Form` role:** `role="group"` on a plain `<div>` — **not** a native
  `<form>` landmark. SwiftUI `Form` is a layout grouping for a settings
  screen, not an HTML submission form: there is nothing to submit, no
  `action`, no `method`. Rendering a semantic `<form>` would incorrectly
  imply submit semantics (a native "press Enter to submit" affordance, form-
  association for nested inputs) that this component never provides.
  `role="group"` carries no implicit accessible name; `Form` exposes no
  labelling prop of its own in v1 — a caller that needs the whole screen
  named wraps `Form` in its own labelled landmark.
- **`Section` role:** `role="group"` per section (WAI-ARIA `group` pattern —
  the same primitive `GroupBox` uses; no dedicated APG pattern exists for a
  titled settings section). `aria-labelledby` points at the header's `id`
  when `title`/`header` is supplied, so AT announces the group by its title
  ("Profile", "Preferences"); absent entirely when no header is supplied — an
  intentionally unnamed group, never synthesized from `children` (the
  `bare`/`footer-only` states).
- **Footer as description:** when `footer` is supplied, the card's
  `aria-describedby` points at the footer's `id`, so AT reads "Applies to
  this device only." as the group's description, not as a second heading.
  Absent entirely when no footer is supplied.
- **`Form.Body` naming — composed, not prop-driven, and MERGED, not
  overwritten (audit §7 A, High).** A `Form.Body` is an intentionally unnamed
  `role="group"` on its own. When a `Form.Header` sits immediately before it
  (or a `Form.Footer` immediately after) as a sibling `Form` child, `Form`
  injects the header/footer region's resolved `id` into the Body's
  `aria-labelledby`/`aria-describedby` — the same group-label/description
  treatment as a `Section`, reached by composition rather than by prop. A
  caller-supplied `aria-labelledby`/`aria-describedby` on the `Body` is
  **preserved**: the injected id is space-appended to it (deduped if already
  present), never overwrites it — so a caller-labelled `Body` composed next to
  a `Form.Header` ends up named by both IDREFs. Ids are derived from a single
  stable `useId()` suffixed by child index unless the adjacent `Form.Header`/
  `Form.Footer` carries its own caller-supplied `id`, in which case that `id`
  is preserved and used as the wiring target instead of a generated one
  (`Form` never clobbers a caller `id`). A `Body` with no adjacent
  `Form.Header`/`Form.Footer` and no caller-supplied aria prop carries neither
  attribute; the association is strictly nearest-sibling (a header names the
  Body at the next index, a footer describes the Body at the previous index),
  so multiple `Header`/`Body` pairs each wire independently and re-resolve
  correctly when reordered or when a pair is inserted between two existing
  pairs (each render recomputes wiring from the current child order — no
  stale-frame risk, since neither component holds internal state).
- **Ref target (charter §4).** `Form`, `Section`, `Form.Body`, `Form.Header`,
  and `Form.Footer` all forward `ref` as `Ref<HTMLDivElement>` (narrowed from
  the inherited `Ref<HTMLElement>` default), targeting the rendered
  `role="group"` / plain `<div>` documented above on each — never a widened
  ancestor type.
- **Header: group-label, not heading.** The iOS AX read-back exposes section
  headers as `Heading` (`sim-brief.md`'s a11y tree). This spec deliberately
  maps the header to a **group label via `aria-labelledby`**, not
  `role="heading"`, for parity with `GroupBox`'s identical label treatment —
  a `Section` header is exposed the same way a `GroupBox` title is. Also
  exposing it as a heading (to match the iOS outline) is deferred — see Out
  of scope.
- **Row separators:** drawn by the shared `<Divider>` (`role="separator"`,
  `aria-orientation="horizontal"`) rather than a decorative `aria-hidden`
  element — the WAI-ARIA `separator` primitive, reusing the catalog's one
  separator component so a `Section` divider is exposed exactly as a
  standalone `Divider` is. Non-focusable (the static separator pattern, no
  `tabindex`), so it adds no tab stop between rows.
- **Focus order:** neither `Form` nor `Section` is focusable and neither
  takes a tab stop (no `tabindex` on either root; ADR-0019). Row controls are
  reached in natural DOM order and own their own focus/keyboard semantics
  entirely.
- **Keyboard map:** none at either container level — nothing to operate on
  `Form` or `Section`. Each row control carries its own key map (`Picker` =
  menu, `Toggle` = Space, `Slider` = arrow keys).
- **Color-only (ADR-0019):** not applicable to either component — neither
  conveys state via colour; the header/footer secondary-grey treatment is
  pure visual hierarchy, never the sole carrier of meaning.
- **Contrast:** follows Apple HIG label-colour pairings (primary row text,
  secondary header/footer text, vs. the opaque grouped-fill card); per
  ADR-0005 the e2e axe gate (`runAxeWithHigPolicy`) downgrades
  `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via plain element/class
selectors and `data-*` attribute selectors, never inline `style`.

### Form — spacing / geometry

- `--lq-form-pad` — the single padding token feeding both axes of the `Form`
  root's page-level inset around the `Section` stack (ADR-0026
  `padding_symmetry`), composed from `--lq-space-*`. `Form` has no thumb/
  track — it is a padded stack sized to its content — but the checker's
  two-axis contract still applies uniformly across the catalog, mirroring
  `GroupBox`/`LabeledContent`'s vestigial-anchor pattern:
  - `--lq-form-track-h` — vestigial checker anchor (never applied to
    layout).
  - `--lq-form-thumb-h` — vestigial: `track-h − 2·pad` (checker reads it;
    never applied).
  - `--lq-form-hpad` — pure alias of `pad` (the horizontal inset the root's
    own content padding actually uses).
- `--lq-form-gap` — the vertical gap between direct children (typically
  `Section`s), composed from `--lq-space-*`
  (`refs/sim/form/{light,dark}/01-top.png` inter-card gap).

### Form — colour

- **Page fill (`pageBackground="grouped"`, default):** `--lq-color-bg-primary`
  — the nearest existing token to Apple's `systemGroupedBackground` (the
  page-level grouped fill, one shade apart from the card's
  `secondarySystemGroupedBackground`, reusing the same primary/secondary pair
  `GroupBox`'s nested-elevation step already established).
- **`pageBackground="hidden"`:** no fill painted; the host backdrop shows
  straight through the inter-section gaps, exactly as
  `refs/sim/form/{light,dark}/01-top.png` — the demo's exercised shape.

### Card — spacing / geometry (shared `.lq-card`)

The card fill/radius/inset shared by `Section` and `Form.Body` lives on the
shared `.lq-card` base (`shared/card.tsx`):

- `--lq-card-pad` — the single padding token feeding both axes of the card's
  row-content inset (ADR-0026 `padding_symmetry`), `--lq-space-16`. Same
  vestigial-anchor contract as `Form`:
  - `--lq-card-track-h` — vestigial checker anchor (never applied to layout).
  - `--lq-card-thumb-h` — vestigial: `track-h − 2·pad` (checker reads it;
    never applied).
  - `--lq-card-hpad` — pure alias of `pad`; the card's `padding-inline` also
    insets the full-width row `<Divider>` to the row's text column (see
    Anatomy).
- `--lq-radius-14` — the card corner radius (see Section colour below).

### Section — spacing / geometry

- `--lq-section-pad` — the header/footer inset token feeding both axes
  (ADR-0026 `padding_symmetry`), composed from `--lq-space-*`, held to the same
  `--lq-space-16` value as `--lq-card-pad` so the header/footer text lines up
  with the card's row column. Same vestigial-anchor contract as `Form`:
  - `--lq-section-track-h` — vestigial checker anchor (never applied to
    layout).
  - `--lq-section-thumb-h` — vestigial: `track-h − 2·pad` (checker reads it;
    never applied).
  - `--lq-section-hpad` — pure alias of `pad`; feeds the horizontal
    (`padding-inline`) padding of the header/footer regions, matching the
    card's own inset.
- `--lq-section-vpad` — the header/footer **vertical** (`padding-block`)
  inset, `--lq-space-8` — smaller than the horizontal `hpad` by default.
- `--lq-section-header-gap` — the vertical gap between the header text and
  the card's top edge.
- `--lq-section-footer-gap` — the vertical gap between the card's bottom edge
  and the footer text.
- `--lq-radius-14` — the card corner radius, shared verbatim with `GroupBox`
  (0.875rem; confirmed the nearest existing scale member to the render's
  medium continuous radius — token scale `4 · 6 · 8 · 10 · 14 · 22 · pill`,
  no gap here).

### Section — colour

- **Card fill:** `light-dark(--lq-color-bg-secondary,
  --lq-color-system-gray-5-default-dark)` on the shared `.lq-card` — white in
  light (the same secondary-grouped fill token `GroupBox` uses), `#2C2C2E` in
  dark (two steps darker than the gray-3 the row divider uses, so the card sits
  clearly below its rows). `--lq-color-bg-secondary` alone has no scheme-aware
  pair (see the known token-scale gap below), hence the explicit dark grey.
- **Row separator:** the shared `<Divider>` component drawn before every
  direct card child but the first — its own hairline colour/thickness/radius/
  margin, with no Section-local style override; the card's `padding-inline`
  alone insets it to the row's text column (see Anatomy).
- **Header text:** `--lq-color-label-secondary` at `--lq-font-size-headline`,
  semibold (`Text` `variant="headline"` `color="secondary"`) — prominent,
  secondary grey (dark-grey on light / light-grey on dark via `light-dark()`),
  title-case (the component never uppercases its content — the string is
  rendered verbatim), "Profile"/"Preferences"
  (`refs/sim/form/{light,dark}/01-top.png`). Sized up from the sim's footnote
  by deliberate product decision (see ## Anatomy).
- **Footer text:** `--lq-color-label-secondary` at `--lq-font-size-caption1`
  (`Text` `variant="caption"` `color="secondary"`) — caption-size, secondary
  grey, matching "Applies to this device only."
- **Row content (label/value/thumb/track colours):** owned entirely by the
  row control rendered into `children` (e.g. `LabeledContent`'s own
  `--lq-color-label-primary`/`-secondary`), never by `Section`.
- **Known token-scale gap (inherited, out of scope):**
  `--lq-color-bg-primary`/`-secondary`/`-tertiary` are flat single values
  with **no scheme-aware `-light`/`-dark` pair** (unlike
  `--lq-color-label-*`), so neither `Form`'s page fill nor `Section`'s card
  fill inverts with theme today — the authentic dark-mode card render is a
  distinct `≈ #1C1C1E`, unreachable with the current flat value. The same gap
  `GroupBox`'s spec already flagged (its Tokens §Colour); this spec uses the
  nearest existing tokens as-is, per that precedent, rather than inventing a
  new global token here (see Out of scope).
- **`-ic` increased contrast** (ADR-0019) is colour-only and automatic via
  the token cascade — every colour token referenced here has an `-ic`
  sibling; neither component does anything extra (though the flat-value gap
  above means the fill tokens' `-ic` siblings are equally scheme-unaware
  today).

### Glass

Neither `Form` nor `Section` references any `var(--lq-glass-*)` token — both
render no glass material of their own (confirmed opaque-but-material-less,
`refs/sim/form/{light,dark}/01-top.png` both themes: stripes absent inside
every card). `useGlass()` is called on both, only to satisfy the
obligatory-glass contract (ADR-0012 D3), never to apply `lq-glass`. Any token
gap is closed by adding a semantic token to `@liquidify/tokens` and amending
this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both light
and dark schemes are required (both cited above for every colour token, with
the noted background-fill gap). Neither `Form` nor `Section` carries a
component-owned interactive platform delta — neither is focusable, and
neither has a touch hit-target of its own to clamp; any focusable row control
composed into `children` clamps its own hit target per its own spec. The only
platform axis either component exercises is typography/colour scheme,
resolved uniformly via `light-dark()` where the underlying tokens support it,
identical to `GroupBox`/`LabeledContent`'s platform posture.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop (neither component has
one). The matrix asserts every (platform, viewport) cell is visited by the
e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `Form`: https://developer.apple.com/documentation/swiftui/form
- SwiftUI `Section`: https://developer.apple.com/documentation/swiftui/section
- Apple HIG "Lists and tables" (grouped-list guidance, the closest design-intent
  analogue to a grouped `Form`): https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- No dedicated Apple HIG page exists for `Form`/`Section` themselves (unlike
  Progress Indicators or Sliders); design intent is distilled from the
  SwiftUI API docs (ADR-0005), the same posture `GroupBox`/`LabeledContent`
  take for their own undocumented SwiftUI analogues.

Initial Playwright coverage captures the `Layout` and `Content` StorySections
(light + dark) on Chromium across the five viewport widths as full-viewport
screenshots. Device-emulated `ios`/`ipados` projects are a v0.1 follow-up
(LQ-tbd), consistent with the rest of the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   `Layout` and `Content` StorySections (light + dark) are captured on
   Chromium across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `padding_symmetry.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `css_namespaced.py`, `theme_aware_color.py`, `story_sections.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, and `mutation_probe.py` all green
   (`FormProps`/`SectionProps extends ControlProps<HTMLDivElement>`; neither declares
   `material`/`perf`/`size`/`tint`; `useGlass()` called every render on both,
   `lq-glass` never applied, while `Section`'s card and `Form`'s
   `pageBackground="grouped"` root always paint their opaque fills).
6. `role="group"` is present on both `Form`'s and every `Section`'s root; the
   `Form` root carries no `tabindex` and no native `<form>` element is
   rendered — verified by a unit test.
7. `aria-labelledby` on a `Section` card points at the header's `id` when
   `title`/`header` is supplied and is absent entirely when both are omitted;
   `aria-describedby` points at the footer's `id` when `footer` is supplied
   and is absent entirely when omitted — verified by a unit test covering all
   five header/footer shapes (`title-only`, `header-and-footer`,
   `header-only`, `footer-only`, `bare`).
8. A `Section` with `N` direct row children renders exactly `N − 1` hairline
   separators, none above the first row and none below the last — verified
   by a unit test at `N = 1` (`single-row`, zero separators) and `N = 2`
   (`multi-row`, one separator).
9. `Form.Section` is reference-identical to the standalone `Section` export
   (`Form.Section === Section`) — verified by a unit test.
10. `pageBackground` defaults to `"grouped"` when omitted; `"hidden"` paints
    no page fill — verified by a unit test asserting the computed background
    differs between the default and `pageBackground="hidden"`.

## Out of scope

- **A form-presentation-style axis (SwiftUI `.formStyle(_:)`)** — not
  implemented in v1; `pageBackground` is `Form`'s only presentational axis
  (see Variants). A prior draft modelled this as `formStyle` on `FormProps`,
  but the prop was never declared in code — pure spec drift (audit §6.10),
  removed here. If a form-presentation-style axis is ever added, it is named
  `variant` per charter §6 (the SwiftUI `.formStyle(_:)` → React naming
  convention every other component in the catalog follows) — never
  reintroduced as `formStyle`.
- **`FormStyle` custom style plumbing** — only the default grouped
  presentation is authored; no custom `FormStyle` protocol surface ships.
- **Collapsible `Section`** — SwiftUI's `Section(_:isExpanded:content:)` is a
  `List`-sidebar affordance, not exercised by the reference, and would
  introduce a controlled `expanded`/`defaultExpanded`/`onExpandedChange`
  triad. Deferred entirely in v1.
- **Section header also exposed as `role="heading"`** — the header maps to a
  group label (`aria-labelledby`) only, for parity with `GroupBox`; a
  dual heading+label exposure to match the iOS AX outline is deferred
  pending a concrete accessibility need.
- **Native `<form>` submission semantics** — deliberately never rendered;
  `Form` is a layout grouping, not an HTML submission form (see
  Accessibility).
- **`Density` StorySection / a row-density prop** — `sim-brief.md` floated
  `Density` (`STORY_SECTION_VOCAB`) as an optional axis for grouped-vs-inset
  row spacing; neither `Form` nor `Section` exposes a density prop in v1, so
  no `Density` StorySection ships.
- **Scheme-aware grouped-background tokens** — `--lq-color-bg-primary`/
  `-secondary`/`-tertiary` are currently flat, non-`light-dark()` values (see
  Tokens); this spec uses the nearest existing tokens as-is, the same
  precedent `GroupBox`'s spec set. Adding
  `--lq-color-bg-primary-{light,dark}` / `--lq-color-bg-secondary-{light,dark}`
  to `@liquidify/tokens` (mirroring the existing `--lq-color-label-*`
  convention) is tracked as a shared follow-up (LQ-tbd), not this spec.
- **Bare non-slot rows directly inside `Form`** — `Form.children` is role
  `items` (strict direct-slot, see the SwiftUI → React prop map): only
  `Section` / `Form.Body` / `Form.Header` / `Form.Footer` are documented
  slots. A bare row composed directly into `Form` (skipping `Section`) still
  renders (pass-through — `Form`'s own gap/fill choreography is designed
  around `Section`/`Body` boundaries, but nothing filters the node), and logs
  a dev-mode `console.error`; the reference never exercises this shape and it
  remains an uncited, unsupported composition in v1.
- **Nested `Section` inside `Section`** — not exercised by the reference (no
  `GroupBox`-style nested-elevation step is defined for `Section`); behaviour
  is undefined in v1.
- **`asChild` / Slot composition** — omitted on both components: their
  anatomies (an optional header/footer around a fixed card, and a stack of
  arbitrary children) have no single mergeable root semantics beyond that
  composition (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — moot; neither component has a glass surface or
  motion to shade (ADR-0011).
- **`DemoSection` wrapper chrome** — the outer dashed-border "Grouped form"
  card visible in the sim frames is demo-harness scaffold, not part of
  `Form`, and is not reproduced by this component.

---

**Spec sign-off:** Juan Chavez · 2026-07-07 · LQ-tbd
