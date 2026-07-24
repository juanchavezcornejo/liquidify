# SearchField — behaviour brief

Authoritative behaviour brief for the `search-field` component, synthesised
from the live iOS 26 demo-app render (`refs/sim/search-field/`), the demo-app
Swift source (`SearchFieldDemo.swift`), Apple HIG (design-intent authority,
ADR-0005), and the WAI-ARIA APG. Render/motion claims cite a captured frame;
HIG governs design intent; a render↔HIG conflict is logged as an open question,
not silently resolved. Sim is the primary render oracle (ADR-0027).

The web analogue of SwiftUI's `.searchable(text:placement:prompt:)` +
`.searchScopes(_:activation:)` modifiers — the system search field: a glass pill
with a leading magnifier, an inline clear glyph, an outer cancel button while
active, and an optional scope bar beneath.

## SwiftUI surface

The demo attaches `.searchable` and `.searchScopes` to a `List` inside a
`NavigationStack` (`SearchFieldDemo.swift`, one `DemoSection` titled
`"searchable + scope"`). There is no `VariantGrid` sweep — no size, tint,
`Stateful`, or `SizeSweep` axis. The component is thus a single hand-built
instance, not a matrix.

### States (interaction states of one instance)

| State | Anatomy on screen | Frame (light / dark) |
|---|---|---|
| idle / inactive | Rounded glass pill, leading magnifier glyph, placeholder `"Search components"` in secondary gray. No clear glyph, no outer cancel button, no scope bar. Nav title `"Components"` + back chevron present. Full list. | `initial.png` (both) |
| focused, empty query | Caret shown; **outer round glass cancel "X"** appears at the trailing edge; nav title/back chevron collapse away. **No inline clear glyph** (no text). **No scope bar yet.** List still full. | `focused-empty.png` (light; dark analog) |
| typing / filtered | Typed `"Search"`: **inline clear glyph** (`x.circle.fill`) appears inside the pill trailing edge; list filters live to the single matching row; the **scope bar** (`All` / `Installed` segmented glass pill) drops in below the field. | `typing.png` (both) |
| scope switched | Tapping `Installed` glides the selected-segment fill to that segment. In this demo the list does **not** re-filter by scope (`filtered` reads `query` only; `scope` is stored-but-unused). | `scope-installed.png` (both) |
| cleared, still focused | Tapping the inline clear glyph resets query to `""`; list returns to all six items; field keeps focus/caret; scope bar retracts; the scope selection persists as pill state. | `cleared-focused.png` (light only) |
| unfocused / cancelled | Tapping the outer cancel "X" defocuses; nav title + back chevron return; scope bar and cancel button gone; list full. Visually identical to idle. | `unfocused-cancel.png` (both) |

### Sizes → SIZE_SCALE

**Non-sizable.** `SearchFieldDemo.swift` exercises no `controlSize` axis and no
`VariantGrid` sweep. Apple ships a single search-field geometry. No `size` prop;
therefore **no** value from `SIZE_SCALE` (`mini · small · regular · large ·
xlarge`) is surfaced. No `Sizes` StorySection. (Mirrors TextField, which is
likewise non-sizable — ADR-0023.)

### Key modifiers exercised

- `.searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search components")`
- `.searchScopes($scope) { ForEach(Scope.allCases) { Text($0.rawValue).tag($0) } }`
- Scope enum: `Scope: String, CaseIterable { case all = "All", installed = "Installed" }` — raw values are the exact segment labels.

## API map — SwiftUI → React prop

WebFetch of `developer.apple.com/documentation/swiftui/view/searchable(text:placement:prompt:)`
(and the sibling `searchScopes` page) confirms the modifier family below. This
table is the source for the spec's `### SwiftUI → React prop map` under Variants.

| SwiftUI modifier / parameter | React `<SearchField>` prop | Notes |
|---|---|---|
| `.searchable(text:)` `text: Binding<String>` | `value` (controlled) / `defaultValue` (uncontrolled seed) + `onChange(next: string)` | String-bearing controlled triad (ADR-0015 / ADR-0017), wired through the shared `useControllableState`. `Binding<String>` splits into `value`+`onChange` or read-once `defaultValue`. `onChange` fires the next string on every edit; never while `disabled`. Default `defaultValue=""`. |
| `.searchable(prompt:)` `prompt: LocalizedStringKey` | `placeholder` | The field's prompt/placeholder. Demo literal: `"Search components"` (verbatim if used as a fixture). |
| `.searchable(placement:)` `SearchFieldPlacement` (`.automatic` / `.navigationBarDrawer` / `.toolbar` / `.navigationTitle` / `.sidebar`) | **not a prop** (out of scope) | Placement is a navigation-integration concern (where SwiftUI hangs the field in a nav stack). A standalone React field has no nav-bar host to place into; the demo's `.navigationBarDrawer(displayMode: .always)` maps to "always-visible inline field". Log as open question if a hosted placement is ever needed. |
| `.searchScopes($scope) { … }` | `scopes` items collection + `scope` (controlled) / `defaultScope` + `onScopeChange(next)` | Second controlled triad for the scope bar. Modelled as a segmented radio-group (see SegmentedControl exemplar). Each scope tag → an item with `value` + visible label. Demo scopes: `all="All"`, `installed="Installed"`. |
| `.searchScopes(_:activation:)` `SearchScopeActivation` (`.automatic` / `.onTextEntry` / `.onSearchPresentation`) | `scopeActivation?: "onTextEntry" \| "onSearchPresentation"` (inferred; see open question 1) | Governs **when** the scope bar appears. The reference render shows it appearing on non-empty text (`onTextEntry`-like), not on bare focus — this is the render behaviour; HIG allows either. |
| clear affordance (`x.circle.fill`, system-provided) | built-in **clear button** + `onClear?` (optional) | Not a distinct SwiftUI modifier — the system draws it automatically when text is non-empty. Renders as an in-field button; clearing sets value to `""` and fires `onChange("")`. |
| cancel affordance (outer "X", system-provided) | built-in **cancel button** + optional `onCancel?` / `active`/`defaultActive`/`onActiveChange` triad (see Controlled) | System-provided; appears while the field is active/focused; defocuses + clears on tap. |
| `.disabled(true)` | `disabled?: boolean` | From `ControlProps`; native `disabled` on the inner input. No sim frame (open question 4). |

Controlled-triad splits: **two** independent string/selection triads — the query
text (`value`/`defaultValue`/`onChange`) and the scope selection
(`scope`/`defaultScope`/`onScopeChange`) — plus an **optional** presentation
triad for the active/cancel state (`active`/`defaultActive`/`onActiveChange`).

## Colour / material

Mapping to `@liquidify` tokens and glass materials (frosted · regular · clear).
Values are inferred from the frames; no pixel values are invented — any gap is
closed by a semantic token in `@liquidify/tokens`.

- **Field shell (the pill):** translucent frosted-glass rounded pill —
  `GlassPrimitive material="regular"`. Near-white translucent in light, charcoal
  translucent in dark; the diagonal backdrop bleeds through in both
  (`initial.png` light vs dark). Adaptive fill via
  `light-dark(var(--lq-color-fill-primary-light), …-dark)`; hairline via
  `--lq-color-separator`; full-capsule radius (`--lq-radius-full` / pill), unlike
  TextField's `--lq-radius-md`. Material is **not** a consumer prop
  (extends `ControlProps`, ADR-0023).
- **Leading magnifier glyph + placeholder text:** secondary label token
  `--lq-color-label-secondary-{light,dark}` (mid-gray both themes,
  `initial.png`).
- **Typed content text:** primary label token
  `--lq-color-label-primary-{light,dark}` — near-black (light) / near-white
  (dark) (`typing.png`).
- **Caret + accent:** system blue, slightly desaturated in dark
  (`--lq-color-system-blue-default-{light,dark}`) (`typing.png` both). If a
  `tint` axis is offered it recolours caret/selection only, at the field's own
  discretion — but no tint axis appears in the demo (open question 5).
- **Inline clear glyph (`x.circle.fill`):** filled circle, secondary-gray glyph
  on a subtle fill; in dark reads as a light glyph on a translucent chip
  (`typing.png` dark).
- **Outer cancel button:** a separate **round glass button** — its own
  `GlassPrimitive` surface (circular), trailing the field. Present only while
  active (`focused-empty.png`, `typing.png`); gone on defocus
  (`unfocused-cancel.png`).
- **Scope bar:** a horizontally segmented glass pill directly under the field —
  the SegmentedControl material contract applies: a **dark translucent track**
  with a **lighter translucent-grey glass indicator pill** behind the selected
  segment (`material="clear"` on the indicator). Selected fill glides between
  segments; dark-mode fill is a soft warm-gray glass, not pure black
  (`typing.png` → `scope-installed.png`). Reuse SegmentedControl tokens rather
  than re-deriving.

## Interaction + motion

Render frames are post-`settle()` (no mid-animation frames captured, ADR-0027);
timing is HIG-standard `.searchable`, marked as inference where not observed.

- **Focus (idle → active):** the outer cancel button fades in; in the SwiftUI
  nav-bar host the nav title + back chevron animate out as the field grows — a
  navigation-host effect not reproduced by a standalone web field. Before/after:
  `initial.png` → `focused-empty.png` (light). Inferred easing/duration.
- **Scope bar appearance:** the scope bar slides/fades in beneath the field the
  moment it becomes active-with-text; before/after: `focused-empty.png` (no bar)
  → `typing.png` (bar present). See open question 1 on the exact trigger.
- **Scope selection:** the indicator pill glides along the segment axis on tap
  (`typing.png` `All` → `scope-installed.png` `Installed`) — the SegmentedControl
  liquid-lens glide behaviour.
- **Clear:** tapping the inline glyph resets text and retracts the scope bar
  (`cleared-focused.png`).
- **Cancel / defocus:** reverse of focus — cancel button + scope bar retract, nav
  chrome returns (`scope-installed.png` → `unfocused-cancel.png`).
- **Reduced motion:** no reduced-motion variant was observable (the sim driver
  exposes no OS Reduce-Motion toggle). Per catalog convention, honour
  `prefers-reduced-motion`: cross-fade/instant the scope-bar reveal and the
  indicator glide, using `--lq-duration-*` / `--lq-easing-*` gated on the media
  query (inference — no frame).

## Accessibility

Cites WAI-ARIA APG (Landmark: Search; and the searchbox/textbox roles) and
ADR-0019.

- **Search landmark:** wrap the field in `role="search"` (a `<search>` element
  or `<form role="search">`) — the APG Search landmark pattern. If more than one
  search region can exist, give it an accessible name via `aria-label`.
- **Search input:** native `<input type="search">` — implicit ARIA `searchbox`
  role, giving IME, selection, caret, and platform keyboard behaviour a
  `div[role=searchbox]` cannot (mirrors TextField's native-element rationale).
  Required accessible name via `aria-label` / `aria-labelledby`; the placeholder
  is not a substitute for a name.
- **Clear button:** a real `<button type="button">` with an accessible name
  (e.g. `aria-label="Clear search"`); reachable by keyboard; only rendered when
  the value is non-empty (do not leave a focusable-but-invisible control).
- **Cancel button:** a real `<button type="button">` with an accessible name
  (e.g. `aria-label="Cancel"`); rendered only while active.
- **Scope bar:** a single-select group — model as `role="radiogroup"` with
  `role="radio"` segments (SegmentedControl exemplar) OR a `tablist`/`tab` set;
  radiogroup is preferred to match SegmentedControl. Required group accessible
  name. Selection conveyed by indicator **position** + `aria-checked`, never by
  colour alone (ADR-0019).
- **Keyboard map:**
  - Type → edits query, fires `onChange`, filters live.
  - `Escape` → clears the query if non-empty; a second `Escape` (or `Escape` on
    an empty field) cancels/defocuses (macOS/HIG search convention; inference —
    confirm the two-step vs one-step during spec).
  - `Enter` → submits the enclosing form (native default); a dedicated
    `onSubmit` is deferred (mirrors TextField).
  - `Tab` → moves to the clear button (when present), then out; scope-bar
    segments use arrow-key roving focus within the radiogroup.
- **Focus order:** input → inline clear button (when present) → outer cancel
  button (when active) → scope bar, in natural DOM order. Disabled uses native
  `disabled` (removes from tab order).
- **Focus ring:** `:focus-visible` per WCAG 2.2 SC 2.4.13 on the input and each
  button — a `--lq-color-bg-primary` inner halo + `--lq-color-accent` outer ring.
  Inferred (no focus frame capturable, ADR-0027).
- **Colour-only:** state (active, selected scope, disabled) conveyed by
  position/opacity/text, not colour alone (ADR-0019) — satisfied by construction.
- **Contrast:** placeholder secondary-gray vs field follows HIG label pairings
  (`--lq-color-label-secondary` / fill); the e2e axe gate treats
  `color-contrast` as a warning (ADR-0005), never a failure.

## Controlled / uncontrolled (ADR-0017)

`SearchField` carries **two required** controlled triads and **one optional**:

1. **Query text** — `value?: string` (controlled) / `defaultValue?: string`
   (uncontrolled, default `""`) + `onChange?(next: string)`. String-bearing
   triad through `useControllableState`. `onChange` fires the next full string on
   every edit and on clear (`""`); never while `disabled`.
2. **Scope selection** — `scope?` (controlled) / `defaultScope?` +
   `onScopeChange?(next)`. Selection-bearing triad over the `scopes` collection
   (segment identity is the item `value`, not its label — SegmentedControl
   collection contract). Present only when `scopes` is supplied.
3. **Active / presentation** (optional) — `active?: boolean` /
   `defaultActive?: boolean` + `onActiveChange?(next: boolean)` to externally
   drive the focused/cancel-visible state, plus `onCancel?()` / `onClear?()`
   convenience callbacks. If omitted, active state is internally managed off
   focus/blur.

Callback truth: exactly one `onChange` per edit; semantic payload (string for
query, item value for scope, boolean for active); never fired while `disabled`.
`ref` targets the **native `<input>`** (`Ref<HTMLInputElement>`), the primary
interactive element — never the wrapper (TextField ref-retarget precedent,
charter §4).

## Open questions (for the human)

1. **Scope-bar trigger — render↔HIG.** The reference shows the scope bar
   appearing on **non-empty text** (`focused-empty.png` has none; `typing.png`
   has it), i.e. `SearchScopeActivation.onTextEntry`. HIG/SwiftUI default is
   `.automatic`, which often shows scopes on **search presentation** (bare
   focus). Which does the React component adopt as default — `onTextEntry`
   (matches this render) or `onSearchPresentation` — and do we expose
   `scopeActivation` at all? (Not an auto-win; render vs HIG conflict.)
2. **Scope semantics.** In the demo `scope` is `@State`-only and does **not**
   filter the list (only `query` drives `filtered`). Is the React scope purely a
   presentational segmented control (no built-in filtering contract, caller owns
   filtering), or should scope drive filtering? Recommend: presentational +
   `onScopeChange`, caller filters — but confirm.
3. **Cancel/clear as a controlled presentation triad.** Should the
   active/cancel-visible state be publicly controllable
   (`active`/`defaultActive`/`onActiveChange`), or fully internal off
   focus/blur? The demo's cancel button is a nav-integration affordance; a
   standalone web field may not need the outer cancel at all (only the inline
   clear). Decide whether the outer cancel button ships.
4. **Disabled state.** No sim frame exists for a disabled search field (the demo
   never disables it). If a `disabled` state ships, its visuals fall back to
   HIG + the TextField disabled-dimming pattern (doc-fetcher/HIG fallback,
   no render truth).
5. **Tint axis.** No tint axis appears in the demo (no `TintSweep`). Confirm
   SearchField has **no** `tint` prop (like SegmentedControl) versus a
   caret/selection-only tint (like TextField). Recommend: no tint axis.
6. **StorySections.** No canonical `STORY_SECTION_VOCAB` was locatable to
   confirm names. Proposed: **States** (idle / focused-empty / typing-filtered /
   cleared / cancelled) and **Composition** (field + scope bar as one unit).
   Confirm the exact enumerated section names during `/plan-spec`.
7. **`Escape` behaviour.** Confirm one-step (Escape always cancels/defocuses) vs
   two-step (Escape clears text first, then cancels) — no focus/keyboard frame
   was capturable to disambiguate.
