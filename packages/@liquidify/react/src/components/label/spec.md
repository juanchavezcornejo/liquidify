# Label

A static, non-interactive icon + title pairing — the web analogue of SwiftUI
`Label`. Like `LabeledContent` and `Divider`, Label renders **no Liquid Glass
material of its own**: it is a plain presentational primitive, the canonical
building block for menu rows, list items, and buttons that need an icon
beside their text.

This build skipped the simulator-reference pipeline (no `refs/sim/label/`
capture) per explicit human instruction. The authoritative inputs are the
`tmp/refs/label.md` SwiftUI vocabulary bundle (doc-fetcher) and the
already-approved, already-implemented `label.tsx`; this spec documents that
implementation as built, not a design proposal preceding it (see Out of
scope for what that means for visual-parity grading).

**Phase 3 migration (charter conformance):** the typography seam is renamed
`titleProps` → `labelProps` (charter §2, BINDING — the catalog-wide seam
name) with no compatibility alias, the public `LabelTextProps` type alias is
removed in favor of the shared `shared/text-label` `LabelProps` seam type
(charter §2.2), and the inherited `ref` narrows from `Ref<HTMLElement>` to
`Ref<HTMLSpanElement>` (charter §4, targeting the root `<span>`). See the
SwiftUI → React prop map and Acceptance criteria below for the conforming
shape.

## Purpose

Pair a leading icon with a title so the two read as one unit — the "gear +
Settings" row in a sidebar, the "trash + Delete" row in a context menu, the
"star + Favorites" tab. SwiftUI's `Label` is used pervasively in lists,
menus, toolbars, and buttons; its entire contract is that **every**
initialiser requires both a title and an icon, and presentation (which of
the two is visually shown) is a separate concern — the `labelStyle(_:)`
view modifier, not the initialiser (`tmp/refs/label.md` §Initialisers).

Label is **purely presentational and non-interactive**: no gesture, no
focus, no controlled/uncontrolled duality (see Interaction), and no glass
material on the root. `title` and `icon` are one-directional display
content, the same posture `LabeledContent`/`GroupBox`/`Divider` take.

The one SwiftUI invariant this component exists to preserve: **the title is
always the accessible name, even when the visual style hides it**
(`tmp/refs/label.md` §Accessibility — "`.iconOnly` still exposes the title
as the accessible label"). This is why `title` is required and `icon` is
not — a `Label` with no title is not a valid instance in either SwiftUI or
this component.

## Anatomy

DOM root is a single non-interactive `<span data-variant={variant}
class="lq-label">` (`label.tsx:148`) — an inline-flex row. There is no
separate "moving element": Label is fully static, like
`LabeledContent`/`GroupBox`/`Divider`; nothing repositions, resizes, or
transitions.

The root calls the glass engine seam (`useGlass({ material: "clear", perf:
"low" })`) to satisfy the obligatory glass contract (ADR-0012 D3), but
**never applies** `lq-glass` or spreads its returned props — Label is
material-less by construction, identical to `LabeledContent`'s and
`Divider`'s posture. There is no glass surface anywhere in this component.

Inside the root, in fixed leading→trailing order:

1. **Icon** (`.lq-label-icon`, `aria-hidden="true"`) — the caller's `icon:
   ReactNode`, decorative. Rendered only when `variant !== "titleOnly"` AND
   `icon != null`; dropped entirely (not merely hidden) in `variant
   ="titleOnly"` (`showIcon` in `label.tsx:141`).
2. **Title** (`label.tsx:154-158`) — the caller's `title: ReactNode`,
   always rendered, wrapped in one of two classes:
   - `.lq-label-title` (`variant="titleAndIcon"` / `"titleOnly"`) — visible,
     `display: inline-flex; min-width: 0`.
   - `.lq-label-visually-hidden` (`variant="iconOnly"`) — clipped to a 2×2pt
     box via `clip-path: inset(50%)` (the same technique
     `.lq-link-visually-hidden`/`.lq-gauge-visually-hidden` use verbatim,
     `styles.css:5929-5939`), **not** `display: none` and **not**
     `aria-label` on the root — the title node stays in the DOM and in the
     accessibility tree.

   The title itself routes through the shared `TextLabel` guard
   (`shared/text-label.tsx`, ADR-0028): a `string | number` title renders
   through an internal `Text` (`as`, `variant="body"`, `color="primary"`,
   `{...labelProps}` spread last so a consumer override wins); any other
   `ReactNode` passes through unwrapped so the caller keeps ownership of its
   own typography (no double-`.lq-text` nesting).

`data-variant` on the root is a structural/query marker (test-selector and
future-extensibility hook) — the actual visual difference between the three
variants is realised in `label.tsx` (conditional icon rendering, title
class swap), **not** by a `.lq-label[data-variant="…"]` CSS rule; no such
attribute selector exists in `styles.css` today (contrast `.lq-button
[data-variant="…"]`, which does drive fill/border).

**`children` role (charter §8):** none. Label takes no `children` prop at
all — its content flows exclusively through `title` (required) and `icon`
(optional). This is a declared axis for the `children_role` gate, not an
omission: SwiftUI's `Label` initialisers accept `title`/`icon` arguments,
never freeform child content, and this component preserves that shape.

The forwarded `ref` (charter §4) is typed to the concrete rendered root
element — `Ref<HTMLSpanElement>` — and always targets the outer
`<span class="lq-label">`, regardless of the title's `as` axis (which only
ever changes the *title's* element, never the ref root).

The shipped `Presentational/Label` Storybook page (`label.stories.tsx`)
draws its single `Default` story from `STORY_SECTION_VOCAB`'s `Styles`
convention: a `Row` sweeping the three `variant` values side by side
(`titleAndIcon`/`iconOnly`/`titleOnly`), each instance sharing the same
`title="Settings"` + gear `icon`. `argTypes` exposes `title` (text control),
`variant` (radio over the three values), `as` (select over the supported
title elements), and hides `icon`/`labelProps` from the Controls table
(object-shaped, no meaningful literal control).

## Variants

`variant?: "titleAndIcon" | "iconOnly" | "titleOnly"`, default
`"titleAndIcon"`. Resolved by conditional rendering in `label.tsx`, mirrored
onto the root as `data-variant` for query/test purposes (see Anatomy — no
CSS attribute selector currently reads it).

| Variant | SwiftUI analogue | Description |
|---|---|---|
| `"titleAndIcon"` (default) | `.labelStyle(.automatic)` / `.labelStyle(.titleAndIcon)` | Icon then title, both visible, `--lq-label-gap` between them. `DefaultLabelStyle` is context-driven but resolves to "both" in every reference use; `TitleAndIconLabelStyle` is its explicit form. |
| `"iconOnly"` | `.labelStyle(.iconOnly)` | Icon visible; title still rendered but visually hidden (`.lq-label-visually-hidden`) so it remains the accessible name — VoiceOver reads the title even though nothing shows it. |
| `"titleOnly"` | `.labelStyle(.titleOnly)` | Title visible; icon dropped entirely from the DOM (not merely hidden) — no `icon` prop value ever reaches the render in this variant. |

There is no `tint`, no `size`, and no `material`/`perf` prop — `LabelProps
extends ControlProps<HTMLSpanElement>` (ADR-0023), not `TintableControlProps`,
`SizedControlProps`, or `PresentationalProps`. Nothing in `tmp/refs/label.md`
exposes a tinted, sized, or material-tunable label; SwiftUI's own `Label`
carries no such axis either (colour/size come from the ambient environment
or an enclosing control, never a `Label`-local modifier in the vocabulary
bundle). The `<HTMLSpanElement>` type argument (charter §4) narrows the
inherited `ref?: Ref<HTMLSpanElement>` to the concrete root element Label
always renders — no other `@liquidify/react` component's `ControlProps`
extension left this generic at its untyped `HTMLElement` default other than
TextField, which narrowed it first (audit §7 cross-component item 7).

The typography seam is named `labelProps` (charter §2, BINDING — the one
name every catalog component uses for its per-instance `Text` override,
spread last). Label was previously the sole catalog component naming this
seam `titleProps` with its own public `LabelTextProps` alias; both are gone
as of this migration — `LabelTextProps` is no longer exported from the
package entry point (charter §2.2). A consumer that needs the seam's shape
reaches it structurally via `LabelProps["labelProps"]`.

### SwiftUI → React prop map

`as` changes only the primitive title's inner Text element. Both enclosing
wrappers remain spans; `ref` always targets the outer span. The accepted
TextElement union is retained for compatibility. Choose phrasing content such
as `span`, `strong`, or `code` inside this composition; block elements and
`figcaption` do not fit these wrappers' HTML content model. For headings or
figure captions, compose the appropriate Heading/Figure outside Label instead.
Rich title content passes through unchanged and remains caller-owned. No root
polymorphism or automatic restructuring is implied.

| SwiftUI init / modifier (verbatim signature) | React prop / shape | Notes |
|---|---|---|
| `init(_ titleKey:, systemImage name:)` / `init<S>(_ title:, systemImage name:)` | `<Label title="Settings" icon={<Icon name="gear" />} />` | The two SF-Symbol convenience inits collapse to one `title` + one `icon` prop; `icon` accepts any `ReactNode` (not a name string) so the caller supplies a rendered `Icon`/custom glyph rather than a symbol-name lookup. |
| `init(_ titleKey:, image name:)` / `init<S>(_ title:, image name:)` | same `<Label title icon />` shape | Asset-catalog-image and SF-Symbol convenience inits are not distinguished in React — both are "pass a rendered icon node," so they map onto the same `icon` prop rather than two. |
| `init(@ViewBuilder title:, @ViewBuilder icon:)` | `title`/`icon` accept arbitrary `ReactNode` | The fully-custom ViewBuilder init is not a separate React overload — `title: ReactNode` and `icon?: ReactNode` already accept any element, covering this case without a second prop shape. |
| `init(_ configuration: LabelStyleConfiguration)` | — (Out of scope) | Style-plumbing internal, not app-facing; no React equivalent is exposed. |
| `.labelStyle(_:)` + `.automatic`/`.titleAndIcon`/`.iconOnly`/`.titleOnly` | `variant?: "titleAndIcon" \| "iconOnly" \| "titleOnly"` | A style *modifier* becomes one `variant` prop, never a fan of booleans (`showIcon`/`showTitle`). `.automatic` collapses into `"titleAndIcon"` (the default) since every reference use of `.automatic` resolves to showing both. |
| *(no title-only single-argument `Label(_:)` exists in SwiftUI)* | `variant="titleOnly"` (title always required as a separate prop) | SwiftUI has no bare-title initialiser (`tmp/refs/label.md` §Initialisers note); this component preserves that shape — `title` is a required prop regardless of `variant`, and `"titleOnly"` is a *presentation* choice, not a different constructor. |
| *(no analogue — web-only)* | `as?: TextElement`, default `"span"` | The HTML element the title's `Text` renders as (`span`/`div`/`p`/`b`/`strong`/`i`/`em`/`pre`/`code`/`sup`/`sub`) — a semantic-HTML affordance SwiftUI has no need for (it has no DOM). Applies only when the title is a `string`/`number` wrapped by `TextLabel`. |
| *(no analogue — web-only, ADR-0028/charter §2)* | `labelProps?: LabelProps["labelProps"]` (`Pick<TextProps, "variant" \| "weight" \| "color" \| "tint" \| "tracking" \| "transform" \| "italic" \| "lineHeight" \| "wrap">` — the shared `shared/text-label` Text seam) | Per-instance typography override for the title, spread last so an explicit value wins over the component default (`variant="body"`, `color="primary"`). Named `labelProps` (not `titleProps`) to match the catalog-wide seam name (charter §2); no public `LabelTextProps` alias — the shape is reachable via `LabelProps["labelProps"]`. |

**Controlled-triad splits:** none. Label has no `value`/`checked` and no
`onChange` — ADR-0015/0017's controlled-triad marker does not apply; it is a
pure, stateless function of `title`/`icon`/`variant`/`as`/`labelProps` (plus
standard passthrough props).

## States

Label has **no interactive or runtime state machine** — no
hover/press/focus/disabled state exists, since it is never focusable and
takes no gesture (see Interaction). It is a pure function of its props,
re-evaluated on every render, mirroring `LabeledContent`/`Divider`/
`GroupBox`'s posture. The only enumerated dimension is the `variant` axis
already tabulated under Variants — repeated here as the full transition
matrix, not a state machine:

| From \ To | `titleAndIcon` | `iconOnly` | `titleOnly` |
|---|---|---|---|
| `titleAndIcon` | — | valid | valid |
| `iconOnly` | valid | — | valid |
| `titleOnly` | valid | valid | — |

Every transition is prop-driven only: because Label holds no internal
state, any `variant` value may go to any other on the next render (e.g. a
caller re-renders a sidebar row from `"titleAndIcon"` to `"iconOnly"` when
the sidebar collapses to icon-rail width). There is no state to persist
across a re-render; each render is independently and fully determined by
its props, identical to `LabeledContent`/`Divider`/`GroupBox`'s transition
model.

## Sizes

**Not sizable.** `LabelProps extends ControlProps<HTMLSpanElement>`
(ADR-0023) — no `size` axis; geometry is fixed (the icon and title each
size to their own content,
gapped by the fixed `--lq-label-gap` token). `tmp/refs/label.md` exposes no
`controlSize`/size-sweep axis for `Label` either. Label has no interactive
hit target of its own to clamp — it is not focusable, takes no gesture, and
is not a tap/click target (see Interaction/Accessibility) — so
`--lq-hit-target-touch` (44pt) does not apply to it directly. If a caller
wraps a Label inside a focusable ancestor (a menu row, a `Button`), that
ancestor clamps its own hit target; Label contributes none.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). Label has no controlled or
  uncontrolled state at all — no `value`/`checked`, no `defaultValue`, no
  `onChange`. `title` and `icon` are **display content**, flowing one
  direction (props → render), the same static posture
  `LabeledContent`/`GroupBox`/`Divider` take. The `controlled_props`
  checker does not fire.
- **Pointer / keyboard / drag:** none intrinsic. Label is not actionable —
  no gesture, no `tabindex`, no keys do anything. If a caller wraps a Label
  inside an interactive ancestor (a `Button`, a menu-item row), that
  ancestor owns all gesture/keyboard/focus semantics entirely; Label adds
  none of its own.
- **Focus order:** excluded from the tab sequence itself — Label is never
  reached by `Tab` and never receives focus. Any focusable ancestor or
  sibling is reached by its own natural DOM position, unaffected by Label's
  presence.
- **Motion:** none. Label is a fully static icon+title pairing — no
  entrance, loop, hover, press, or state-transition animation.
  `prefers-reduced-motion` has nothing to suppress on this component — it
  renders no glass surface (no material to relight or refract) and
  triggers no in-component motion of its own.

## Accessibility

- **Accessible name:** always sourced from `title`, in every `variant` —
  this is the SwiftUI invariant `tmp/refs/label.md` calls out explicitly
  ("every `Label` initialiser mandates a title... guarantees a non-empty
  accessible name regardless of the visual `LabelStyle`"). `title` is a
  required prop precisely so this can never be violated.
- **Icon is decorative:** `.lq-label-icon` carries `aria-hidden="true"`
  unconditionally when rendered (`label.tsx:150`) — the icon contributes no
  separate accessibility-tree element and is never itself the accessible
  name source, matching SwiftUI's "the icon is decorative and contributes
  no separate a11y element by default."
- **`iconOnly` uses visually-hidden-but-present, not removal:** when
  `variant="iconOnly"`, the title is wrapped in `.lq-label-visually-hidden`
  (`clip-path: inset(50%)`, 2×2pt box, non-`static` positioning) rather than
  `display: none` or `visibility: hidden`. This is deliberate: a clipped-but
  -rendered node stays in the accessibility tree and is read by
  screen readers, while `display: none`/`visibility: hidden` would remove it
  from the tree entirely and silently break the accessible-name contract.
  `aria-label` on the root is likewise rejected as the mechanism — it would
  duplicate the title as a string annotation on a node whose *rendered*
  content is icon-only, decoupling the announced name from any DOM text a
  translation/zoom/find-in-page tool could locate; keeping the real title
  node in the DOM (merely clipped) keeps the accessible name anchored to
  real, findable content. This mirrors `.lq-link-visually-hidden`'s and
  `.lq-gauge-visually-hidden`'s identical technique elsewhere in the catalog.
- **`titleOnly` drops the icon entirely:** unlike `iconOnly`'s
  clip-not-remove treatment of the title, `titleOnly` removes the icon node
  from the DOM outright (`showIcon` false) rather than visually hiding it —
  correct because the icon is decorative and carries no accessible-name
  responsibility to preserve; there is nothing to keep in the tree.
- **Keyboard map:** none. Not focusable, not in the tab order — consistent
  with a non-interactive presentational pairing.
- **Focus order:** n/a for Label itself; see Interaction.
- **Color-only (ADR-0019):** not applicable — Label conveys no state via
  colour; the icon/title pairing carries no state at all.
- **Contrast:** follows Apple HIG label-colour pairings (primary label
  text); per ADR-0005 the e2e axe gate (`runAxeWithHigPolicy`) downgrades
  `color-contrast` to a warning, never a failure.
- No dedicated WAI-ARIA APG pattern governs an icon+title pairing; Label is
  a plain inline element with no role override, relying on the title's own
  text-node semantics for its accessible name (the same "no bespoke ARIA
  role needed" posture the WAI-ARIA `label` naming techniques document for
  visible-text accessible names).

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no
raw px or colour literals (ADR-0003/0025); resolution is via plain class
selectors, never inline `style` (`styles.css:5899-5939`).

- **`--lq-label-gap`** — the single icon↔title spacing token
  (`--lq-space-8`), applied as the inline-flex row's `gap`. This is the
  **only** Label-local custom property declared in `styles.css`. No
  `--lq-label-pad`/`-track-h`/`-thumb-h`/`-hpad` vestigial-anchor family is
  declared (contrast `LabeledContent`/`GroupBox`, which do declare a
  vestigial `-pad` anchor even with no real inset to protect): Label has no
  padded surface or thumb/track of any kind — it is an inline row sized to
  its own content with one gap, not a padded card — so
  `padding_symmetry.py` (ADR-0026) does not fire for this component (it
  only inspects comps that declare a `--lq-<comp>-pad` token, or derive a
  `track-h − 2·X` inset without one; Label does neither).
- **Visually-hidden clip geometry** (`.lq-label-visually-hidden`):
  `width`/`height: var(--lq-space-2)`, `margin: calc(var(--lq-space-2) *
  -1)` — the standard 2×2pt-clipped-box technique, token-driven, no raw
  units.
- **Title typography/colour:** owned entirely by the `Text` primitive the
  title routes through via `TextLabel` (ADR-0028), not by `.lq-label*`
  selectors — `variant="body"` resolves `--lq-font-size-body` /
  `--lq-line-height-body`; `color="primary"` resolves
  `light-dark(var(--lq-color-label-primary-light),
  var(--lq-color-label-primary-dark))`. A `labelProps` override substitutes
  any of these via `Text`'s own `data-variant`/`data-color` token
  selectors; Label itself owns no typography/colour tokens.
- **Icon:** whatever token surface the caller's own `icon` node carries
  (e.g. an `<Icon>`'s `--lq-icon-*` sizing/stroke tokens and `currentColor`
  fill) — Label imposes no icon-specific token of its own beyond the
  `aria-hidden` wrapper and the shared gap.
- **`-ic` increased contrast** (ADR-0019) is colour-only and automatic via
  the token cascade through the underlying `Text`'s `--lq-color-label-
  primary-{light,dark}` tokens, each carrying its own `-ic` sibling; Label
  does nothing extra.
- **No glass tokens.** Label references no `--lq-glass-*` surface token —
  it is material-less by construction (see Anatomy); `useGlass()` is called
  every render (ADR-0012 D3 obligatory contract) but its returned props are
  never applied.

Any token gap is closed by adding a semantic token to `@liquidify/tokens`
and amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override; both
light and dark schemes are required (both cited above for the title's
`light-dark()` colour token). Label carries **no component-owned platform
delta**: the same `--lq-label-gap`/`--lq-space-*`/`--lq-color-label-primary
-*` tokens resolve identically across all three platforms, and it has no
interactive hit target of its own to clamp (`--lq-hit-target-touch` does
not apply — a static, non-focusable pairing is never a tap target on any
platform).

The column headers below are **viewport breakpoints** (the canonical
labels `viewport_matrix.py` requires), NOT the `variant` prop. The matrix
asserts every (platform, viewport) cell is visited by the shipped
`label.e2e.spec.ts` screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

HIG/API references:
- SwiftUI `Label`: https://developer.apple.com/documentation/swiftui/label
- `init(_:systemImage:)`: https://developer.apple.com/documentation/swiftui/label/init(_:systemimage:)-2veqt
- `LabelStyle` / `labelStyle(_:)`: https://developer.apple.com/documentation/swiftui/labelstyle
  and https://developer.apple.com/documentation/swiftui/view/labelstyle(_:)
- No dedicated Apple HIG page exists for `Label` (unlike Progress Indicators
  / Sliders); design intent is distilled from the SwiftUI API docs
  (ADR-0005), the same posture `LabeledContent`/`GroupBox`/`Divider` take
  for their own undocumented SwiftUI analogues.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component
   branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green: `label.e2e.spec.ts` and
   `label.stories.tsx` are present and MUST be green; visual baselines exist
   (`label-default-<vp>.png` for every viewport in §Platforms). Perceptual-
   parity grading against an authentic demo-app render does not apply, since
   this build explicitly skipped the simulator-reference pipeline (no
   `refs/sim/label/` render to grade against — see Out of scope).
4. The mutation probe inserted in step 05 (once the test-authoring phase
   runs) was confirmed red before being removed; `Mutation-Probe:` trailer
   present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `shared_props_base.py`, `glass_required.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `no_default_export.py`, `no_raw_css_units.py`, `css_namespaced.py`,
   `theme_aware_color.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`,
   `viewport_matrix.py`, and `mutation_probe.py` all green (`LabelProps
   extends ControlProps<HTMLSpanElement>`; declares no
   `material`/`perf`/`size`/`tint`; no `--lq-label-pad` declared, so
   `padding_symmetry.py` does not fire for this component; `useGlass()`
   called every render, its props never applied — no glass surface).
6. `title` is a required prop (a TypeScript compile-time guarantee, not
   just a runtime check) — no `Label` instance can omit it, mirroring
   SwiftUI's own "every initialiser mandates a title" contract — verified
   by the type signature and a unit test asserting the rendered title text
   is present in the accessibility tree in all three `variant` values.
7. `variant="iconOnly"` keeps the title node in the DOM
   (`.lq-label-visually-hidden`, not `display: none`/absent) and it remains
   the element's accessible name — verified by a unit test using an
   accessible-name query (e.g. `getByRole`/`getByText` with
   `{ hidden: true }` or an axe/accessible-name assertion), not merely a
   visual/snapshot check.
8. `variant="titleOnly"` renders no `.lq-label-icon` node at all (not
   merely a hidden one) even when `icon` is supplied — verified by a unit
   test asserting the icon's absence from the DOM.
9. The icon wrapper carries `aria-hidden="true"` unconditionally whenever
   rendered (`titleAndIcon`/`iconOnly` with `icon` supplied) — verified by
   a unit test.
10. The root never carries the `lq-glass` class or any `data-glass-*`
    attribute — Label renders no glass surface — verified by a unit test
    asserting their absence.
11. A `string`/`number` `title` routes through `TextLabel` into an internal
    `Text` (`variant="body"`, `color="primary"`, overridable via
    `labelProps`); a non-primitive `ReactNode` `title` passes through
    unwrapped — verified by a unit test covering both shapes.
12. The typography seam is named `labelProps` (not `titleProps`) and its
    precedence is spread-last — an explicit `labelProps` value always wins
    over the component's computed default (charter §2 conformance) —
    verified by unit tests overriding both `color` and `variant`.
13. `ref` is typed `Ref<HTMLSpanElement>` and attaches to the rendered root
    `<span>` in a real, queryable DOM fixture (`document.contains`),
    regardless of the title's `as` value (charter §4 rule 4) — verified by
    unit tests using `createRef<HTMLSpanElement>()`.

## Out of scope

- **Simulator-reference capture** — this build explicitly skipped
  `/capture-reference` (no `refs/sim/label/{light,dark}/` frames, no
  `sim-brief.md`, no `understand.md`/`behavior.md`) per direct human
  instruction. Consequently `/check-component`'s perceptual-parity grading
  against an authentic demo-app render is **not applicable** for this
  component and is deferred — there is no reference render to grade
  against. If a `refs/sim/label/` capture is produced later, this spec
  should be revisited against it and any drift reconciled.
- **Shipped deliverables** — `spec.md` (this document), unit tests
  (`label.test.tsx`), e2e tests (`label.e2e.spec.ts`), Storybook stories
  (`label.stories.tsx`), and the package-entry export (`index.ts`) all ship
  with this build; none are outstanding.
- **Dedicated `systemImage`/`image` name-lookup props** — SwiftUI's
  convenience initialisers accept a symbol/asset **name** and resolve the
  glyph internally; this component instead accepts a pre-rendered `icon:
  ReactNode` (see SwiftUI → React prop map). A name-based icon-registry
  lookup prop is not exposed — the caller supplies its own `<Icon>` (or any
  node).
- **`LabelStyleConfiguration`/custom `LabelStyle` plumbing** — no custom
  style authoring surface is exposed; only the three built-in-equivalent
  `variant` values ship.
- **`tint`** — not exposed; no `.tint(...)` in the SwiftUI vocabulary bundle
  for `Label` itself (tinting, where present, belongs to an enclosing
  control like `Button`). `LabelProps extends ControlProps`, not
  `TintableControlProps`.
- **`size` axis** — non-sizable; no `controlSize` reference exists in
  `tmp/refs/label.md` (ADR-0018).
- **`asChild` / Slot composition** — omitted: Label's anatomy (icon slot +
  title slot) is a fixed two-slot composition with no single mergeable root
  semantics beyond that pairing (ADR-0016 applies `asChild` "where
  meaningful").
- **Icon-only Label with no title at all** — unsupported by construction:
  `title` is a required prop in every `variant`, including `"iconOnly"`
  (which hides it visually but never omits it). There is no escape hatch to
  construct a Label with no title, mirroring SwiftUI's own initialiser
  contract.
- **GPU shader passes** — moot; Label has no glass surface and no motion to
  shade (ADR-0011).

---

**Spec sign-off:** pending human review · 2026-07-11 · LQ-tbd
