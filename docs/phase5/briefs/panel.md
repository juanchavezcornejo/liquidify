# Panel — behaviour brief

Authoritative synthesis for the Phase 5 `panel` understand phase. Primary render
truth: `refs/sim/panel/{light,dark}/labeled--default.png` (authentic iOS-26
simulator, Diagonal backdrop, iPhone 17 Pro) plus the demo-app "Group Box"
screen source (`~/Projects/demo-app/Sources/Screens/Presentation/GroupBoxDemo.swift`,
read-only, ADR-0027). Design intent from the SwiftUI `GroupBox` API surface per
ADR-0005 (Apple ships no dedicated HIG page for `GroupBox`).

## Headline: Panel vs the already-shipped GroupBox

**This is the decision the human checkpoint must resolve before `/plan-spec`.**
The reference for `panel` is the demo-app **"Group Box"** screen — the *exact
same* screen that the existing, fully-built, spec-locked component
`packages/@liquidify/react/src/components/group-box/` already renders. That
component:

- maps SwiftUI `GroupBox("title") { content }` and `GroupBox { content } label:
  { view }` → React `<GroupBox label content>`,
- is `role="group"` + `aria-labelledby`, purely presentational, non-interactive,
  non-sizable,
- renders an **opaque grouped-background card** (no glass surface) with two-tier
  nesting fill,
- is captured from `refs/sim/group-box/{light,dark}/all-sections--default.png`.

A `Panel` defined as a 1:1 SwiftUI-`GroupBox` mapping is therefore a **near-exact
duplicate** of the shipped `GroupBox`: same reference screen, same anatomy, same
a11y contract, same material posture. Shipping both as distinct public surfaces
would put two components on one Apple reference. Board ticket LQ-742 claims
GroupBox already covers this. Three futures exist (see Open questions #1 for the
decision the human owns):

1. **Drop** `panel` — GroupBox already covers the "Group Box" screen; `panel`
   is redundant and should be closed as a duplicate of LQ-742/GroupBox.
2. **Alias** — `Panel` ships as a thin re-export / renamed alias of `GroupBox`
   (naming ergonomics only, zero new behaviour), if "Panel" is judged a more
   discoverable public name for the same primitive.
3. **Distinct surface** — `Panel` is a *different* primitive: a **glass-surfaced**
   titled container. The one artefact in demo-app literally named "Panel" is the
   private helper `~/Projects/demo-app/Sources/GlassPanel.swift`, which is a
   `Text` label on a `.glassEffect(glass, in: RoundedRectangle(cornerRadius: 24))`
   surface — i.e. an actual **glass** rounded-rect, unlike `GroupBox`'s opaque
   fill. If Panel is meant to be the *glass* container (frosted·regular·clear)
   and GroupBox the *opaque grouped-background* card, the two are genuinely
   distinct and both can ship. But `GlassPanel` is a private demo helper (not a
   catalog screen, no title-label API, no reference frames captured for it), so
   this identity is an inference, not authenticated render truth.

The rest of this brief documents what the captured "Group Box" reference actually
shows, since that is the only authentic render available for `panel`. Wherever it
says "the reference," it is the "Group Box" screen.

## SwiftUI surface

From `GroupBoxDemo.swift` — two initialiser shapes and a nesting behaviour are
exercised; no style/size/tint modifiers appear.

- **States**: none owned by the container. It is static and non-interactive. The
  only statefulness on screen (`@State agree`, a nested `Toggle`) belongs to the
  child, not the container.
- **Variants (init shapes)**:
  - `GroupBox("Account") { … }` — plain **string title** (used for "Account",
    "Storage").
  - `GroupBox { … } label: { Label("Terms", systemImage: "doc.text") }` —
    arbitrary **label view** (icon + text). Renders at the same title
    position/weight; the SF Symbol prefixes the text without changing geometry
    (`refs/sim/panel/light/labeled--default.png`, middle card).
  - Label-less form (inner `GroupBox { ProgressView… }` in "Nested") — no title
    region.
- **Nesting**: a `GroupBox` may contain another `GroupBox` directly ("Nested":
  outer titled "Storage" → inner label-less wrapping a `ProgressView`). The two
  levels render with *different* fills (outer + inner step, see Colour/material).
- **Sizes**: none. No `.controlSize`, no `GroupBoxStyle`, no `.tint` in the
  source. The reference does not exercise a size axis → map to `SIZE_SCALE`:
  **non-sizable** (no `size` prop). See Open questions #4.
- **Key modifiers observed**: none applied to `GroupBox` itself. Content
  (`VStack`, `LabeledContent`, `Toggle`, `ProgressView`) is unconstrained
  SwiftUI passed verbatim; the container does not editorialize child layout
  beyond padding + background.

## SwiftUI → React prop map

Source for the spec's `### SwiftUI → React prop map` under Variants. Mirrors the
already-shipped GroupBox surface (which is the authenticated mapping for this
reference).

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `GroupBox("Account") { content }` | `label: string` + `children` | String title → internal `Text` (headline / semibold / secondary) via the `TextLabel` guard + `labelProps` (ADR-0028). |
| `GroupBox { content } label: { Label("Terms", …) }` | `label: ReactNode` + `children` | Element label passes through unwrapped; caller owns icon+text layout; `labelProps` has no effect on a node label. |
| `GroupBox { content }` (no title) | `label` omitted / `false` / `null` / `""` | No label region, no `aria-labelledby`. |
| nested `GroupBox` in `GroupBox` | (none — structural) | Two-tier fill is a CSS-cascade consequence of composition, not a prop. |
| `@ViewBuilder content` | `children: ReactNode` | Rendered verbatim, no restyle/restructure. |

No controlled triad exists to split — the container holds no value (see
Controlled shape).

## Colour / material

The load-bearing fidelity finding, cited from `refs/sim/panel/light/labeled--default.png`
and `refs/sim/panel/dark/labeled--default.png`:

- **The default render is NOT glass.** Despite the demo subtitle "…on a glass
  card," each content card paints an **opaque secondary-grouped-background fill** —
  no refraction, no lensing, no translucency; the diagonal backdrop never bleeds
  through the filled inner card. This is a *third material posture* (material-less
  **and opaque**), distinct from `Gauge`/`EmptyState` (material-less + transparent)
  and `LabeledContent.translucent` (glass + translucent). This matches the shipped
  GroupBox spec exactly.
- **Two visible surfaces per section in the sim**: an outer faint rounded-rect
  hairline and an inner filled card. The outer hairline is the **demo harness's
  `DemoSection` chrome, NOT part of the component** — the diagonal stripes pass
  straight through it. Only the inner filled card is the container's surface. Do
  not reproduce the outer hairline.
- **Two-tier nesting fill**: an inner `GroupBox` steps its fill one shade toward
  the foreground (near-white on grey in light; a lighter grey on dark-grey in
  dark — "Nested"/"Storage" card, both frames). Apple's grouped-background system
  has exactly two tiers (`systemGroupedBackground` → `secondary…`); no third
  elevation step. Maps to `@liquidify` grouped-background tokens, not glass
  materials.
- **Light↔dark**: no colour hard-coding — both the fill and title recolour
  correctly between passes (light grey on white; charcoal on near-black),
  resolving through `light-dark()` tokens.
- **Title typography**: bold / headline-weight, left-aligned, above the content,
  consistent across all three examples (`"Account"`, `Label`-based `"Terms"`,
  `"Storage"`). Secondary-colour title text.
- **Glass-materials caveat**: if the human chooses future #3 (Panel = glass
  container), the material story inverts — Panel would mount a real `lq-glass`
  surface with the frosted·regular·clear axis (per `GlassPanel.swift`'s
  `.glassEffect`), which the *captured* reference does **not** show. That axis is
  unsupported by any authenticated frame today and would need its own capture.

## Interaction + motion

- **No motion.** The container is static: no expand/collapse (unlike
  `DisclosureGroup` — no chevron on any card), no swap, no transition. Navigating
  to the screen renders all three sections statically.
- **No gestures** owned by the container. The only interactive element captured
  is the nested `Toggle`, whose behaviour is out of scope for the container.
- **Reduced motion**: not applicable — no animation exists to gate. No
  reduced-motion signal was observable in capture (nothing animated).
- Capture note: the nested `Toggle` did not register a tap during the session
  (a11y tree stayed `CheckBox val=0`); this is an idb/sim input quirk incidental
  to the container and does not affect the Panel brief.

## Accessibility

- **Role**: `role="group"` on the single container root (matches SwiftUI's
  grouping semantics and the shipped GroupBox). No WAI-ARIA APG "pattern" applies
  — a titled group is a labelled generic container, not an interactive widget.
- **Labelling**: `aria-labelledby={labelId}` when a renderable `label` is present;
  **absent** when label is omitted / `false` / `null` / `true` / `""`.
- **Keyboard**: none owned by the container — it is not focusable and has no
  interactive affordance. Focus order flows to whatever interactive children the
  caller places inside (e.g. a nested `Toggle`), in DOM order. The container
  neither adds nor traps focus.
- **Focus order**: pure DOM order of children; container is transparent to the
  tab sequence.

## Controlled / uncontrolled shape

- **Neither** — the container has **no value, no `checked`, no `onChange`, no
  `default*`** (ADR-0017). It is a pure function of `label` + `children`,
  re-evaluated every render. Any state (a child `Toggle`'s `isOn`, a
  `ProgressView`'s `value`) belongs entirely to children. There is no
  controlled/uncontrolled triad to design.

## SwiftUI naming surface

- Reference component: SwiftUI **`GroupBox`** (demo catalog row "Group Box", icon
  `square.dashed`, section `Presentation`, `DemoCatalog.swift:132`).
- Only artefact literally named "Panel" in demo-app: the private helper
  `GlassPanel` (`Sources/GlassPanel.swift`) — `struct GlassPanel { let label:
  String; let glass: Glass }`, a `Text(label)` on `.glassEffect(glass, in:
  RoundedRectangle(cornerRadius: 24))`. Not a catalog screen; no reference frames.
- Proposed StorySections (semantic mapping only; confirm against live
  `STORY_SECTION_VOCAB` at spec time — the shipped GroupBox uses fixed per-section
  stories, not an args-driven instance):
  - **Default** ← demo "Labeled" (`GroupBox("Account")`, canonical string-title).
  - **Variants** ← demo "Label with icon" (`label:`-view init vs string title).
  - **Content / Nested** ← demo "Nested" (`GroupBox` in `GroupBox`, two-tier fill).

## Open questions for the human

1. **Panel vs GroupBox (blocking).** `panel`'s only authentic reference is the
   "Group Box" screen, which the shipped `group-box` component already renders 1:1.
   Choose: **(a) drop** `panel` as a duplicate of LQ-742/GroupBox; **(b) alias**
   Panel → GroupBox (naming only); or **(c) distinct** Panel = glass-surfaced
   titled container (per the `GlassPanel` helper) vs GroupBox = opaque
   grouped-background card. Options (a)/(b) mean no new behaviour; (c) requires a
   fresh capture of a glass-surfaced panel, since no such frame exists today.
2. **Material identity under option (c).** If Panel is the glass container, which
   glass level is its default (frosted · regular · clear), and is that axis a
   public `material` prop? `GlassPanel.swift` takes a `glass: Glass` parameter but
   exposes no title API and no captured render to grade against.
3. **Nesting treatment.** The reference shows two visual tiers by nesting depth
   (outer vs inner fill). Keep it as automatic context-aware CSS behaviour (as
   shipped GroupBox does), or expose an explicit prop? (If option (a)/(b), inherit
   GroupBox's decision unchanged.)
4. **Size axis.** The reference exercises no size (no `.controlSize`,
   `GroupBoxStyle`, or `.tint`). Ship `panel` non-sizable (mirroring GroupBox), or
   add a `SIZE_SCALE` axis for cross-component consistency even though SwiftUI
   doesn't exercise one?
5. **Capture gap.** The nested `Toggle` did not register a tap in the capture
   session (idb/sim quirk). Incidental to Panel, but flagged in case a
   Toggle-in-container "on" state is later needed for a composition story.
