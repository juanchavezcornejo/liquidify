# Tabs — behaviour brief (LQ-719)

Authoritative behaviour brief synthesised from the authentic demo-app render
(`refs/sim/tabs/`, iOS-26 simulator, read-only per ADR-0027), its Swift source
(`~/Projects/demo-app/Sources/Screens/Controls/TabBarDemo.swift`), and Apple HIG
"Tab bars" as the design-intent authority (ADR-0005). This is the input for
`/plan-spec`; render/motion claims cite a frame, HIG owns design intent, and any
render↔HIG conflict is logged as an open question rather than silently resolved.

## Naming (checkpoint required)

- Demo-app identity: `DemoCatalog` case `.tabBar`, list row **"Tab Bar"**,
  SF Symbol `squares.below.rectangle`, screen built by `TabBarDemo()`.
- Board ticket **LQ-719** names this **TabBar** (iOS-26 floating glass bottom
  tab bar).
- SwiftUI source vocabulary is **`TabView`** (container) + `.tabItem` (per tab).
  The React ecosystem convention for this pattern is **`Tabs`** (compound:
  `Tabs` / `Tabs.Tab` or an `items` model).
- **Naming is a human checkpoint.** Three candidate names are in play — `TabBar`
  (ticket + demo screen), `Tabs` (React idiom), `TabView` (SwiftUI source). The
  SwiftUI→React map below assumes canonical **`Tabs`** with the SwiftUI
  `TabView` lineage documented; the spec must confirm before locking. See Open
  Questions Q1.

## SwiftUI surface

What the demo exercises (verbatim from `TabBarDemo.swift`):

- **Container:** `TabView { … }` — two static instances, each three tabs, each
  wrapped `.frame(height: 320).clipShape(RoundedRectangle(cornerRadius: 18))`.
- **Per tab:** child view `.tabItem { Label(title, systemImage: icon) }` — an
  icon + text label pair.
- **Badge:** `.badge(_:)` — overloaded, accepts `Int` (`.badge(8)`) or `String`
  (`.badge("!")`).
- **No `TabView(selection:)`** binding is shown → the demo is uncontrolled,
  first-tab-default selection.
- **No `.tabViewStyle`** variant (no `.page`), **no `.tint`** override, **no
  size axis** (confirmed absent from `VariantGrid.swift`).

### States (from frames)

- **Selected tab** — one at a time; icon + label render in system-accent blue
  and sit on their own inner glass "chip" capsule inside the bar
  (`light/basic-tabs--home.png`, chip behind "Home").
- **Unselected tab** — default foreground (black in light, white in dark), no
  chip (`light/basic-tabs--search.png`, "Home"/"Profile" plain).
- **Badged** — a small red filled circle pinned to the icon's top-right,
  persists regardless of selection and regardless of theme
  (`light/with-badges--inbox.png` "8"; `light/with-badges--alerts.png" "!"
  still shown after Alerts is selected, Inbox "8" persists while unselected).
- **Pressed / hover / disabled** — not exercised in the demo (inferred:
  standard control press feedback; disabled deferred — Open Q5).

### Variants (structural axes the demo shows)

- **Badge / no-badge** — the only structural variant ("Basic tabs" vs "With
  badges" sections).

### Sizes → `SIZE_SCALE`

- **No size sweep exists** for Tab Bar in the demo-app (`VariantGrid.swift` has
  no TabBar entry). This is a fixed-height system chrome, not a sizable control
  (contrast Toggle/Slider). Recommendation: **do not add a `size` axis**; the
  bar height is a fixed system metric. If the spec later needs one it must map
  to the canonical `SIZE_SCALE` (`mini · small · regular · large · xlarge`,
  ADR-0018) — never `sm`/`md`/`lg` — but the reference gives no basis for it.
  See Open Q5.

### Key modifiers

- `.tabItem { Label(title, systemImage:) }` → each tab's title + icon.
- `.badge(_:)` → per-tab badge (Int or String).
- `.frame(height:)` / `.clipShape(RoundedRectangle(cornerRadius: 18))` are the
  *demo host* wrapping the TabView into a card — **not** part of the tab-bar
  component itself (the bar is the floating capsule inside).

## SwiftUI → React prop map

This is the source for the spec's `### SwiftUI → React prop map` under Variants.
Canonical React name assumed **`Tabs`** (pending Open Q1).

| SwiftUI init / modifier | React prop / shape | Notes |
| --- | --- | --- |
| `TabView { … }` | `<Tabs items=… />` or compound `<Tabs><Tabs.Tab/></Tabs>` | container; compound-vs-items is a spec decision (Open Q2) |
| `TabView(selection: $x)` | `value` + `onChange` (controlled triad) | not shown in demo; React convention adds it (ADR-0015). Split of the controlled triad below |
| (implicit first-tab default) | `defaultValue` | `@defaultValue` = first item's `value` (mirrors Picker) |
| `.tabItem { Label(t, systemImage: i) }` | per-item `{ value, label, icon }` | `label` = title text; `icon` = the SF-Symbol-analogue node/name |
| `.badge(8)` (Int) | `badge?: number \| string` | numeric badge |
| `.badge("!")` (String) | `badge?: number \| string` | string badge; single union prop mirrors the SwiftUI overload (Open Q3) |
| `.tint(_:)` (not shown) | `tint` from shared `TintableControlProps` | default `accent` (systemBlue); demo confirms selected tint is always system accent regardless of content colour |
| `.tabViewStyle(.page)` (not shown) | — | out of scope v1; bottom bar only |
| `.frame`/`.clipShape` (demo host) | — | not part of the component |

### Controlled-triad split (ADR-0015 / ADR-0017)

- `value?: string` — controlled selected tab key; presence switches to
  controlled mode.
- `defaultValue?: string` — uncontrolled initial selection; `@defaultValue`
  first item's `value`.
- `onChange?: (value: string) => void` — fired on tab activation with the newly
  selected key.

Mirror `useControllableState` exactly as Picker does
(`packages/@liquidify/react/src/components/picker/picker.tsx`).

## Colour / material

Mapping to `@liquidify` tokens + the three glass materials (frosted · regular ·
clear). GlassPrimitive `material` vocabulary in this repo is `frosted` /
`regular` / `clear`.

- **The floating bar** renders as a pill-shaped capsule inset from the content,
  on its own glass surface distinct from the content above — near-white
  translucent in light (`light/basic-tabs--home.png`), near-black translucent in
  dark (`dark/basic-tabs--home.png`), adapting to the diagonal background rather
  than a fixed fill. → **`regular`** material (the frosted/regular chrome pill),
  same family as Stepper's capsule.
- **The selection chip** (inner capsule behind the selected tab) is a distinct,
  *lighter* glass surface layered inside the bar — a lighter oval in light,
  a lighter-grey capsule against near-black in dark (`dark/basic-tabs--home.png`).
  → **`clear`** coat-over-glass indicator, the same pattern Segmented/Toggle use
  for their gliding selection pill (an opaque rest coat fading to clear glass).
- **Selected tint:** icon + label in system-accent blue **always**, independent
  of the content colour behind (green panel + blue "Search" label in
  `light/basic-tabs--search.png`; red panel + blue "Alerts" in
  `light/with-badges--alerts.png`). → `--lq-color-accent` via the shared `tint`
  prop, default `accent`.
- **Unselected foreground:** default label colour — token
  `--lq-color-label` (black in light, white in dark), per
  `light/basic-tabs--search.png`.
- **Badge:** small filled **red** circle, top-right of the icon, unchanged
  across selection and theme (`dark/with-badges--alerts.png` still red). → maps
  to the system red notification token (systemRed / `--lq-color-red`); **not**
  the component `tint`.
- All colours must resolve from `--lq-*` tokens (ADR-0003) — no raw hex; never
  invent pixel values (the 18pt content-card radius is the demo host's, not the
  bar's).

## Interaction + motion

Motion was sampled as discrete rest-state frames (no video/gif this pass), so
transitions are inferred from state deltas and grounded in HIG, not observed
mid-flight.

- **Tap to select:** tapping an unselected tab moves selection to it; the
  selection chip relocates from the previous tab to the tapped tab (compare
  `light/basic-tabs--home.png` → `--search.png` → `--profile.png`). The content
  region swaps to the new tab's view.
- **Chip slide (inferred):** iOS-26's native floating tab bar slides the
  selection chip between tabs. This is the same signature glide the Segmented
  indicator uses in this library (spring-driven `translateX` with optional
  velocity-stretch) — the reuse candidate for parity. Not captured
  mid-transition; easing/duration to be verified at `/check-component` against
  HIG, not fabricated here (Open Q4).
- **Content transition:** rest-state stills show the content region switching to
  the new tab with no crossfade artifact — treat as an instant/native swap
  unless HIG dictates otherwise.
- **Reduced motion:** not exercised. Per library convention, honour
  `prefers-reduced-motion` — the chip should cut rather than slide, badges and
  colour unaffected. Confirm scope (Open Q6).

## Accessibility

WAI-ARIA "Tabs" pattern (APG — Tabs pattern) is the contract; cite APG for role
and keyboard, ADR-0017/0019 for the library's semantic-HTML + colour-only rules.

- **Roles:** container `role="tablist"`; each tab `role="tab"` with
  `aria-selected` (true on the active tab, false otherwise); each associated
  content panel `role="tabpanel"` with `aria-labelledby` pointing at its tab.
  (APG Tabs pattern.)
- **Selection follows focus?** APG allows automatic (select on focus) or manual
  activation. Given a bottom tab bar that swaps primary content, recommend
  **automatic activation** to match the iOS tap-to-switch feel — spec to confirm.
- **Names:** each tab's accessible name = its text label ("Home", "Inbox", …);
  the tablist itself needs an `aria-label` (e.g. "Main"). Note from capture: the
  sim a11y tree exposed only the selected tab's icon label plus an opaque
  `Group "Tab Bar"` — unselected tabs were not individually labelled in idb's
  tree; the React implementation must label **every** tab regardless (ADR-0017),
  so this is a fidelity *improvement*, not a mirror of the opaque native tree.
- **Badge a11y:** the badge value must be announced with its tab (e.g. append
  "8 items" / an appropriate description to the tab's accessible name via
  `aria-label` or visually-hidden text) — a red dot alone is colour-only and
  fails ADR-0019; the numeric/string value carries the meaning.
- **Keyboard map (APG Tabs, horizontal):**
  - `Tab` — moves focus into the tablist (to the active tab), then out to the
    tabpanel; the tablist is a single tab stop (roving `tabindex`).
  - `ArrowLeft` / `ArrowRight` — move between tabs (roving tabindex);
    with automatic activation, selection follows.
  - `Home` / `End` — first / last tab.
  - `Enter` / `Space` — activate the focused tab (required if manual activation
    is chosen).
- **Focus order:** tablist is one stop; arrows move the roving focus among tabs;
  focus then proceeds to the tabpanel content. Selected tab carries a visible
  focus ring (shared focus-ring token), not colour alone.
- **Colour-only (ADR-0019):** selection is signalled by the glass chip +
  (optionally) label weight in addition to the accent tint, so it survives
  forced-colors / colour-blind viewing — do not rely on blue alone.

## Controlled / uncontrolled (ADR-0015)

- Uncontrolled by default: `defaultValue` (→ first item's `value`) with internal
  state; `onChange` reports changes.
- Controlled when `value` is supplied: rendered selection always reflects
  `value`; consumer owns it via `onChange`.
- Shape: `value?: string`, `defaultValue?: string`, `onChange?: (value:
  string) => void` — string keys (each item's stable `value`), identical to
  Picker's triad. Wire via `useControllableState`.

## Open questions for the human

1. **Canonical name** — `TabBar` (LQ-719 + demo screen "Tab Bar"), `Tabs`
   (React idiom, assumed in the map above), or `TabView` (SwiftUI source)?
   Locks the public export + directory before `/plan-spec`.
2. **API shape** — compound (`<Tabs><Tabs.Tab/></Tabs>`) vs `items` array model
   (like Picker). Demo has three static tabs either way; pick one for v1.
3. **Badge type** — single `badge?: number | string` union mirroring SwiftUI's
   `Int`/`String` `.badge` overload, or normalise to string only?
4. **Chip-slide motion** — easing/duration were not captured mid-transition;
   confirm the plan reuses the Segmented spring glide and verify against HIG at
   `/check-component` rather than guessing values.
5. **Size axis** — the demo has none and the bar is fixed system chrome;
   confirm **no** `size` prop (recommended). Also: is a **disabled** tab state
   in scope? (not exercised in the demo.)
6. **Reduced motion / `tabViewStyle`** — confirm `prefers-reduced-motion`
   (chip cut vs slide) is in scope, and that paged/`.page` style and per-tab
   `.tint` overrides are explicitly out of scope for v1 (none captured).
7. **Content panels** — the demo host clips a 320pt card; confirm the React
   component owns the `tabpanel` region (renders children per tab) vs being a
   bar-only chrome component that a consumer pairs with their own panels.
