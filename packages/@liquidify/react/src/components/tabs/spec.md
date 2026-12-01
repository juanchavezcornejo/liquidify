# Tabs

A single-select navigation control rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `TabView { … }` with per-tab
`.tabItem { Label(_, systemImage:) }` and `.badge(_:)` — the iOS-26 floating
glass bottom **tab bar** (demo-app screen "Tab Bar", LQ-719).

> **Resolved (orchestrator, 2026-07-16, autonomous run).** Q1/Q2/Q7 are
> resolved iOS-faithful-first (ADR-0014 iOS-only, ADR-0027 sim is the fidelity
> oracle), library-consistency-second: the canonical React name is **`Tabs`**
> (React idiom) with the SwiftUI `TabView` lineage documented; the board
> ticket **LQ-719 keeps its "TabBar" title** (not renamed) while the public
> export is `Tabs`; and the component **owns both the tablist and the tabpanel
> region** (Q7) — each tab supplies its own panel content and Tabs mounts only
> the active one. Names below are written as `Tabs` throughout.
>
> **Amended (2026-08-02).** Q2 is re-resolved to the **compound `Tabs.Item`
> children** model, mirroring `SegmentedControl` (the closest sibling control):
> tabs are JSX children, not an `items` data array, and each `Tabs.Item`'s
> `children` ARE that tab's panel content — the React shape of SwiftUI's
> `.tabItem` modifying its content view. Item identity, duplicate-`value`
> rejection, and active-id reconciliation run through the shared
> `shared/collection` contract, exactly as SegmentedControl does.
>
> **Reference provenance (2026-08-02).** The demo-app has **two** tab screens:
> "Tab Bar" (`TabBarDemo.swift`, the `.tabItem` spelling) — the screen this spec
> and every StorySection were cut from — and "Tab" (`TabDemo.swift`, the modern
> iOS-18 `Tab` / `TabSection` builder API). `TabDemo`'s sections are reconciled
> here too: "Value-based selection" is the Controlled StorySection, "Badges" the
> `badge` axis, and its three remaining sections (Search role, Sidebar adaptable
> + TabSection, Page style) are each named in Out of scope. No demo-app section
> across either screen is unaccounted for.

## Purpose

A control that presents several mutually-exclusive views and lets the user
switch between them by tapping a labelled tab — the canonical glass tab bar.
Exactly one tab is selected at a time; selecting a tab reveals its associated
content panel and moves the selection indicator to it. It is the web analogue
of SwiftUI `TabView`, where each child view carries a
`.tabItem { Label(title, systemImage: icon) }` and an optional `.badge(_:)`.

The signature form is the iOS-26 **floating glass bar**: a pill-shaped capsule
inset from the content, rendered on its own `regular`-material glass surface
that adapts to the background behind it (near-white translucent in light,
near-black translucent in dark). The **selected** tab sits on an inner glass
**chip** — a lighter `clear`-material capsule that glides between tabs using the
same liquid-lens indicator motion as Toggle, Slider, Segmented, and Picker's
`segmented` style. The selected tab's icon and label render in the system accent
(system blue by default); unselected tabs render in the default label colour.
Selection is conveyed by chip **position** in addition to the accent tint, never
by colour alone (ADR-0019).

Following the reference, the glass materials appear on the **floating and moving
elements only**: the floating bar (`regular`) and the gliding selection chip
(`clear`). The content panel and the individual tab buttons are not glass —
identical framing to Picker, whose floating popover and sliding pill are the
only glass surfaces.

## Anatomy

The DOM root is an outer wrapper `<div>` carrying `data-orientation`,
`data-content-placement`, and (when disabled) `data-disabled`. It has **no ARIA role of its own** — it is the
composition host for the tablist bar and the tabpanel region, and the single
forwarded semantic root. The public `ref` is `Ref<HTMLDivElement>`
(`TabsProps extends TintableControlProps<HTMLDivElement>`, charter §4) and
targets this outer wrapper. All inherited/unknown props spread onto this root
(no silently-discarded props — audit §16). There are no secondary refs; the bar,
chip, tabs, and panel are internal.

Inside the root, two regions — emitted in the order `contentPlacement` dictates
(`"top"`, the default and the reference iOS arrangement: panel then bar;
`"bottom"`: bar then panel). The regions are **reordered in the DOM**, not
flipped visually, so reading and focus order always match what is on screen:

1. **Tabpanel region** — a `<div role="tabpanel">` for the active tab. It
   carries `id={panelId(value)}`, `aria-labelledby={tabId(value)}` (points at
   the active tab), and `tabIndex={0}` (the panel is a focus stop after the
   tablist). It renders the active item's content node. **The component owns
   the panel** (recommended, Q7): each `Tabs.Item`'s `children` ARE its panel
   content, and Tabs renders exactly the active tab's children, wiring
   `id`/`aria-labelledby` automatically. Only the active panel is mounted; inactive panels are not in
   the DOM (unmount-on-hide, v1).

2. **Floating tab bar** — a `<div role="tablist" aria-label>` wrapped by one
   `GlassPrimitive material="regular"` (the floating chrome pill; material fixed
   by the component per ADR-0016/0023, not a consumer prop). It is positioned as
   an inset floating capsule (`--lq-radius-pill`, ambient shadow). It contains:

   - **Selection chip** — one `GlassPrimitive material="clear"` indicator whose
     `transform: translateX(var(--lq-lens-x))` is driven by the smoothed lens
     position, gliding behind the selected tab. This is the **only moving glass**
     in the component; it reads as a lighter coat-over-glass capsule (the same
     rest-coat→clear-glass pattern Segmented/Toggle use). `aria-hidden`.
   - **Tabs** — each item renders a `<button role="tab" type="button">` with
     `id={tabId(value)}`, `aria-selected`, `aria-controls={panelId(value)}`,
     and roving `tabIndex` (`0` on the selected tab, `-1` on the rest). The tab
     is a **column**: an icon slot (`aria-hidden`) stacked **above** a text label
     routed through the `Text` primitive (`variant="caption"`,
     `color="inherit"` so selected tabs keep their accent authority; ADR-0028),
     matching the iOS tab-bar cell. The **label leads in the DOM** and the icon
     slot is lifted above it with `order: -1`, so the tab announces its label
     before its badge while painting glyph-over-caption (the glyph is
     `aria-hidden` and contributes no reading order). `icon` is **required** on
     every `Tabs.Item`, so all tabs render the same fixed structure with a
     non-empty glyph span — there is no icon-absent branch in JSX or in CSS.
   - **Badge** — a small filled **red** capsule pinned to the icon's top-right
     corner (the `.lq-tabs-icon + .lq-tabs-badge` rule), persisting
     regardless of selection and theme. It carries the badge value as
     visible text for `number`/`string` badges, and its value is also folded
     into the tab's accessible name (see Accessibility) so it is never a
     colour-only red dot (ADR-0019).

**Children role: `items`.** Tabs are supplied as `Tabs.Item` children, never as
a data array (mirrors SegmentedControl, charter §8); any non-`.Item` child is a
dev-mode `console.error` and is filtered. The consumer-supplied `value` on every
item is the **stable identity** (audit §16.6) used to derive the `tabId` /
`panelId` element ids and to resolve the selection, so reordering the children
keeps selection on the same tab. The bar also stamps `data-count` (the live tab
count) so the selection chip's per-cell width resolves in CSS with no px
re-encoded in JS — the SegmentedControl precedent.

Storybook page (`Controls/Tabs`) — locked **StorySections** drawn from
`STORY_SECTION_VOCAB`, each rendered light + dark:

| StorySection      | Owner axis | Shows                                                             |
|-------------------|------------|------------------------------------------------------------------|
| Styles            | Variants   | **Basic tabs** (Home / Search / Profile, no badges) and **With badges** (Inbox `8` / Sent / Alerts `!`), the two structural sections from the demo, verbatim; plus **Navigation bar** (React-only) — an all-`href` bar rendering a `<nav>` of real anchors, `aria-current` on the selected link, no panel. |
| States            | States     | **rest** and **disabled** (the demo's States section) side by side; plus a per-item disabled tab (React-only — SwiftUI has no per-tab disable). |
| Layout            | Variants   | **contentPlacement** — the same bar with its panel above (`top`, default) and below (`bottom`) it. React-only axis; no demo-app counterpart. |
| Tint palette      | Tint palette | the selected chip/label accent across the `LiquidColor` tints (default blue). |
| Controlled        | States | a live, controlled tab bar — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed value. |

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Linked member contracts are derived from the actual exported callables, including overloads and native ref types.

## Variants

The only structural axis the reference exercises is **badge / no-badge**, which
is per-item data (`item.badge`), not a component-level `variant` prop. Tabs
therefore has **no `variant` prop**; its axes are the orthogonal `tint`
(recolours the selected chip/label accent; default blue) and the per-item
`badge`. `orientation` defaults to `"horizontal"` (the only form in the demo;
`"vertical"` is deferred — Out of scope).

**`contentPlacement`** (`"top" | "bottom"`, default `"top"`) is a layout axis,
not a visual variant: it chooses which side of the bar the active panel is
rendered on. `"top"` is the reference iOS arrangement (content above a bottom
tab bar) and is the only form the demo shows; `"bottom"` is the React-only
web/macOS arrangement (bar leads, panel below). Both emit the same DOM
structure, only in the other order, with the root stamping
`data-content-placement`. Nothing about the bar, the chip, the glass materials,
or the ARIA wiring changes with the axis.

**Navigation mode** (React-only structural arm, 2026-08-21). `Tabs.Item` is a
discriminated union on `href` (the Link precedent, api-conventions §"Polymorphic
components"): without `href` the item is the classic tab (button + panel);
with `href` the item is a real link and the whole bar becomes a **navigation
bar** — a `<nav aria-label>` landmark of plain `<a href>` cells, the selected
one marked `aria-current="page"`. No `tablist`/`tab`/`tabpanel` roles, no
panel (the destination page IS the content), and the links sit in the natural
tab order (APG *navigation*, not APG Tabs). The mode is derived from the
items: every item carrying `href` ⇒ navigation; none ⇒ tabs; a **mixed** list
is a dev-mode `console.error` and the minority arm (versus the first item's
mode) is dropped — first-wins, the collection philosophy. Item identity in
navigation mode is `value ?? href`. Visual identity is unchanged: the same
glass bar, the same gliding chip, the same cell anatomy (`icon` stays
required on both arms). The root stamps `data-mode="navigation"`, and the bar
stamps `data-has-selection` whenever an item is selected — with no selection
(the consumer's route matches no item) the chip hides instead of parking.

The shared `material` and `perf` props are **not** exposed on `TabsProps` (a
control fixes its own materials, ADR-0016/0023): `material` is set internally to
`"regular"` on the floating bar and `"clear"` on the selection chip.

### SwiftUI → React prop map

Canonical React name assumed **`Tabs`** (pending Q1); SwiftUI source is
`TabView` + `.tabItem` + `.badge`.

| SwiftUI `TabView` | React `<Tabs>` | Notes |
|-------------------|----------------|-------|
| `TabView { … }` | `<Tabs>…</Tabs>` | Container. Compound children model mirroring `SegmentedControl` (Q2, amended 2026-08-02); there is no `items` data-array prop. |
| `TabView(selection: $sel)` | `value?: string` (controlled) + `onChange(next: string)` | Not shown in the demo; the React convention adds the controlled triad (ADR-0015). `Binding` splits into `value` + `onChange`. Controlled iff `value !== undefined` (audit §8). |
| (implicit first-tab default) | `defaultValue?: string` (default the first `Tabs.Item`'s `value`) | Uncontrolled seed; mirrors SegmentedControl exactly. |
| `.tabItem { Label(title, systemImage: icon) }` applied to a content view | `<Tabs.Item value label icon badge? disabled?>{panel}</Tabs.Item>` — `TabsItemProps = { value: string; label: ReactNode; icon: ReactNode; badge?: number \| string; disabled?: boolean; children?: ReactNode }` | `title` → `label` (routed through `Text`); `systemImage:` → `icon` (stacked above the label), **required** — the reference `Label` always carries a `systemImage:`, and a caption-only bar is a SegmentedControl, not a tab bar; the tab's associated view → the `.Item`'s **`children`**, mirroring `.tabItem` modifying its content view. `value` is the stable identity. |
| (no SwiftUI counterpart — web navigation) | `Tabs.Item` `href?: string` (the navigation-arm discriminant) + optional `value` identity override (defaults to `href`) | React-only. An `href` item renders `<a href>` in a `<nav>` landmark; its `children` are excluded (no panel). SEO-crawlable, native middle-click/⌘-click/copy-link. See Variants "Navigation mode" and Interaction. |
| `.badge(8)` (Int) / `.badge("!")` (String) | `Tabs.Item` `badge?: number \| string` | A single `number \| string` union mirrors SwiftUI's `.badge` `Int`/`String` overload (Q3). Renders a red badge; the value is announced (Accessibility). |
| `.tint(_:)` (not shown) | `tint?: LiquidColor` (from `TintableControlProps`, ADR-0024) | Selected chip/label accent; default `accent` (system blue). The reference confirms the selected tint is **always** system accent regardless of the content colour behind. |
| `.disabled(true)` | `disabled?: boolean` (whole control) + `Tabs.Item` `disabled` (per tab) | Whole-control: `data-disabled` + `aria-disabled` + `pointer-events: none` + removed from tab order. Per-item skips that tab in pointer + keyboard nav. |
| (implicit — the iOS bar is always bottom-anchored) | `contentPlacement?: "top" \| "bottom"` (default `"top"`) | React-only layout axis with no SwiftUI initialiser: SwiftUI positions the `TabView` bar per platform (bottom on iOS, top on macOS/tvOS) with no consumer knob, so the web analogue exposes the choice explicitly. `"top"` = content above a bottom bar (the reference); `"bottom"` = bar above the content. Reorders the two regions in the DOM; stamps `data-content-placement` on the root. |
| `.tabViewStyle(.page)` (TabDemo) | — | Out of scope v1; bottom bar only. |
| `.tabViewStyle(.sidebarAdaptable)` + `TabSection` (TabDemo) | — | Out of scope v1; horizontal bar only. |
| `Tab(role: .search)` (TabDemo) | — | Out of scope v1; see Out of scope. |
| `.frame` / `.clipShape` (demo host card) | n/a (component-owned geometry) | The 320pt/18pt card is the **demo host** wrapping the TabView, **not** part of the bar; the bar is the floating capsule inside. |

### Controlled-triad split (ADR-0015 / ADR-0017)

- `value?: string` — controlled selected-tab key; presence (`value !== undefined`)
  switches to controlled mode (audit §8).
- `defaultValue?: string` — uncontrolled initial selection; `@defaultValue`
  = the first `Tabs.Item`'s `value`.
- `onChange?: (value: string) => void` — fires on tab activation with the newly
  selected item's `value`. A same-value select emits nothing (`Object.is`-equal
  request dropped). Wired via `useControllableState`, mirroring Picker
  (`packages/@liquidify/react/src/components/picker/picker.tsx`).
- **Navigation mode narrows the triad:** selection is route-derived, so
  `defaultValue` is invalid (dev-mode `console.error`, ignored — an unmatched
  route selects nothing, never the first link) and the consumer drives `value`
  with the current route. `onChange` is the SPA interception hook: when wired
  (or the selection is controlled), a plain left-click is `preventDefault()`ed
  and `onChange(value ?? href)` fires so the consumer's router owns the
  transition; without it the anchor navigates natively (MPA-friendly).
  `contentPlacement` is likewise invalid in navigation mode (no panel exists):
  dev-mode `console.error`, ignored.

## States

The state machine applies to the whole control; per-tab `selected` and
per-item `disabled` are additional per-tab states.

| State | Behaviour |
|-------|-----------|
| `idle` | Bar at rest; the selection chip sits behind the selected tab; unselected tabs in `--lq-color-label`. `data-state="idle"`. |
| `selected` | (per tab) The tab carries `aria-selected="true"`; icon + label in `--lq-color-accent` (or `tint`); the chip is positioned behind it; its panel is mounted. Exactly one tab is `selected`. |
| `dragging` | The selection chip is mid-glide between the previous and the newly-activated tab (`--lq-lens-progress` > 0). `data-state="dragging"`. |
| `focused` | `:focus-visible` ring on the focused tab; visible only on keyboard. |
| `badged` | (per tab) `item.badge != null`: a red badge renders top-right of the icon; independent of `selected`; persists across selection and theme. |
| `disabled` | (whole control) `data-disabled`; `aria-disabled="true"`; bar + tabs dimmed; `pointer-events: none`; removed from tab order. Suppresses all activation. |
| `item-disabled` | (per tab) `Tabs.Item` `disabled`: the tab is greyed, `aria-disabled`, and skipped by pointer + keyboard navigation. |

Full transition matrix:

| From → To | Trigger |
|-----------|---------|
| `idle → dragging` | Pointer tap / `Enter` / `Space` / arrow-key activation on a non-selected, enabled tab starts the chip glide |
| `dragging → idle` | Chip glide completes (`release()` from the lens); the new tab is `selected`, its panel mounts, the old panel unmounts |
| `idle(tab A selected) → idle(tab B selected)` | Net effect of an activation once the glide settles — selection moves A→B, `onChange(B.value)` fires (uncontrolled) or is requested (controlled) |
| `idle → focused` | `Tab` brings keyboard focus into the tablist (onto the selected tab) |
| `focused → idle` | `Tab` moves focus out of the tablist (into the tabpanel, then out) |
| `focused(tab A) → focused(tab B)` | `ArrowLeft`/`ArrowRight`/`Home`/`End` move the roving focus; with automatic activation, selection follows (see Interaction) |
| `any → disabled` | `disabled` prop becomes `true` — if a tab was focused, the root blurs it |
| `disabled → idle` | `disabled` prop becomes `false` |
| `idle → item-disabled` | `Tabs.Item` `disabled` is `true` (per-item attribute, not a runtime transition); an activation targeting a disabled tab is a no-op |
| `idle → badged` | `item.badge` is non-null (per-item attribute); the badge renders/updates its value |

Reduced motion: under `prefers-reduced-motion: reduce` the chip **cuts** to the
new tab instead of gliding (engine idle mode); badges and colour are unaffected.

## Sizes

**Not sizable.** `TabsProps extends TintableControlProps<HTMLDivElement>`
(ADR-0023) — **no public `size` prop and no `TabsSize` type**; geometry is
fixed. The iOS-26 tab bar is fixed-height system chrome, and TabBarDemo /
`VariantGrid.swift` exercise no size sweep, so adding a `size` axis with no
authentic reference would be inference-only. On coarse pointers each tab's hit
target clamps up to `--lq-hit-target-touch` (44pt) via
`(pointer: coarse) and (hover: none)`, so a dense bar never falls below the
touch floor. The `<HTMLDivElement>` type argument (charter §4) narrows the
forwarded `ref` to the concrete wrapper root.

## Interaction

- **Controlled triad (ADR-0015):** value-bearing string triad — `value?: string`
  (controlled selection), `defaultValue?: string` (uncontrolled seed, default
  the first `Tabs.Item`'s `value`), `onChange(next: string)`. Passing `value`
  (`value !== undefined`) switches to controlled; otherwise `defaultValue ??`
  the first item's `value` seeds internal state. `onChange` always fires the newly selected item's
  `value` string. Same string-value triad as Picker/Segmented (not Toggle's
  boolean triad). Owned by `useControllableState`; a same-value select emits
  nothing; switching controlled↔uncontrolled after mount is unsupported and
  dev-warns.
- **Collection identity & fallback:**
  - `value` is the stable, consumer-supplied item identity (audit §16.6); the
    rendered selection resolves by `value`, so reordering the `Tabs.Item`
    children keeps the selection on the same tab. `value` also seeds the `tabId`/`panelId` element
    ids.
  - **Duplicate `value`s are a dev-time error** (`console.error` in dev; first
    match wins in production). Duplicate labels are permitted.
  - **Missing-selection fallback** (a controlled `value` matching no `.Item`):
    a single defined behaviour — no tab is `aria-selected`, the chip is hidden,
    and no panel mounts (never echo the raw key).
- **Pointer:** pressing an enabled tab blooms the chip (`grab()` on
  `pointerdown`); the click then activates it and the chip glides to the tab's
  **DOM-measured** offset (`moveTo(chipOffset(index))`), deflating a beat after
  the last activation (a debounced `release()`, `GLIDE_DEFLATE_MS`) so a burst
  of taps stays one continuous magnifier — the SegmentedControl indicator's
  gesture model verbatim. The old panel unmounts, the new panel mounts. Tapping the already-selected tab is a no-op. Disabled tabs
  (whole-control or per-item) ignore the tap.
- **Keyboard (APG Tabs, horizontal — automatic activation):**
  - `Tab` moves focus into the tablist (onto the selected tab), then out to the
    tabpanel; the tablist is a single tab stop (roving `tabindex`).
  - `ArrowLeft` / `ArrowRight` move the roving focus between tabs; with
    **automatic activation** (recommended, matching the iOS tap-to-switch feel)
    selection follows focus and `onChange` fires. Disabled tabs are skipped; no
    wrap (clamp at ends).
  - `Home` / `End` move to the first / last enabled tab.
  - `Enter` / `Space` activate the focused tab (redundant under automatic
    activation, but supported so the contract holds if manual activation is
    later chosen).
- **Navigation mode:** the bar's drag handlers are **not attached** (dragging
  would fight native link gestures) — a press on a cell still blooms the chip
  for press feel, and the chip glides via the selection effect whenever the
  controlled `value` (the route) changes. The per-anchor click contract:
  disabled (whole or per-item) → `preventDefault()`, suppressed; a modified
  click (`metaKey`/`ctrlKey`/`shiftKey`/`altKey`/non-primary button) → fully
  native (new tab/window, download); `onChange` wired or selection controlled →
  `preventDefault()` + activation (the consumer routes); otherwise → native
  navigation. Keyboard is the browser's own link model — `Tab` between links,
  `Enter` follows — with no arrow-key roving (APG navigation, not APG Tabs).
- **Disabled:** whole-control — not focusable (`tabIndex={-1}` on all tabs),
  `pointer-events: none`, dimmed; every pointer/key handler hard-returns when
  `disabled` (charter §3 every-handler suppression), and disabling a focused
  Tabs **blurs** the focused tab so focus leaves the control alongside its
  removal from the tab order. Per-item `disabled` — that tab is skipped by
  pointer and keyboard nav and carries `aria-disabled`.
- **Touch:** 44pt minimum hit target per tab.
- **Motion:** the selection chip reuses `useLiquidLens` (shape `"pill"`) on the
  tablist — the same magnification family as Toggle/Slider/Segmented/Picker: the
  chip glides (spring `translateX`) between tabs on activation, with the
  Segmented spring glide as the reuse candidate. **Easing/duration are not
  captured mid-transition and are NOT invented here** — they are verified at
  `/check-component` against the authentic sim render + HIG (Q4). No JS layout
  animation — geometry is pure CSS off `--lq-lens-progress` / `--lq-lens-x`.
  `prefers-reduced-motion: reduce` is honoured by the engine idle mode (chip
  cuts, no glide); no component work. The content swap is an instant/native swap
  (no crossfade), matching the rest-state stills.

## Accessibility


### Consumer-owned text contract
Tablist mode requires aria-label or aria-labelledby. Naming is checked after resolving the consumer children; navigation-mode landmarks preserve optional consumer names.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **WAI-ARIA APG Tabs pattern:** the bar is `role="tablist"` with an
  `aria-label` (e.g. `"Main"`, required — the tablist renders no group text of
  its own). Each tab is a `<button role="tab" type="button">` with
  `aria-selected` (`true` on the active tab, `false` otherwise),
  `aria-controls` pointing at its panel, and `id` referenced by the panel's
  `aria-labelledby`. Each associated panel is `role="tabpanel"` with
  `aria-labelledby` → its tab and `tabIndex={0}`. Every tab is individually
  labelled regardless of the native sim tree (which exposed only the selected
  tab) — a fidelity improvement mandated by ADR-0017, not a mirror of the opaque
  native tree.
- **Navigation mode (APG navigation, NOT APG Tabs):** the bar is a
  `<nav aria-label>` landmark containing plain `<a href>` links — explicitly
  **no** `tablist`, `tab`, or `tabpanel` roles, no `aria-selected`, no
  `aria-controls`. The selected link carries `aria-current="page"`. Links sit
  in the **natural tab order** (every link a tab stop, no roving tabindex, no
  arrow-key handling) — the pattern screen-reader users expect from site
  navigation, and link-list navigation depends on it. Per-item disabled
  anchors use `aria-disabled="true"` + a prevented click (anchors have no
  native `disabled`); whole-control disabled additionally stamps
  `tabIndex={-1}` on every anchor.
- **Roving tabindex:** the tablist is one `Tab` stop — `tabIndex={0}` on the
  selected tab, `tabIndex={-1}` on the rest; arrows move the roving focus among
  tabs, then `Tab` proceeds to the tabpanel.
- **Keyboard map** (see Interaction): `ArrowLeft`/`ArrowRight` move + (automatic
  activation) select; `Home`/`End` first/last; `Enter`/`Space` activate;
  disabled tabs skipped; no wrap.
- **Badge announcement (ADR-0019):** a badge's value carries meaning, so it must
  be announced with its tab — the badge value is folded into the tab's
  accessible name via visually-hidden text (e.g. the tab "Inbox" with
  `.badge(8)` announces as "Inbox, 8 items"; a string badge `"!"` announces an
  appropriate description). A bare red dot alone would be colour-only and fail
  ADR-0019.
- **Accessible name:** each tab's name is its text `label` (plus any badge
  description); the tablist needs an `aria-label`/`aria-labelledby`.
- **`aria-disabled`:** whole-control and per-tab disabled both use
  `aria-disabled` with a `data-disabled` CSS hook (the tabs are `<button>`, so
  the native `disabled` attribute is also set on per-item disabled tabs to keep
  them out of the focus order while remaining discoverable).
- **Color-only (ADR-0019):** selection is conveyed by the glass chip **position**
  (plus optional label-weight) in addition to the accent tint, so it survives
  forced-colors / colour-blind viewing — never blue alone. The `-ic`
  increased-contrast palette is automatic via the token cascade
  (`data-glass-contrast`); the component references only base tokens (no
  hand-named `-ic` colour, ADR-0024).
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow` on `:focus-visible`:
  a 2px halo of `--lq-color-bg-primary` immediately around the tab, then a 2px
  ring of `--lq-color-accent` (following the `tint` axis) outside it.
- **Contrast:** the always-accent selected label follows Apple HIG system-colour
  pairings; the e2e axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast`
  to a warning per ADR-0005.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, and no absolute unit (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`)
anywhere in component source (ADR-0003 / ADR-0025). Resolution is via `data-*`
attribute selectors in the shared component CSS, not inline `style` (only the
engine's lens custom-prop carve-out via `GlassPrimitive` is allowed inline).

- **`--lq-tabs-pad`** — the single component padding token feeding **both** axes
  of the bar's internal inset and each tab's padding (ADR-0026,
  `padding_symmetry`-ready), composed from `--lq-space-*`.
- **Floating bar (`regular` glass):** `GlassPrimitive material="regular"` — the
  frosted chrome pill that adapts to the background (near-white translucent in
  light, near-black translucent in dark). The engine owns its `--lq-glass-*`;
  the bar carries an ambient elevation shadow (`--lq-shadow-ambient-*`) and
  `--lq-radius-pill`.
- **Selection chip (`clear` glass):** `GlassPrimitive material="clear"` — the
  lighter coat-over-glass indicator; its rest coat resolves from
  `--lq-color-bg-primary` fading to clear glass as the lens grows, and its
  `transform: translateX(var(--lq-lens-x))` is engine-driven. `--lq-radius-pill`.
- **Selected tint — default system blue:** `--lq-color-accent` (the selected
  icon + label). The `tint` prop overrides the accent (and focus ring) across
  the `LiquidColor` system colours via the shared `data-tint` CSS reused from
  Toggle (named tints → `system-<tint>-default-{light,dark}`; `gray` →
  `--lq-color-accent` fallback).
- **Unselected foreground:** `--lq-color-label` (black in light, white in dark).
- **Badge (system red):** `light-dark(var(--lq-color-system-red-default-light),
  var(--lq-color-system-red-default-dark))` — the filled red notification
  capsule; **not** the component `tint`. Its text uses `--lq-color-on-accent`
  (white-on-red) at `--lq-font-caption-*`.
- **Geometry:** component-local custom props — `--lq-tabs-gap` (inter-tab gap),
  `--lq-tabs-cell-gap` (glyph→caption gap in the tab column),
  `--lq-tabs-icon-size` (glyph box), `--lq-tabs-badge-size` (badge
  diameter/min-width), `--lq-tabs-badge-offset` (top-right inset) — all composed
  from `--lq-space-*`; `--lq-hit-target-touch` (44pt clamp). The bar and chip
  heights are **derived**, not fixed: the bar grows to its tab column and the
  chip fills the track (`height: 100%`), its width one cell's share via the
  bar's `data-count`.
- **Motion:** the lens custom props (`--lq-lens-progress`, `--lq-lens-x`,
  `--lq-lens-stretch`) are owned/written by the glass engine (`useLiquidLens`);
  CSS only consumes them. The chip's magnifier reads them exactly as the
  SegmentedControl indicator does: `--lq-tabs-chip-lens-delta` is the uniform
  px both axes add at full bloom (re-centred by half that delta on both
  translate axes), `--lq-tabs-chip-contract` scales the velocity signal into a
  both-axis contraction mid-glide, and `--lq-tabs-coat-idle-opacity` is the
  resting coat alpha that clears as the lens floods.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and handled
  by the token cascade — every colour token has an `-ic` sibling; the component
  never hand-names one.

The only glass in the component is the bar's and the chip's `GlassPrimitive`
surfaces, which own `--lq-glass-*` through the engine — Tabs never references
glass surface tokens directly. Any token gap is closed by adding a semantic
token to `@liquidify/tokens` and amending this section, never by inlining a raw
value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override. The iOS-26
**floating** bottom bar (inset capsule, ambient elevation, 44pt touch clamp) is
the iOS/iPadOS override; both light and dark schemes are required. macOS renders
the same tablist semantics; the floating-capsule chrome and the bottom placement
are the iOS/iPadOS reference (HIG "Tab bars"). The demo-app frames the bar at
the bottom of a card — the component itself does not force a viewport-bottom
position; placement is the consumer's layout responsibility.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `size` prop (Tabs has none). The component
renders at its single fixed geometry inside each viewport; the matrix asserts
every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures a three-tab bar (first tab selected, basic
+ badged sections, light + dark) across the five viewports on Chromium per
scheme; device-emulated `ios`/`ipados` projects and tint×badge parametrisation
are a v0.1 follow-up (LQ-tbd), consistent with Slider/Picker.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch;
   `spec_validate` is green (exactly the 11 H2 sections in order, with the
   SwiftUI→React map under Variants).
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor). Tests assert: controlled mode is entered iff
   `value !== undefined`; `defaultValue ?? the first item's value` seeds the uncontrolled
   selection; `onChange` fires the newly-selected `value` and a same-value tap is
   dropped; each tab is `role="tab"` with `aria-selected` + `aria-controls`; the
   active panel is `role="tabpanel"` + `aria-labelledby`; roving tabindex is one
   `Tab` stop; `ArrowLeft/Right`/`Home`/`End` move focus and (automatic
   activation) selection, skipping disabled tabs with no wrap; a badge value is
   announced with its tab; duplicate `value`s dev-error; a missing controlled
   `value` selects nothing; `contentPlacement` defaults to `"top"` (panel before
   bar in the DOM), `"bottom"` emits the bar first, and both stamp
   `data-content-placement` while keeping the tab↔panel wiring and axe clean.
   Navigation mode: an all-`href` bar renders a `<nav>` of anchors with correct
   `href`s and NO `tablist`/`tab`/`tabpanel` roles; `aria-current="page"` only
   on the matching value; a plain click is prevented and fires
   `onChange(value ?? href)`; a modified (meta/ctrl/shift/alt/non-primary)
   click is not prevented and fires nothing; a plain click with no `onChange`
   and no controlled `value` is not prevented; mixed `href`/non-`href` children
   dev-error and the minority arm is dropped; nav-item `children` dev-error and
   never render; `defaultValue` in navigation mode dev-errors and an unmatched
   `value` selects nothing (no `aria-current`, bar lacks `data-has-selection`);
   per-item disabled anchors are `aria-disabled` with a prevented click; every
   anchor is a natural tab stop.
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: a three-tab
   bar (first selected, basic + badged, light + dark) captured on Chromium
   across the 5 viewport widths, `maxDiffPixelRatio` ≤ 0.005. Full
   (platform × tint × badge) matrix is the v0.1 follow-up.
4. Chip glide easing/duration are graded at `/check-component` against the
   authentic sim render (not fabricated in this spec); `prefers-reduced-motion`
   cuts the chip.
5. The mutation probe inserted in the test step was confirmed red before removal;
   `Mutation-Probe:` trailer present on the test commit.
6. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
7. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `padding_symmetry.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green (Tabs extends `TintableControlProps<HTMLDivElement>`,
   declares no `material`/`perf`/`size`, types `tint` as `LiquidTintValue`, and
   forwards `ref` as `Ref<HTMLDivElement>` to the wrapper root).


### Audit regression contracts

- Active panel identity is the selected item's stable `value`: switching values
  unmounts the old panel, while an ordinary rerender or item reorder preserving
  that value preserves its local state. No keep-alive API is provided.
- Controlled drag requests never commit an indicator destination independently
  of `value`. Release, cancellation and disabled interruption settle against the
  latest accepted selection, including delayed parent acceptance.
- The indicator uses measured physical coordinates in both LTR and RTL, and
  follows container, label-layout and inherited direction changes without
  requesting a new value. Layout observers and pending settling work clean up.
- Forced colors retain a persistent selected-tab/current-page border after
  focus leaves; this state cue is independent of the focus outline and glass.
- `labelProps?: LabelProps` applies uniformly to string/number item labels in
  both tab and navigation modes, spread after default caption/`color="inherit"`
  typography. ReactNode element labels remain caller-owned. For example,
  `<Tabs aria-label="Library" labelProps={{ weight: "bold", variant: "footnote" }}>`
  customizes every primitive item label without changing icons or badges.


## Out of scope

- **`size` axis** — Tabs extends `TintableControlProps`, not
  `SizedControlProps` (ADR-0023); the bar is fixed system chrome with no
  reference size sweep.
- **`.tabViewStyle(.page)` / paged style** — the swipeable page-dots style
  (`TabDemo.swift`'s "Page style" section) is a different control surface
  entirely — a pager, not a tab bar; bottom bar only for v1. PageControl already
  owns the dots.
- **Vertical / sidebar orientation** — `orientation="vertical"` is deferred;
  horizontal bottom bar only for v1 (the root still emits
  `data-orientation="horizontal"`). This also covers `TabDemo.swift`'s "Sidebar
  adaptable + TabSection" section: `.tabViewStyle(.sidebarAdaptable)` is the
  width-adaptive sidebar form, and `TabSection` only has meaning inside it.
- **`Tab(role: .search)` / the search tab** — `TabDemo.swift`'s "Search role"
  section pins a trailing-edge tab that adopts the system search treatment and
  hosts a `.searchable` scope. Deferred: the role is a *container* concern (it
  changes the bar's layout contract and owns a search field), and the search
  surface already landed on TextField (`type="search"`, leading icon, in-field
  clear) rather than as a Tabs affordance. A `Tabs.Item role="search"` opt-in
  can be reconsidered once a bar-only chrome mode exists (below).
- **Per-tab `.tint` overrides** — a single control-level `tint` (default accent)
  only; per-item accent overrides are deferred (the reference shows a uniform
  system-accent selection).
- **Manual activation mode** — v1 ships automatic activation (selection follows
  focus) to match the iOS feel; a `activationMode="manual"` opt-in is deferred
  (Q accessibility choice).
- **Lazy / keep-alive panels** — v1 unmounts inactive panels; a keep-mounted /
  lazy-mount option (preserving panel state across switches) is deferred.
- **Bar-only chrome mode** — v1 owns the tabpanel region (renders each
  `Tabs.Item`'s children as its panel, Q7). **Partially superseded
  (2026-08-21):** navigation mode ships the bar-only form for real links —
  `href` items render a panel-less `<nav>` bar and the consumer's router owns
  the content. What stays deferred is a bar-only **tab** variant (no `href`s)
  where the consumer supplies their own `tabpanel`s and wires `aria-controls`.
- **`items` data-array API** — superseded (Q2 amended 2026-08-02): tabs are
  `Tabs.Item` children, mirroring SegmentedControl. A data-array prop is not
  offered alongside the compound API.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the chip glide is the
  engine's custom-property motion, no shader.

---

**Spec status:** LOCKED. Q1 (name), Q2 (API shape), and Q7 (content ownership)
resolved by orchestrator decision (see header note); `spec.lock` written.
LQ-719.

### Orientation contract correction (P2 O-10)

`orientation` accepts only `"horizontal"`. The previously accepted `"vertical"`
value did not implement vertical layout, gestures, or keyboard navigation and
has been removed from the compiler contract. Remove that value when migrating;
vertical tabs require a separate future design. Untyped unsupported values use
the existing horizontal rendering/interaction and report a development error.
Existing horizontal tab and native navigation modes are unchanged.
