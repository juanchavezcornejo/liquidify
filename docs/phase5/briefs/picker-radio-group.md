# picker-radio-group — behaviour brief (understand phase)

- **Component (kebab):** `picker-radio-group` — the SwiftUI `.pickerStyle(.radioGroup)`
  form of Picker. Per the project decision that checkbox/radio are **variants,
  not standalone components** (Picker(.radioGroup)), this brief specifies the
  `radioGroup` **variant** to fold into the existing
  `packages/@liquidify/react/src/components/picker/` surface (its `variant` axis
  currently lists `"menu" | "wheel" | "segmented"` and explicitly marks
  `.radioGroup` as "not in this demo"). Whether it ships as a new `variant`
  literal on `Picker` or as its own export is Open question 1.
- **Reference mode:** **partial-sim.** The demo-app runs on an iPhone 17 Pro sim
  (iOS 26), where `.pickerStyle(.radioGroup)` is **not available** — `.radioGroup`
  is a macOS/visionOS-only picker style (inference from stable SwiftUI API; the
  live `developer.apple.com/documentation/swiftui/pickerstyle/radiogroup` page
  returned 404/JS-only and could not be extracted — flagged, not invented). So
  there is **no first-party iOS render of a radio group** in this capture. Two
  partial analogs stand in, both cited below.
- **Primary render truth (partial):** `refs/sim/picker-radio-group/{light,dark}/…`
  + `tmp/refs/picker-radio-group/sim-brief.md`. Source of truth read:
  `~/Projects/demo-app/Sources/Screens/Controls/PickerDemo.swift` (read-only,
  ADR-0027). No doc-fetcher bundle (`tmp/refs/picker-radio-group.md`) and no
  Figma JSON exist for this component — token/colour/a11y names below are
  synthesised from sibling specs (Picker, Segmented, Toggle), the frames, and the
  WAI-ARIA APG (Open question 0). no_raw_refs respected — nothing raw quoted.
- HIG is the design-intent authority (ADR-0005/0027); render claims cite a frame;
  a render↔HIG conflict is an open question, not an auto-win.

> **Scope note.** PickerDemo (`PickerDemo.swift`) exercises six styles — `.menu`,
> `.inline`, `.wheel`, `.navigationLink`, `.menu`+`.disabled`, `.palette` — all
> sharing one `@State private var sel = 1` over `opts = ["One","Two","Three"]`
> with the picker title `"Choice"`. **None is `.radioGroup`.** The nearest
> on-screen analogs are (a) the `.inline` section — which, outside a `List`,
> SwiftUI renders as a **wheel band**, NOT a checkmark/radio list (see
> `light/full--top.png`: the `inline` card shows three centred rows with a
> translucent capsule behind "Two", visually identical to the `wheel` card below
> it) — and (b) the `.navigationLink` **destination** screen, which is the only
> checkmark-list single-select visual in the whole capture
> (`light/navigationLink--destination.png`, `dark/navigationLink--destination.png`).
> The `.inline` render is therefore a **false friend** for "radio group"; the
> authentic single-select-from-list grammar is the navigationLink destination.

---

## SwiftUI surface

`.radioGroup` is the macOS/visionOS Picker style that renders a **vertical stack
of radio buttons**: each option is a circular control (empty ring when
unselected, filled ring with a centred dot when selected) followed by its text
label; exactly one option is selected at a time (mutually exclusive). The
generic selection constraint is `SelectionValue: Hashable`. (SwiftUI API is
stable knowledge; not frame-provable on this iOS capture — inference, flagged.)

### States (partial-sim + inference)
| State | SwiftUI trigger | Rendered (cite / basis) |
|-------|-----------------|-------------------------|
| selected option | `selection: $sel`, `@State sel = 1` → index 1 = `"Two"` | iOS analog: `light/navigationLink--destination.png` shows a **blue system-tint checkmark** trailing the selected row ("Two" light / "One" dark). macOS radioGroup idiom: filled radio dot on the selected row (inference). |
| unselected option | non-selected `.tag(i)` rows | no checkmark / empty radio ring; label at primary label colour. `dark/navigationLink--destination.png` (rows "Two","Three" unchecked). |
| option identity | `.tag(i)` (`i` ∈ 0…2) | options `One / Two / Three`, indices 0/1/2 (`PickerDemo.swift:36`). |
| accessible name | `Picker("Choice", …)` first arg | the group's name is **`"Choice"`** in every section (`PickerDemo.swift:9-31`). |
| disabled (whole) | `.disabled(true)` on a Picker (demo shows this on `.menu`) | dimmed, non-interactive (`light/full--scrolled.png` disabled `.menu` row). No radioGroup-disabled frame; disabled-radio idiom = dimmed ring + label (inference). |
| item-disabled | per-`.tag` (not exercised) | dimmed single row; skipped by pointer + keyboard (inference, mirror Segmented per-item). |

### Sizes — ABSENT (non-sizable)
PickerDemo applies no `.controlSize(...)` and provides **no per-size reference
frame**. macOS radio buttons *do* honour `.controlSize` (`.mini/.small/.regular/
.large/.extraLarge` → `SIZE_SCALE` `mini · small · regular · large · xlarge`),
but there is **no authentic per-size truth** here. Match the existing Picker:
**non-sizable**, `extends ControlProps` (ADR-0023), no public `size` / `data-size`.
Adding a size axis would be inference-only (Open question 3). **Never propose
`sm`/`md`/`lg`.**

### Tint — ABSENT (default accent only)
No `.tint(...)` exercised. The only accent is the default **system blue**
(`--lq-color-accent`, theme-stable) on the selection checkmark
(`light/navigationLink--destination.png` vs `dark/…` — the blue is unchanged
across schemes). macOS radioGroup fills its selected dot with the same accent
(inference). Match the existing Picker: **no `tint` axis in v1** (Open question 3).

### Key modifiers
`pickerStyle(.radioGroup)` (the variant selector), `disabled(_:)` (whole-control),
`.tag(_:)` (option identity), plain `Text` option labels. NOT seen: `.controlSize`,
`.tint`, `.labelsHidden`, `.frame`. Options are built by the shared
`@ViewBuilder rows` — `ForEach(opts.indices, id: \.self) { i in Text(opts[i]).tag(i) }`
(`PickerDemo.swift:35-37`).

---

## API map — SwiftUI → React prop

Source for the spec's `### SwiftUI → React prop map` under Variants. SwiftUI
signatures are the stable public API surface (standard SwiftUI knowledge; the
live docs page could not be extracted — flagged, not invented). Render claims
cite frames; unprovable rows are marked inference.

| SwiftUI init / modifier | React prop | Notes |
|--------------------------|-----------|-------|
| `Picker(_ title, selection: Binding<SelectionValue>, content:)` | `value?: string` + `onChange(next: string)` | **Controlled member** of the triad. `selection` is a single `Binding<Hashable>` (single-select) → string `value` on the React surface (ADR-0015/0017). |
| `@State sel` seed (`= 1`) | `defaultValue?: string` (default `items[0].value`) | uncontrolled seed; mirror Picker/Segmented exactly. |
| `Picker("Choice", …)` first arg | `label?: ReactNode` **or** `aria-label` / `aria-labelledby` | the group's accessible name; required (the group renders no visible group text of its own — mirror Segmented). |
| option `Text(opts[i]).tag(i)` | `items: PickerItem[]`, `PickerItem = { value: string; label: ReactNode; disabled?: boolean; icon?: ReactNode }` | `.tag` → `value`; `Text` → `label`. Same `PickerItem` shape the existing Picker already defines. |
| `.pickerStyle(.radioGroup)` | `variant: "radioGroup"` (new literal on the existing `variant` union) | **the variant selector.** Extends the current `"menu" \| "wheel" \| "segmented"` union (Open question 1). |
| `.disabled(_:)` | `disabled?: boolean` | whole-group: `data-disabled` + `aria-disabled` + `pointer-events:none` + removed from tab order. Per-item via `PickerItem.disabled`. |
| `.controlSize(_:)` | — (deferred; see Sizes) | No size axis in v1; no reference frame (Open question 3). |
| `.tint(_:)` | — (deferred; see Tint) | No tint axis in v1; accent is always `--lq-color-accent` (Open question 3). |
| `Picker(sources:selection:…)` (multi) | — | multi-select `Binding<Set<…>>` — **out of scope** (single-select only). |

**Controlled-triad split (ADR-0015/0017):** the **value-bearing string triad**
(NOT the boolean `checked` triad of Toggle) — `value` (controlled string) /
`defaultValue` (uncontrolled seed, default `items[0].value`) / `onChange(next:
string)`. Passing `value` switches to controlled; otherwise `defaultValue ??
items[0].value` seeds internal state. `onChange` always fires the newly-selected
item's `value`. Identical to the existing Picker and to Segmented; owned by the
shared `useControllableState` machine (same-value select emits nothing;
controlled↔uncontrolled swap after mount dev-warns).

---

## Surface anatomy

- **DOM root:** a single `<div role="radiogroup">` carrying `data-variant="radioGroup"`,
  `data-state`, and (when disabled) `data-disabled`; required accessible name via
  `aria-label` / `aria-labelledby`; renders no group text of its own (mirror
  Segmented). `ref` forwards to this root, typed `Ref<HTMLDivElement>`
  (`PickerProps extends ControlProps<HTMLDivElement>`).
- **Layout:** a **vertical** stack of option rows (one per `PickerItem`), unlike
  Segmented's horizontal grid track. HIG radio buttons are laid out vertically so
  labels align and scan top-to-bottom (design intent; the sim's checkmark-list
  analog is also vertical — `light/navigationLink--destination.png`). Horizontal
  orientation is not in scope (Open question 4).
- **Each option row** is a native **`<input type="radio">`** (visually hidden)
  behind its `<label>` — native radio semantics + `aria-checked` + roving
  tabindex, identical to how Segmented handles its segments, superior to a
  hand-rolled `role="radio"` div. The row contains: a leading **selection
  indicator** slot (the radio dot / checkmark glyph, `aria-hidden`) and the text
  label rendered through the `Text` primitive (`variant="body"`, `color="inherit"`
  per ADR-0028).
- **No glass container, no sliding indicator.** A radio group has neither a
  floating panel (unlike `.menu`) nor a gliding pill (unlike `.segmented`/`.wheel`),
  so there is **no glass surface and no liquid-lens motion** here — the group
  container and rows are plain, and selection is a per-row indicator toggle. This
  is the biggest anatomical departure from the other Picker variants (Open
  question 5: does the selection dot get any glass/material treatment, or is it a
  flat token-filled shape?).
- **children role: none** — options come from the `items` prop, never JSX
  children (mirror the existing Picker; charter §8).

---

## Colour / material

Token names are inferences anchored to sibling specs + frames; confirm against
`/fetch-components-documentation` before the spec locks (Open question 0).

- **Group container & rows are NOT glass.** In the iOS analog the checkmark list
  sits on a plain rounded system-list card (`light/navigationLink--destination.png`);
  in the macOS radioGroup idiom the group has no surface at all. Glass materials
  (**frosted · regular · clear**, §06) are used by the other Picker variants
  (menu popover = frosted; segmented/wheel indicator = clear) but **radioGroup
  uses no glass** — fixed by the control, no `material` prop (ADR-0016).
- **Selection indicator:**
  - iOS analog (checkmark): a **system-blue checkmark glyph** trailing the
    selected row only → `--lq-color-accent` (theme-stable; unchanged light↔dark,
    proven by comparing `light/navigationLink--destination.png` ↔
    `dark/navigationLink--destination.png`). Icon size `--lq-icon-size-small`,
    `aria-hidden`.
  - macOS radioGroup idiom (radio dot): unselected = ring stroke at a
    label/separator token; selected = ring filled with `--lq-color-accent` and a
    contrasting centre dot (inference; no macOS frame in this capture).
  - Which idiom the web component adopts — trailing **checkmark row** (iOS) vs
    leading **radio dot** (macOS) — is the central render↔HIG tension (Open
    question 2).
- **Labels:** selected & unselected both render at `--lq-color-label-primary`
  (the iOS list rows in `navigationLink--destination.png` show every label at
  full primary contrast — selection is carried by the checkmark, not by dimming
  the other labels). Item-disabled → `--lq-color-label-secondary` (inference).
- **Row separators (iOS analog only):** hairline dividers between rows at the
  system separator token (`light/navigationLink--destination.png`). Whether the
  web radioGroup keeps hairline dividers or uses plain row spacing (macOS idiom
  has no dividers) rides on Open question 2.
- **Scheme flip:** card bg flips frosted-white↔near-black, labels flip
  black↔white, but the **accent checkmark stays system blue** across schemes
  (`light` vs `dark` `navigationLink--destination.png`).
- **`-ic` increased contrast** is colour-only via the token cascade (ADR-0019);
  the component references only base tokens (mirror Toggle/Segmented/Picker;
  never hand-name an `-ic` colour, ADR-0024).

---

## Interaction + motion

- **Selection (frame-proven, iOS analog):** tapping an unselected row moves the
  checkmark to that row. In the `.navigationLink` destination this also
  **auto-pops the navigation stack** back to the parent screen in the same
  gesture (`light/navigationLink--destination.png` → `light/navigationLink--select-one.png`;
  `dark/…--destination.png` → `dark/…--select-three.png`) — that push/pop is a
  navigation artifact of `.navigationLink`, **not** part of a `.radioGroup`. For
  a radioGroup the selection is **in-place**: tap a row → its indicator turns on,
  the previously-selected row's turns off, no navigation.
- **Motion:** selection is effectively an **instant indicator toggle** (checkmark
  appears / radio dot fills). No sliding pill, no liquid-lens magnify, no drum
  scroll — radioGroup has no moving glass element, so there is **no
  `useLiquidLens` usage** (unlike segmented/wheel/toggle). Any fill transition is
  a short opacity/scale settle on the dot (inference; macOS radio has a subtle
  fill fade).
- **Reduced motion:** not separately observable in this capture (no OS Reduce
  Motion toggle driven — Open question 6). Mirror the exemplar: `prefers-reduced-
  motion: reduce` honoured by the engine idle mode (snap, no settle); no
  component-level work needed (inference, consistent with Toggle/Segmented/Picker).
- HIG (ADR-0005) is the authority for the selection feel; mid-flight specifics
  are inference until the implementer captures interactive frames.

---

## Accessibility

Per WAI-ARIA APG — **Radio Group** pattern (cite the pattern, not invented
behaviour).

- **Role:** root `role="radiogroup"` with a required accessible name; each option
  a native **`<input type="radio">`** (+ `aria-checked`) behind its `<label>`.
  Native radio semantics — identical a11y shape to Segmented, which the APG Radio
  Group pattern endorses. (SwiftUI's own a11y tree for the iOS checkmark-list
  analog reports list rows, but the *semantic* single-select-from-mutually-
  exclusive-set is exactly Radio Group.)
- **Accessible name required** — `aria-label` / `aria-labelledby` / associated
  `label`; the group renders no visible group text of its own (mirror Segmented).
- **Keyboard map (APG Radio Group):**
  - `Tab` moves focus **into** the group, landing on the checked radio (or the
    first radio if none checked); `Tab` again moves focus **out**.
  - `↑`/`←` select the previous enabled radio; `↓`/`→` select the next enabled
    radio — arrows **both move focus AND change selection** (APG radiogroup
    semantics), firing `onChange`.
  - `Space` selects the focused radio if not already selected.
  - `Home`/`End` optional → first/last enabled radio.
  - Disabled options are **skipped**; **no wrap** (clamp at ends) — mirror
    Segmented/Picker.
- **Roving tabindex:** exactly one radio is tab-stoppable — `tabIndex={0}` on the
  checked (or first) radio, `tabIndex={-1}` on the rest (native radios in a group
  give this behaviour for free).
- **Focus order:** the group is a single tab stop; within it arrow keys traverse
  the radios. Focus visible only on keyboard (`:focus-visible`).
- **Required `aria-*`:** `role="radiogroup"` + name on the root; `aria-checked` on
  each radio (native); `aria-disabled` for whole-group and per-item disable
  (`data-disabled` is the CSS hook; use `aria-disabled` not the bare `disabled`
  attr where roots are `<div>`, mirror Picker).
- **Color-only (ADR-0019):** selection is conveyed by the **checkmark glyph /
  filled radio dot** (a shape cue), never by colour alone (`light/navigationLink
  --destination.png` shows a checkmark, not merely a blue tint). The system-blue
  accent is supplementary. `-ic` handled by the token cascade.
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow` on `:focus-visible`
  (2px halo of `--lq-color-bg-primary`, then 2px ring of `--lq-color-accent`),
  mirror Toggle/Segmented/Picker. No per-instance ring colour (no `tint` axis).
- **Contrast:** Apple HIG system-colour pairings; e2e axe gate downgrades
  `color-contrast` to warning per ADR-0005 (`runAxeWithHigPolicy`).

---

## Controlled / uncontrolled (ADR-0015/0017)

- **Shape:** value-bearing **string triad** (NOT the boolean `checked` triad) —
  identical to the existing Picker and to Segmented:
  - `value?: string` — controlled selection.
  - `defaultValue?: string` — uncontrolled seed; default `items[0].value`.
  - `onChange(next: string)` — fires the newly-selected item's `value`.
- Passing `value` switches to controlled; otherwise `defaultValue ??
  items[0].value` seeds internal state. The resolved value maps to a checked
  radio for indicator rendering; the public surface is always the string `value`.
- **Missing-selection fallback:** a controlled `value` not present in `items`
  renders **no checked radio** (no raw-key echo), mirror the existing Picker's
  wheel/segmented missing-selection rule.
- **Duplicate `value`s** are a dev-time `console.error` (first wins in
  production); duplicate **labels** are permitted. Mirror the existing Picker.
- `disabled?: boolean` is the whole-group disable (`data-disabled` +
  `aria-disabled` + removed from tab order); per-item `PickerItem.disabled` greys
  + skips that option.
- Satisfies `controlled_props`: a value-bearing control ships `value` +
  `defaultValue` + `onChange` (string-keyed), exactly as the existing Picker does.

---

## SwiftUI naming surface (verbatim identifiers, PickerDemo.swift)

- Binding: `@State private var sel = 1` (Int index into `opts`; seed → "Two").
- Options: `private let opts = ["One", "Two", "Three"]`.
- Row builder: `@ViewBuilder private var rows` — `ForEach(opts.indices, id:
  \.self) { i in Text(opts[i]).tag(i) }`.
- `Picker("Choice", selection: $sel) { rows }` — the picker title / accessible
  name is **`"Choice"`** (not "Picker", the screen title).
- The `.radioGroup` style itself is **not present** in `PickerDemo.swift` (the
  demo exercises `.menu`, `.inline`, `.wheel`, `.navigationLink`, `.palette`);
  `.pickerStyle(.radioGroup)` is the macOS/visionOS analog this component maps to.

---

## Proposed props base + StorySections

- **Props base:** `interface PickerProps extends ControlProps<HTMLDivElement>`
  (non-sizable, non-tintable — matches the existing Picker and the demo's
  authentic surface). Add a `variant: "radioGroup"` literal + reuse the existing
  `items` / `value` / `defaultValue` / `onChange` / `label` / `disabled` /
  `labelProps` surface. No `material` / `perf` / `size` / `tint` props (ADR-0016/
  0023). Flag sizable/tintable only if Open question 3 resolves otherwise.
- **StorySections** (from `STORY_SECTION_VOCAB` = {Styles, Sizes, Roles, States &
  Content, Tint palette, Layout, Placement, Density, Content}):
  | Vocab section | Covers | Rationale |
  |---------------|--------|-----------|
  | `Styles` | the `radioGroup` variant itself (alongside the other Picker variants if folded in) | 1:1 with `pickerStyle`. |
  | `States & Content` | selected / unselected rows, whole-group `Disabled`, per-item disabled, the `One/Two/Three` option set (selection on `Two`) | selection + disabled surface. |
  Not proposed (no demo evidence): `Sizes`, `Tint palette`, `Roles`, `Layout`,
  `Placement`, `Density`, `Content`. Add `Sizes`/`Tint palette` only if Open
  question 3 flips to sizable/tintable.

---

## Open questions for the human

0. **Missing doc-fetcher bundle.** No `tmp/refs/picker-radio-group.md` and no
   Figma JSON exist. Colour/token/a11y names here are synthesised from siblings
   (Picker/Segmented/Toggle) + frames + APG, not a fetched bundle. Run
   `/fetch-components-documentation picker-radio-group` before the spec locks
   token names?
1. **Variant vs component (the structural one).** Per the project decision
   "checkbox/radio = variants (Picker(.radioGroup))", should this ship as a new
   `variant: "radioGroup"` literal folded into the **existing** `Picker`
   (`src/components/picker/`, whose spec already reserves `.radioGroup` as
   out-of-scope-for-now), or as a separate `picker-radio-group` export? The
   existing Picker's `variant` union is `"menu" | "wheel" | "segmented"`.
2. **Render idiom: checkmark row (iOS) vs radio dot (macOS) — the render↔HIG
   tension.** The only sim render of a single-select list is the iOS
   `.navigationLink` **destination** (trailing blue **checkmark**, hairline
   dividers, plain list card — `light/navigationLink--destination.png`). But
   `.radioGroup` is a **macOS** style whose HIG idiom is a **leading circular
   radio button** (empty ring / filled dot), vertically stacked, no dividers.
   Which does the web `radioGroup` adopt — the captured iOS checkmark-list, the
   HIG macOS radio-dot, or a platform-conditional of both? This is not an
   auto-win for the render (ADR-0005/0027); needs a human call.
3. **Size + tint axes.** The demo exercises neither `.controlSize` nor `.tint`,
   and there's no per-size/per-tint reference frame. Keep the component
   **non-sizable + non-tintable** (`ControlProps`, accent = system blue), matching
   the existing Picker — or make it `SizedControlProps` + `tint?: LiquidColor` to
   match macOS radio-button conventions, accepting inference-only geometry?
   (Conservative default chosen above: `ControlProps`.)
4. **Orientation.** HIG radio groups are vertical; the captured analog is
   vertical. Is a horizontal `orientation` axis ever needed, or is vertical the
   only supported layout in v1? (Recommend vertical-only.)
5. **Selection-dot material.** Other Picker variants put glass on their moving
   element (menu popover = frosted, segmented/wheel indicator = clear). A radio
   group has no moving glass element. Confirm the selection indicator (checkmark
   or radio dot) is a **flat token-filled shape with no glass/lens** — i.e. this
   variant uses **no `GlassPrimitive` and no `useLiquidLens`**, unlike every other
   Picker variant.
6. **Reduced-motion.** The checkmark/dot fill transition under `prefers-reduced-
   motion: reduce` was not exercised in this capture. Confirm the engine-idle
   snap (no settle) is sufficient, or schedule a follow-up capture if the fill
   animation matters to the spec.
