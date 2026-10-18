# Cross-component API conventions charter

- **Status:** Binding for Phase 3 (docs/audit-2026-07-unified.md §14) and for every
  component built after it.
- **Date:** 2026-07-12
- **Sources:** audit §7 "Cross-component API consistency" items 1–9, §8 canonical
  contracts, §16 resolved decisions; ADR-0028 (labelProps), ADR-0004 (tokens-only
  styling), ADR-0016 (API surface), ADR-0018 (size scale), ADR-0015 (controlled props).
- **Scope:** the public API of every shipped component. Breaking changes are
  in-policy (v0, no back-compat shims); each component's Phase 3 pass applies its
  rows below, updates `spec.md`, and re-signs `spec.lock`. Tests land first; existing
  tests are never edited to fit an implementation — a convention change that
  invalidates a test is a **breaking change** and gets a new failing test beside a
  deleted obsolete one, recorded in the migration table of that component's pass.

**Roster** (25 rows in every applicability table): ActionSheet, Alert, Button,
ContextMenu, DatePicker, DisclosureGroup, Divider, EmptyState, Form (incl.
`Form.Section` / `Form.Header` / `Form.Body`), Gauge, GroupBox, Icon, Label,
LabeledContent, Link, Picker, ProgressIndicator, SegmentedControl (incl. `.Item`),
ShareLink, Sheet, Slider, Stepper, Text, TextField, Toggle.

---

## 1. Activation: `onPress` is the single activation convention

### Rule

1. Every **command** activation — "the user invoked this thing" — is
   `onPress?: () => void`. Payload-free, semantic, at most once per interaction
   (audit §8 callback contract). This holds for root controls (Button, Link,
   ShareLink) and for item rows (`AlertAction.onPress`, `ActionSheetAction.onPress`,
   `ContextMenuItem.onPress`).
2. Native `onClick` survives **only** as a documented low-level escape hatch, only
   on components whose public `ref` targets the natively interactive element
   (Button, Toggle, Link, ShareLink, TextField's input events). It is typed with the
   concrete element's `MouseEvent` and documented with the standard sentence:
   *"Low-level native passthrough; prefer `onPress`."*
3. Ordering and cancellation: the native `onClick` escape hatch fires first; if the
   consumer calls `event.preventDefault()` there, `onPress` (and any internal state
   change) is suppressed. This is the same cancellation contract Slot repair gives
   `asChild` children (P0.B4).
4. **Value** controls are not activation controls: `onChange` / `onOpenChange` /
   `onExpandedChange` / `onEditingChanged` / `onShare` and friends keep their
   domain names (ADR-0015). Toggle has no `onPress`; its activation *is* the value
   change.
5. Components whose interactive element is internal (DisclosureGroup's header,
   Stepper's segments, DatePicker's day cells) expose **no** click-level prop at
   all — only their semantic callbacks. Internal `onClick` wiring is an
   implementation detail.

### SwiftUI rationale

SwiftUI's `Button(action:)` closure is payload-free — there is no `NSEvent` in the
public surface. "Press" is Apple's interaction vocabulary
(`ButtonStyle.Configuration.isPressed`, `onLongPressGesture`, `.buttonRepeatBehavior`
pressing). `onPress` reads as the closure a Swift developer expects; `onClick` reads
as the DOM plumbing it actually is, which is exactly why it is demoted to a
documented escape hatch rather than removed (React consumers legitimately need the
raw event for analytics/middleware).

### Migration notes

- **Button, ShareLink** gain `onPress?: () => void`; `onClick` stays as the escape
  hatch (Button already types it `MouseEvent<HTMLElement>` — narrows per §4).
- **Link** stops co-firing (audit §7 Link row): today `onPress` is a spelled-alias of
  `onClick` and both fire. After migration `onPress` is the payload-free semantic
  callback, `onClick` the native passthrough, `defaultPrevented` suppresses
  `onPress`. Behavioral break for consumers relying on double-fire.
- **DisclosureGroup** deletes its public `onClick` (header-button passthrough);
  `onExpandedChange` is the contract.
- **ShareLink**'s `onShare` is a *completion* callback, not activation — unchanged
  (its error contract is fixed separately per audit §7 ShareLink row).

### Applicability

| Component | `onPress` | `onClick` escape hatch | Notes |
| --- | --- | --- | --- |
| ActionSheet | per-action (`AlertActionSheetAction.onPress`) — already conforms | no | actions via `items`-style prop |
| Alert | per-action (`AlertAction.onPress`) — already conforms | no | |
| Button | **add** | keep (documented escape hatch) | ordering rule 3 applies |
| ContextMenu | per-item (`onPress`) — already conforms | no | |
| DatePicker | n/a — value control (`onChange`) | no | day cells internal |
| DisclosureGroup | n/a — value control (`onExpandedChange`) | **remove public `onClick`** | |
| Divider | n/a — non-interactive | no | |
| EmptyState | n/a — non-interactive (action slot children carry their own Buttons) | no | |
| Form | n/a — layout grouping | no | |
| Gauge | n/a — non-interactive | no | |
| GroupBox | n/a — non-interactive | no | |
| Icon | n/a — non-interactive | no | |
| Label | n/a — non-interactive | no | |
| LabeledContent | n/a — non-interactive | no | |
| Link | **normalize** (rule 3; ends co-fire) | keep (documented escape hatch) | both modes |
| Picker | n/a — value control (`onChange`, `onOpenChange` per audit §7) | no | option rows internal |
| ProgressIndicator | n/a — non-interactive | no | |
| SegmentedControl | n/a — value control (`onChange`) | no | |
| ShareLink | **add** (fires at invocation; `onShare` stays completion) | keep (documented escape hatch) | |
| Sheet | n/a — presence control (`onOpenChange`) | no | |
| Slider | n/a — value control (`onChange`, `onEditingChanged`) | no | |
| Stepper | n/a — value control (`onChange` / callback mode per §6) | no | segments internal |
| Text | n/a — non-interactive | no | |
| TextField | n/a — value control (`onChange`) | native input events pass through (escape hatch) | |
| Toggle | n/a — value control (`onChange`); cancel/no-op emits nothing (audit §7) | keep on native button (escape hatch) | |

---

## 2. `labelProps`: the typography seam on every labeled component

### Rule

1. Every component that renders text through the internal `Text` primitive routes
   string/number label sources through the shared `TextLabel` guard **and** exposes
   `labelProps?: Pick<TextProps, "variant" | "weight" | "color" | "tint" |
   "tracking" | "transform" | "italic" | "lineHeight" | "wrap">`, spread last into
   the primary label's `Text` (ADR-0028 rule 2). No exceptions among text-rendering
   components: the seam is either present or the component is a documented
   token-parity case.
2. The seam name is **`labelProps`**, always. `Label` renames `titleProps` →
   `labelProps` (breaking; drop the `LabelTextProps` alias in favor of the shared
   Pick type, exported once from the shared module).
3. Secondary text slots reuse the identical Pick shape under `<slot>Props`:
   `messageProps` (Alert, ActionSheet), `descriptionProps` (EmptyState),
   `valueProps` (LabeledContent, Gauge's value readout). No new shapes, no
   `titleProps` name anywhere.
4. On collection components the component-level `labelProps` applies uniformly to
   every item label (SegmentedControl and Picker already work this way).
5. Token-parity components (ADR-0028 rule 3: nesting `Text` breaks a size ramp or is
   structurally impossible) expose **no** `labelProps` and document ramp parity in
   `spec.md`: Button, TextField, and Link (whose text renders through Button).

### SwiftUI rationale

ADR-0028 already argued this: SwiftUI restyles a control's label with modifiers on
the label view (`Toggle { Text("Wi-Fi").bold() }`); the web analogue is a structured,
token-backed per-instance seam, not raw CSS. A seam that exists on 8 components and
not the 8 structurally identical neighbors is the worst of both worlds (audit §7
item 1) — a Swift developer cannot predict where `.bold()` is possible.

### Migration notes

- Additive on most components (no base-prop change, `spec.lock` re-sign per
  ADR-0028 consequences). Breaking only on Label (`titleProps` rename).
- EmptyState's title/description currently render outside `Text`/`TextLabel` by
  design; its Phase 3 pass re-evaluates — if they stay outside, EmptyState becomes a
  documented token-parity case; if they migrate to `TextLabel`, it gains
  `labelProps`/`descriptionProps`. The undocumented middle state is what this
  charter forbids.
- DatePicker's spec documents a `labelProps` pass to DisclosureGroup that does not
  exist (audit §7 DatePicker row) — adding the seam to DisclosureGroup and threading
  it makes the spec truthful instead of deleting the claim.

### Applicability

| Component | Primary label source | `labelProps` | Secondary seam |
| --- | --- | --- | --- |
| ActionSheet | `title` (+ per-row `label` via menu-row `TextLabel`) | **add** | **add `messageProps`** |
| Alert | `title` | **add** | **add `messageProps`** |
| Button | children (token parity, ADR-0028) | n/a — token parity, documented | — |
| ContextMenu | per-item `label` via menu-row `TextLabel` | **add** (uniform over items, rule 4) | — |
| DatePicker | header label (threads to DisclosureGroup) | **add** (fixes spec phantom) | — |
| DisclosureGroup | `label` via `TextLabel` | **add** | — |
| Divider | no text | n/a | — |
| EmptyState | `title` / `description` | **resolve per migration note** | `descriptionProps` if adopted |
| Form | `Form.Header` text | has — keep | — |
| Gauge | `label` via `TextLabel` | **add** | **add `valueProps`** |
| GroupBox | `label` via `TextLabel` | **add** | — |
| Icon | no text | n/a | — |
| Label | `title` | **rename `titleProps` → `labelProps`** | — |
| LabeledContent | `label` via `TextLabel` | **add** | **add `valueProps`** |
| Link | children (renders through Button) | n/a — token parity via Button | — |
| Picker | item labels | has — keep | — |
| ProgressIndicator | children label | has — keep | — |
| SegmentedControl | item labels | has — keep | — |
| ShareLink | children (renders through Button) | n/a — token parity via Button | — |
| Sheet | no built-in title (children content) | n/a | — |
| Slider | `label` | has — keep | — |
| Stepper | children label | has — keep | — |
| Text | is the primitive | n/a | — |
| TextField | native `<input>` value/placeholder (token parity, ADR-0028) | n/a — token parity, documented | — |
| Toggle | children label | has — keep | — |

---

## 3. `disabled`: one implementation per structural shape

### Rule

Universal invariants, all shapes: the styling root is stamped `data-disabled`
(single CSS hook, tokens-only dimming); every component callback hard-suppresses
(early-return before any state change or callback — never CSS-only, never
`pointer-events` alone); disabling emits nothing (audit §8).

Exactly four shapes, each with exactly one implementation:

- **Shape N — native tab-order control.** The disableable element is a native
  control in normal tab order → native `disabled` attribute + `data-disabled`.
  **No `aria-disabled`** (redundant with the native semantic). Internal native
  buttons of composite controls (Stepper segments, DisclosureGroup header,
  DatePicker day cells, Picker's menu trigger) also use Shape N.
- **Shape W — composite ARIA widget root.** The semantic root is a role-bearing
  non-form element (role="slider" / "radiogroup" / "group") → `aria-disabled` +
  `data-disabled` on that root + hard suppression in every pointer/key handler;
  natively disableable descendants additionally get Shape N.
- **Shape A — asChild / anchor (native `disabled` unavailable).** `aria-disabled` +
  `data-disabled` + hard event suppression: component handlers skipped, the child's
  own handlers silenced through Slot cancellation (P0.B4), default action
  (navigation) prevented. The element **stays focusable** so AT can perceive the
  disabled control (`aria-disabled` semantics).
- **Shape R — roving-collection row.** Rows traversed by roving focus use
  `aria-disabled` + `data-disabled` + suppression **even though they are native
  `<button>`s** — native `disabled` is treated as unavailable here because it
  ejects the row from the roving traversal and the AT tree (APG menu pattern).
  Implemented once, in `shared/menu-row`.

The Alert/ActionSheet divergence (audit §7 item 4) resolves by shape membership,
not by averaging: Alert's actions are tab-order dialog buttons → Shape N (via
Button); ActionSheet's actions are roving menu rows → Shape R (via menu-row). Each
shape has a single source of truth, so identical shapes can no longer drift.

### SwiftUI rationale

SwiftUI has one spelling — `.disabled(true)` — and the framework picks the right
platform mechanics per control. The web has four mechanics; faithfulness means the
*consumer* still sees one spelling (`disabled?: boolean`, or `disabled` on an item
object) and the library picks the correct mechanic per shape, documented and
identical across components sharing a shape.

### Migration notes

- ActionSheet, ContextMenu, Picker option rows: already Shape R via menu-row — the
  charter locks it.
- Alert actions: confirm Button path (Shape N); the divergence becomes documented
  shape membership. Add the missing `disabled`-forwarding test (audit §7 Alert row).
- Button `asChild` / Link navigation mode: Shape A depends on Phase 2 Slot repair
  (cancellation + disabled suppression, P0.B4); Phase 3 verifies per component.
- Slider: add the missing `disabled` re-check in `onPointerMove` and blur-on-disable
  (audit §7 Slider row) — Shape W's "every handler" clause makes both mandatory.

### Applicability

| Component | Shape(s) | Current state → action |
| --- | --- | --- |
| ActionSheet | R (rows) | conforms via menu-row — lock + add row tests |
| Alert | N (actions via Button) | conforms — document shape membership, test forwarding |
| Button | N default; A when `asChild` | conforms post-P0.B4 — verify |
| ContextMenu | W (source host) + R (items) | conforms — lock |
| DatePicker | W (root) + N (day cells, month buttons) | conforms — verify suppression coverage |
| DisclosureGroup | N (header button) + `data-disabled` root | conforms — keep |
| Divider | n/a — non-interactive, no `disabled` prop | — |
| EmptyState | n/a — no `disabled` prop | — |
| Form | n/a — no `disabled` prop (layout grouping) | — |
| Gauge | n/a — non-interactive, no `disabled` prop | — |
| GroupBox | n/a — no `disabled` prop | — |
| Icon | n/a | — |
| Label | n/a — non-interactive | — |
| LabeledContent | n/a | — |
| Link | A (anchor mode); N (action mode `<button>`) | conforms — fix glass-disabled leak in its pass |
| Picker | W (root) + N (trigger) + R (menu options) | conforms — lock |
| ProgressIndicator | n/a — no `disabled` prop | — |
| SegmentedControl | W (radiogroup root) + N (segment inputs) | conforms — keep |
| ShareLink | N | conforms — keep |
| Sheet | n/a — no `disabled` prop (presence control) | — |
| Slider | W | **fix**: pointer-move re-check + blur-on-disable |
| Stepper | W (root) + N (segments) | conforms — keep |
| Text | n/a | — |
| TextField | N (input) + `data-disabled` shell | conforms — keep |
| Toggle | N | conforms (TSDoc already documents "no aria-disabled") — lock |

---

## 4. Ref types: narrowed to the concrete element, everywhere

### Rule

1. `LiquidBaseProps` becomes generic: `LiquidBaseProps<E extends HTMLElement =
   HTMLElement>` with `ref?: Ref<E>`; every component instantiates the concrete
   element. No public component may leave consumers with bare `Ref<HTMLElement>`
   unless the rendered root truly has no narrower interface (`<section>`).
2. Ref target policy (audit §8): the **semantic root** — except native-control
   components, whose ref targets the **primary native interactive element**.
   Secondary refs, where needed, are explicitly named props (`inputRef` style),
   never overloading `ref`.
3. Polymorphic components (Link's mode union, Text's `as`, Button's `asChild`) type
   ref/event/attribute props to follow the discriminant — a discriminated union or
   conditional type, not a widened common ancestor.
4. Every ref is truthful: it attaches to the documented element in a real consumer
   fixture (Phase 3 exit criterion; kills P0.B6-class drift).

### SwiftUI rationale

SwiftUI has no refs, so the authority here is the React half of "Apple-faithful,
idiomatic React": a typed handle to the real node is how the web ecosystem does
focus management, form libraries, and positioning. A `Ref<HTMLElement>` that is
secretly a `<button>` forces casts — the library knows the type; it must say it.

### Migration notes

- Type-level breaking change on nearly every component (narrowing is
  source-compatible for consumers who annotated correctly, breaking for those who
  bound `RefObject<HTMLElement>`); shipped in each component's Phase 3 pass.
- **TextField** moves its ref from the shell `<div>` to the native `<input>` (rule 2
  + audit §6.6 form-ecosystem compatibility) — the one *runtime* retarget. The
  shell stays reachable via a documented named secondary ref if a concrete need
  survives review.
- Alert/ActionSheet/Sheet ref targets are re-verified against P0.B6's truthful-base
  fixes (dialog card / panel).

### Applicability (declared public ref target)

| Component | Ref type | Target element |
| --- | --- | --- |
| ActionSheet | `Ref<HTMLDivElement>` | glass panel (the `role`-bearing sheet card) |
| Alert | `Ref<HTMLDivElement>` | Modal dialog card (`role="dialog"`) |
| Button | `Ref<HTMLButtonElement>`; asChild: child's element via Slot merge | native `<button>` |
| ContextMenu | `Ref<HTMLDivElement>` | source host (`.lq-context-menu-source`) |
| DatePicker | `Ref<HTMLDivElement>` | semantic root |
| DisclosureGroup | `Ref<HTMLDivElement>` | semantic root |
| Divider | `Ref<HTMLDivElement>` | `role="separator"` root |
| EmptyState | `Ref<HTMLElement>` | `<section>` root (no narrower DOM interface exists) |
| Form / Form.Section | `Ref<HTMLDivElement>` | `role="group"` root (deliberately not `<form>`) |
| Gauge | `Ref<HTMLDivElement>` | `role="meter"` root |
| GroupBox | `Ref<HTMLDivElement>` | `role="group"` root |
| Icon | `Ref<SVGSVGElement>` | the `<svg>` |
| Label | `Ref<HTMLSpanElement>` | root span |
| LabeledContent | `Ref<HTMLDivElement>` | `role="group"` root |
| Link | `Ref<HTMLAnchorElement>` (nav) \| `Ref<HTMLButtonElement>` (action) — discriminated | per mode |
| Picker | `Ref<HTMLDivElement>` | semantic root; trigger reachable via documented internals |
| ProgressIndicator | `Ref<HTMLDivElement>` | semantic root |
| SegmentedControl | `Ref<HTMLDivElement>` | `role="radiogroup"` root |
| ShareLink | `Ref<HTMLButtonElement>` | native `<button>` |
| Sheet | `Ref<HTMLDivElement>` | `role="dialog"` panel |
| Slider | `Ref<HTMLDivElement>` | `role="slider"` root |
| Stepper | `Ref<HTMLDivElement>` | group root |
| Text | conditional on `as` (`HTMLParagraphElement` for `p`, …) | rendered element |
| TextField | `Ref<HTMLInputElement>` (**retarget**, was shell div) | native `<input>` |
| Toggle | `Ref<HTMLButtonElement>` | native `<button>` |

---

## 5. Fill/hug axis: `distribution` (`"fill" | "fit"`, `data-distribution`)

### Rule

The container-fill vs content-hug axis has exactly one name: **`distribution`**,
values `"fill" | "fit"`, default `"fill"`, resolved via the `data-distribution`
attribute selector. `display` and `data-display` are retired.

### SwiftUI rationale

SwiftUI itself has no such prop — a view fills or hugs via `.frame(maxWidth:
.infinity)` / `.fixedSize()`, which don't translate to a prop API. The nearest
*Apple API vocabulary* is AppKit's `NSSegmentedControl.Distribution` (`.fill`,
`.fit`, …), which SegmentedControl's TSDoc already cites as its analogue — so
`distribution` is the SwiftUI-faithful-adjacent choice with a real Apple pedigree.
`display` has none: it appears nowhere in Apple's control APIs and collides
head-on with the CSS `display` property, guaranteeing confusion in a library whose
styling surface is CSS classes.

### Migration notes

- **TextField**: `display` → `distribution`, `data-display` → `data-distribution`
  (prop + attribute + `styles.css` selector + tests-first + stories). Breaking.
- **Picker**: internal hardcoded `data-distribution="fill"` on the segmented
  variant already conforms; when Picker exposes the axis publicly it must use
  `distribution`.
- Any future width-behavior axis on any component must reuse this exact
  name/value/attribute triple.

### Applicability

| Component | Axis today | Action |
| --- | --- | --- |
| ActionSheet | none | reuse `distribution` if ever added |
| Alert | none | — |
| Button | none (intrinsic) | — |
| ContextMenu | none | — |
| DatePicker | none | — |
| DisclosureGroup | none | — |
| Divider | none (orientation axis is separate) | — |
| EmptyState | none | — |
| Form | none | — |
| Gauge | none | — |
| GroupBox | none | — |
| Icon | none | — |
| Label | none | — |
| LabeledContent | none (`align` is a different axis) | — |
| Link | none | — |
| Picker | internal `data-distribution="fill"` | conforms; keep name if exposed |
| ProgressIndicator | none | — |
| SegmentedControl | `distribution` / `data-distribution` | **canonical — unchanged** |
| ShareLink | none | — |
| Sheet | none | — |
| Slider | none | — |
| Stepper | none | — |
| Text | none | — |
| TextField | `display` / `data-display` | **rename to `distribution` / `data-distribution`** |
| Toggle | none | — |

---

## 6. `variant` means one thing: the Apple presentation-style axis

### Rule

1. `variant` is the analogue of SwiftUI's `.xxxStyle(_:)` modifier — the *rendered
   presentation* of the control. Its values are Apple style-vocabulary nouns
   (`menu`, `wheel`, `graphical`, `circular`, `switch`, `borderedProminent`, …).
2. `variant` is **never**: a behavioural mode (use a discriminated union on the
   driving props), a color (that is `tint` / `role`), a size (that is `size`), or a
   width behavior (that is `distribution`).
3. Every component's `spec.md` API-mapping table names the SwiftUI style protocol /
   modifier each variant value corresponds to. A value with no Apple analogue needs
   an explicit spec justification.

### SwiftUI rationale

This is a direct transcription: `PickerStyle` → `PickerVariant`, `ToggleStyle` →
Toggle's `variant`, `GaugeStyle`, `ProgressViewStyle`, `DatePickerStyle`,
`LabelStyle`, `TextFieldStyle`. The audit's finding (item 6) was that five meanings
coexist *undocumented*; the fix is the documented single meaning above, because that
is the meaning SwiftUI itself gives the axis.

### Migration notes

- **Stepper** is the one nonconforming case: `variant: "value" | "callback"` is a
  behavioural mode, not a style. It migrates to the discriminated `value`/`callback`
  union already mandated by audit §7 (mode inferred from which props are supplied);
  the `variant` prop is removed from Stepper. Breaking.
- **ProgressIndicator** keeps `circular | linear` but its Phase 3 pass enforces the
  `variant × value` validation (audit §7) so the style axis can't lie to AT.
- **Slider**'s `plain | stepped | bounds` maps to Slider's initializer forms
  (with/without `step`, with/without bounds labels) — presentation-bearing;
  conforming, but its spec must document the mapping per rule 3.

### Applicability

| Component | `variant` values | Apple analogue | Verdict |
| --- | --- | --- | --- |
| ActionSheet | — (row `role` is the semantic axis) | — | no variant; conforms |
| Alert | — (action `role`) | — | no variant; conforms |
| Button | `ButtonVariant` (bordered, borderedProminent, …) | `ButtonStyle` / `.buttonStyle` | conforms |
| ContextMenu | — | — | no variant; conforms |
| DatePicker | `"graphical"` | `DatePickerStyle.graphical` | conforms |
| DisclosureGroup | `plain \| translucent` | disclosure presentation | conforms; spec documents mapping |
| Divider | — | — | conforms |
| EmptyState | — | — | conforms |
| Form | — (`formStyle` drift handled in its pass) | `FormStyle` | conforms once drift fixed |
| Gauge | `GaugeStyle` values | `GaugeStyle` | conforms |
| GroupBox | — | — | conforms |
| Icon | — | — | conforms |
| Label | `titleAndIcon \| iconOnly \| titleOnly` | `LabelStyle` | conforms |
| LabeledContent | — | — | conforms |
| Link | `inline \| ButtonVariant` | text link vs `.buttonStyle` on Link | conforms |
| Picker | `menu \| wheel \| segmented` | `PickerStyle` | conforms |
| ProgressIndicator | `circular \| linear` | `ProgressViewStyle` | conforms + validation fix |
| SegmentedControl | — | — | conforms |
| ShareLink | `ButtonVariant` | `.buttonStyle` on ShareLink | conforms |
| Sheet | — (detents are a separate axis) | — | conforms |
| Slider | `plain \| stepped \| bounds` | Slider initializer forms | conforms; document mapping |
| Stepper | `value \| callback` — **mode, nonconforming** | — | **remove; discriminated union** |
| Text | `TextStyle` (body, headline, …) | `Font.TextStyle` | conforms |
| TextField | `automatic \| plain \| rounded \| prominent` | `TextFieldStyle` | conforms |
| Toggle | `switch \| button` | `ToggleStyle` | conforms |

---

## 7. Size-scale policy: which scale for which control class

### Rule

1. The canonical vocabulary is `SIZE_SCALE = mini · small · regular · large ·
   xlarge` (ADR-0018), mirroring SwiftUI `ControlSize` (`.mini .small .regular
   .large .extraLarge`). No other size names, ever (`component_sizes` enforces).
2. **Control classes and their subsets:**
   - *Toolbar-density controls* (SegmentedControl; future toolbar/inspector
     controls): the **full 5-step** scale — these are the controls `ControlSize`
     exists for.
   - *Button-shaped tap targets* (Button; Link and ShareLink through Button;
     ProgressIndicator, which is sized to sit beside them): the **3-step**
     `small · regular · large` subset — the sizes the iOS-26 glass button actually
     ships (sim reference), with `mini`/`xlarge` addable only on sim evidence.
   - *Compact fixed-geometry controls* (Toggle switch): the smallest faithful
     subset with sim evidence — `small · regular` (the `sizing.ts` canonical
     example). Toggle's spec-vs-impl size drift (audit §6.10) resolves by
     **implementing the spec'd subset** (spec wins; failing tests first), not by
     deleting the spec claim.
   - *Single-canonical-size controls* (Slider, Stepper, Picker, DatePicker,
     TextField, Sheet, and all presentational components): **non-sizable** — Apple
     renders these at one canonical size per platform; a size axis appears only
     with simulator evidence, in that component's own pass.
3. **The type hierarchy is the signal** (fixes audit item 5): a sizable control
   `extends SizedControlProps` and exports `<Name>Size = Extract<Size, …>`;
   a non-sizable control must NOT extend `SizedControlProps`. Sizable-vs-tintable
   is thereby readable from the type graph alone.
4. **No cross-aliasing.** Each standalone control defines its own `Extract` —
   `ProgressIndicatorSize` and `ButtonSize` may *coincide* but may not alias each
   other, so one control's scale can grow without lying about the other's.
   Exception: a composition wrapper that literally renders another public control
   re-exports that control's size type (ShareLink → `ButtonSize`) — that alias is
   truthful by construction.

### SwiftUI rationale

`ControlSize` is a single five-value vocabulary that each control *interprets*
(`Toggle` honors fewer distinct sizes than `Button`). The web analogue: one shared
vocabulary (`Size`), per-control subsets (`Extract`), and no invented scales. The
fidelity oracle for which subset a control honors is the simulator, not taste.

### Applicability

| Component | Sizable | Scale subset | Action |
| --- | --- | --- | --- |
| ActionSheet | no | — | must not extend `SizedControlProps` |
| Alert | no | — | idem |
| Button | yes | `small · regular · large` | canonical 3-step; keep |
| ContextMenu | no | — | idem non-sizable |
| DatePicker | no | — | idem |
| DisclosureGroup | no | — | idem |
| Divider | no | — | idem |
| EmptyState | no | — | idem |
| Form | no | — | idem |
| Gauge | no (token-scaled geometry) | — | idem |
| GroupBox | no | — | idem |
| Icon | optional `mini \| small \| regular \| large \| xlarge` | `Size` | token-backed; omitted size follows its control slot |
| Label | no | — | idem non-sizable |
| LabeledContent | no | — | idem |
| Link | yes (via Button) | `ButtonSize` re-export | truthful alias (rule 4 exception) |
| Picker | no | — | idem non-sizable |
| ProgressIndicator | yes | `small · regular · large` | own `Extract`; **no alias of ButtonSize** |
| SegmentedControl | yes | full 5-step | canonical full-scale control; keep |
| ShareLink | yes (via Button) | `ButtonSize` re-export | truthful alias (rule 4 exception) |
| Sheet | no (detents ≠ size) | — | idem non-sizable |
| Slider | no | — | idem |
| Stepper | no | — | idem |
| Text | no (`variant` is the type ramp) | — | idem |
| TextField | no | — | idem |
| Toggle | **yes — implement spec'd subset** | `small · regular` | resolves §6.10 drift; tests first |

---

## 8. `children` role taxonomy: one declared role per component

### Rule

1. Every component's `children` plays exactly **one** of five roles, declared in
   the `children` TSDoc with the standard sentence *"children role: `<role>`"*:
   - **`label`** — children is the control's accessible label text, routed through
     `TextLabel` (or token parity).
   - **`content`** — free-form body/panel content, rendered as-is.
   - **`items`** — children are the component's own sub-components only
     (`SegmentedControl.Item`, `Form.Section`); arbitrary children are a dev-mode
     error (per the SegmentedControl fragment/wrapper fix, audit §7).
   - **`trigger`** — children is the source element the component instruments
     (ContextMenu's press target; any `asChild` slot).
   - **`accessory`** — children is a supplementary slot beside prop-driven primary
     content (EmptyState's actions area, Alert's optional input slot).
2. Components without `children` document "no children" and receive structured
   content via props (`items`, `actions` — with the stable consumer-supplied `id`
   per resolved decision §16.6).
3. A role is part of the public contract: changing it is a breaking change; the
   Phase 3 pass records each declaration in `spec.md` anatomy, making the axis
   checkable (`children_role` is a candidate Phase 3 gate).

### SwiftUI rationale

SwiftUI's trailing closure means five different things too (`Button { label }`,
`GroupBox { content }`, `Picker { ForEach items }`, `contextMenu { … } on source`)
— but Swift's result-builder types *declare* which. TypeScript's `ReactNode` can't,
so the declaration moves to the documented contract + dev-mode validation. Same
information, different enforcement point.

### Applicability

| Component | `children` role | Notes |
| --- | --- | --- |
| ActionSheet | none — `actions` prop (stable `id`, §16.6) | |
| Alert | `accessory` (optional input/body slot; title/message/actions are props) | |
| Button | `label` | token parity |
| ContextMenu | `trigger` (the instrumented source) | `items` prop carries rows |
| DatePicker | none | |
| DisclosureGroup | `content` (the disclosed panel) | `label` prop is the header |
| Divider | none | |
| EmptyState | `accessory` (actions area under title/description) | |
| Form / Form.Section | `items` (Sections) / `content` | direct-slot strictness per audit §7 Form row |
| Gauge | none (`label` prop) | |
| GroupBox | `content` | `label` prop is the header |
| Icon | none | |
| Label | none (`title` prop + icon) | |
| LabeledContent | `content` (the value area; exclusive with `value` — exclusivity enforced in dev, fixes `value=""` silently winning) | |
| Link | `label` | token parity via Button |
| Picker | none — `items` prop | |
| ProgressIndicator | `label` | |
| SegmentedControl | `items` (`.Item` only; fragments/wrappers rejected in dev) | `.Item` children: `label` |
| ShareLink | `label` | |
| Sheet | `content` | |
| Slider | none (`label` prop) | |
| Stepper | `label` | |
| Text | `content` (it *is* the text) | |
| TextField | none (native input) | |
| Toggle | `label` | |

---

## 9. Held invariants (audit item 9 — confirmed clean, now locked)

- **No `style` props anywhere** (ADR-0004 holds). `labelProps` and every future
  seam stay closed, token-backed enums; no raw units or colors ever enter a public
  prop (ADR-0003/0025).
- **`data-*` naming stays consistent**: every enum-valued visual axis resolves via a
  `data-<axis>` attribute whose name equals the prop name (`data-distribution`,
  `data-variant`, `data-tint`, `data-disabled`). §5's rename is the last known
  divergence.

## Enforcement

Each axis above is a candidate deterministic checker once Phase 3 lands its
migrations (`activation_convention`, `labelprops_seam`, `disabled_shape`,
`ref_concrete_type`, `distribution_axis`, `variant_vocabulary`,
`component_sizes` (exists — extend), `children_role`). Until then, this charter is
the review gate: a Phase 3 component pass is not done until its rows in all eight
tables read "conforms".
