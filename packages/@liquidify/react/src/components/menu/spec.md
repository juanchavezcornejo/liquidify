# Menu

A click-opened command menu rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Menu` (default `.menuStyle(.automatic)`
and `.menuStyle(.button)`).

## Purpose

A **visible, sizable trigger** that, on a plain click/tap, presents a Liquid
Glass popover of command rows — with labelled and unlabeled **sections**,
leading icons, a **destructive** role, and **drill-in submenus**. It is the
web analogue of SwiftUI `Menu(_:content:)` / `Menu(content:label:)`: an
always-visible control (unlike `.contextMenu`, which is an invisible wrapper
opened by a hold) whose accent-text or button-shaped trigger toggles a
short list of commands.

Menu is the **sectioned, nestable** member of the Popup-composing menu family.
Its siblings — `ContextMenu` (hold/right-click opened, not sizable, flat) and
`ActionSheet` (click-opened, anchored, not sizable) — compose the same
`src/shared/popup.tsx` primitive and render their rows through the same
`src/shared/menu-row.tsx` (`MenuRow`). Menu adds exactly what they lack, all
confirmed by the simulator reference (`refs/sim/menu/{light,dark}/…`): a
**size** axis, **sections** (labelled group header + unlabeled divider-only
group), and **nested submenus** (drill-in). ContextMenu's own spec explicitly
defers "Nested submenus … a future Menu" — **that future Menu is this
component**, and the section + submenu structure lands here on the shared
Popup/MenuRow spine, never a bespoke portal (§16 — overlay components compose
the shared primitives).

Menu is an **interactive, sizable control** (`MenuProps extends
SizedControlProps<HTMLButtonElement>`, ADR-0023): the consumer chooses the
trigger `size` and `style`, while the popover's `frosted` glass `material` is a
fixed engine detail the component owns (a control never exposes `material` —
that lives on `PresentationalProps` surfaces only). The trigger draws the
system accent; it is **not** tinted from the `LiquidColor` palette (no
`tint` axis — see Out of scope / Variants), mirroring the sim and ContextMenu.

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726) — no scrim,
no separate portal of its own; Popup owns the portal, anchoring, the
open-state triad, outside-click + `Escape` dismissal, focus restore, and the
`aria-haspopup` / `aria-expanded` / `aria-controls` linkage.

DOM shape:

- The **trigger** — a native `<button class="lq-menu-trigger">`, wrapped by
  `<Popup.Trigger asChild>` with Popup's default **click** toggle (not
  ContextMenu's long-press). It is the component's forwarded-`ref` target
  (the documented semantic root — §16.4). It carries `aria-haspopup="menu"`,
  `aria-expanded`, and (when open) `aria-controls`. Two shapes, per `style`:
  - `style="menu"` (default) — plain accent-text trigger, no chrome of its
    own at rest (`refs/sim/menu/{light,dark}/overview.png`). An optional
    leading `icon` sits in a reserved gutter (`ellipsis.circle` in the ref).
  - `style="button"` — a button-shaped, `size`-scaled glass-capsule anchor
    that reuses Button's `glass` styling contract (`.lq-button` plus
    `data-variant="glass"`; `…/sizes-regular--open.png`,
    `…/sizes-small--open.png`).
- The **panel** — `<Popup.Content role="menu">`, the portalled glass box
  (`.lq-menu-panel`), anchored below the trigger. Popup owns this surface via
  `GlassPrimitive`, `frosted` material, `--lq-radius-14`, `overflow: hidden`
  so rows sit flush — matching Picker's listbox and ContextMenu's panel so
  every menu in the library reads as one surface (`…/basic--open.png`). Inside:
  - **Rows** — the vertical list of `MenuRow` items
    (`.lq-menu-items`), the shared `src/shared/menu-row.tsx` primitive: a
    `<div>` (not a `<button>` — a native button's UA chrome reads as a raised
    pill) with `ariaRole="menuitem"`, a reserved `leading` icon slot, a
    `TextLabel` (`variant="body"`, `color="inherit"`, ADR-0028), `data-role`
    for the destructive colour, disabled handling, and the roving-focus attrs
    the component drives.
  - **Section header** — a labelled `MenuSection`'s caption row
    (`.lq-menu-section-label`): a `--lq-color-label-secondary` gray heading
    above its items (`…/icons-sections-roles--open.png`).
  - **Separator** — a hairline `role="separator"` (`.lq-menu-separator`)
    between groups (above the "Delete" group; above a submenu's children).
  - **Submenu parent row** — a `MenuRow` carrying a trailing
    `chevron.forward` (`›`, `aria-hidden`) and `aria-haspopup="menu"` +
    `aria-expanded` (`…/nested-submenu--open.png`).

Each collection item carries a **stable, consumer-supplied `id`** (§16.6); the
rows key on `id` (never on role+label), so duplicate labels are permitted, a
duplicate `id` is a dev-mode error (first occurrence wins), and the roving
cursor reconciles by `id` on removal / disable / reorder to a valid enabled
row.

Storybook page — the locked **StorySections** (titles from
`STORY_SECTION_VOCAB`), each rendered light + dark, no in-story provider
wrappers (dark is the Storybook global toggle, ADR-0020):

| StorySection      | Shows                                                                 |
|-------------------|-----------------------------------------------------------------------|
| Styles            | `style="menu"` (default accent-text) and `style="button"`.            |
| Roles             | a `role="destructive"` item (red label + icon).                        |
| Content           | leading icons, labelled + unlabeled sections, and a nested submenu.   |
| Sizes             | the `small` and `regular` button-menu triggers side by side.          |
| States & Content  | rest and **disabled** trigger.                                        |
| Controlled        | a live, controlled menu — `open` + `onOpenChange` round-trip through parent `useState`, caption mirrors the presentation state. |

## Variants

Two orthogonal axes drive Menu's shape: the `style` axis (the SwiftUI
`.menuStyle(_:)` family, mapped to one prop) resolved via a `data-style`
attribute selector, and **content** — the `items` tree, whose nodes are a
discriminated union of item / section / submenu.

`style?: "menu" | "button"`, default `"menu"`.

| Variant  | Trigger | Behaviour |
|----------|---------|-----------|
| `menu`   | default | Plain system-accent text trigger, no chrome at rest; optional leading `icon`. The analogue of `.menuStyle(.automatic)`. |
| `button` | `style="button"` | A `size`-scaled glass-capsule button trigger + a compact popover. The analogue of `.menuStyle(.button)`. |

`items?: MenuNode[]` is a declarative tree (the house convention — ContextMenu,
ActionSheet, and Picker all take the array form). `MenuNode` is a discriminated
union, each node carrying a required stable `id`:

- `MenuItem` — `{ id; label; icon?; role?: "default" | "destructive"; onClick?; disabled? }`.
  A command row; activation runs `onClick` then dismisses the menu.
- `MenuSection` — `{ id; label?; items: MenuNode[] }`. A labelled group
  (`role="group"` + caption header) when `label` is present; a divider-only
  group (a leading `role="separator"`) when omitted.
- `MenuSubmenu` — `{ id; label; icon?; items: MenuNode[] }`. A drill-in
  submenu; its parent row carries a trailing chevron, `aria-haspopup="menu"`,
  and `aria-expanded`.

The panel's glass `material` is fixed to `frosted` (engine-owned, not a
consumer prop — Menu extends `SizedControlProps`, ADR-0023). The trigger is
**not** tintable: it draws the system accent only, with no `tint` prop (mirrors
the sim's accent-only triggers and ContextMenu's tint-free base — see Out of
scope).

### SwiftUI → React prop map

`developer.apple.com/documentation/swiftui/menu` is a JS-rendered SPA that
returns no body to WebFetch; the SwiftUI signatures below are the canonical
forms verified against `MenuDemo.swift` usage and the locked
`context-menu` / `action-sheet` / `picker` specs. The presentation triad rides
on the shared `Popup` primitive (ADR-0015/0016).

| SwiftUI `Menu` / modifier | React `<Menu>` | Notes |
|---------------------------|----------------|-------|
| `Menu(_ title:, content:)` / `Menu(_ titleKey:, content:)` | `label: ReactNode` | Fixed trigger text (e.g. `"Actions"`); NOT a current-value display (contrast Picker). |
| `Menu(content:, label:)` | `label: ReactNode` + `icon?: ReactNode` | Custom trigger (e.g. `Label("Edit", systemImage:)`); leading icon slot (`…/overview.png`), `aria-hidden`. |
| `Button("Copy") { }` (item) | `MenuItem` = `{ id; label; onClick?; disabled?; icon?; role? }` | `id` required + stable (§16.6 — rows key on `id`; duplicate `id` is a dev-mode error; duplicate labels allowed). Action → `onClick`; activation dismisses. |
| `Label("Copy", systemImage:)` (item) | `MenuItem.icon?: ReactNode` | Leading SF Symbol → MenuRow `leading` slot. |
| `Button(role: .destructive) { }` | `MenuItem.role?: "destructive"` | MenuRow `destructive` → `data-role="destructive"`, `--lq-color-action-destructive`, scheme-stable. The label + position also carry the meaning (ADR-0019 — not colour-only). |
| `Section("Edit") { … }` | `MenuSection` = `{ id; label; items }` | Labelled group: `role="group"` + caption header. |
| unlabeled `Section { }` | `MenuSection` with `label` omitted | Divider-only group (leading `role="separator"`). |
| nested `Menu("Open Recent") { … }` | `MenuSubmenu` = `{ id; label; icon?; items }` | Submenu: trailing chevron, `aria-haspopup="menu"` + `aria-expanded` on the parent row, drill-in. |
| `.menuStyle(.automatic)` (default) | `style?: "menu"` (default) | Plain accent-text trigger, no chrome. |
| `.menuStyle(.button)` | `style?: "button"` | Button-shaped, `size`-scaled trigger + compact popover. |
| `.controlSize(.small / .regular)` | `size?: MenuSize` (extends `SizedControlProps`) | `MenuSize = Extract<Size, "small" \| "regular">`, default `regular` — the v1 subset with reference frames. |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: `aria-disabled` + `data-disabled` on the trigger, removed from tab order, no popover (`…/disabled--rest.png`). |
| `isPresented`-equivalent (implicit) | `open?` / `defaultOpen?` / `onOpenChange?` | Presentation triad (ADR-0015); controlled iff `open !== undefined`; `defaultOpen` default `false`; forwarded to `Popup`. |
| (menu anchor side) | `placement?: PopupPlacement` | Forwarded to `Popup`; default the sim's below-anchor placement. |
| (menu accessible name) | `aria-label?: string` | `role="menu"` accessible name; defaults to the trigger's accessible name, forwarded to `Popup.Content`. |
| (per-instance typography) | `labelProps?: LabelProps` | ADR-0028 seam — spread last into every row's `TextLabel` (as ContextMenu). |
| (no SwiftUI analogue) | `ref?` | Forwarded to the **trigger `<button>`** (the documented semantic root, §16.4), typed `Ref<HTMLButtonElement>`, always attached (open or closed). |
| `.tint(_:)` — **not exercised** | — (declined, no `tint` prop) | Accent-only, mirroring the sim + ContextMenu (P0.B6). See Out of scope. |
| `Menu(content:label:primaryAction:)` — **not exercised** | — (deferred) | Split-button form; `MenuDemo.swift` ships none. See Out of scope. |
| `.menuOrder` / `.menuActionDismissBehavior` / `.menuIndicator` / `.borderlessButton` | — (deferred) | Not exercised; out of scope v1. |

## States

Menu has **no value/selection triad** — it is a command surface, not a
value-bearing control (contrast Picker's `selection`). The single stateful
axis is **open / closed**, owned by `Popup`. Items fire fire-and-forget
`onClick` callbacks; selecting an item dismisses the menu.

| State | Behaviour |
|---|---|
| `closed` | Only the trigger is rendered; `Popup.Content` returns `null`. `aria-expanded="false"`. `data-state="closed"`. |
| `open` | The panel blooms below the trigger (Popup keyframes); the page stays visible (no scrim). `aria-expanded="true"`, `aria-controls` links the panel; focus moves to the first enabled item. `data-state="open"`. |
| `submenu-open` | A `MenuSubmenu` parent is activated → the panel drills into the submenu (iOS render: in-place, same glass surface — header + collapse chevron + divider + children; web a11y contract: a child `role="menu"`, per Platforms). The parent row is `aria-expanded="true"`. |
| `item-press` | A `MenuItem` is activated → its `onClick` runs, then the menu closes (`onOpenChange(false)`). |
| `item-disabled` | An item with `disabled: true` is `aria-disabled` + `data-disabled` — dimmed (`--lq-opacity-muted`), skipped by roving focus, click-guarded, but kept in the tree so a screen reader can discover it. |
| `disabled` | `disabled` on the whole Menu → the trigger desaturates to gray, is `aria-disabled` + `data-disabled`, removed from tab order (`tabIndex={-1}`), and cannot open (`…/disabled--rest.png` ≡ `…/disabled--tapped.png`). |
| `dismissed` | An outside pointer-down, `Escape`, `Tab`/`Shift+Tab`, or an item press closes (Popup's machinery), firing `onOpenChange(false)`; focus restores to the trigger. |

**Transition matrix** (state is derived from the resolved `open` value —
controlled iff `open !== undefined`, else the internal seed from `defaultOpen`
— forwarded to Popup as controlled):

| From | Event | To |
|---|---|---|
| `closed` | click / `Enter` / `Space` / `ArrowDown` on trigger (focus first item), `ArrowUp` (focus last) | `open` |
| `closed` | `open` prop set `true` programmatically | `open` |
| `closed` | trigger while `disabled` | `closed` (no-op) |
| `open` | activate a `MenuSubmenu` parent (`Enter`/`Space`/`ArrowRight`/click) | `submenu-open` |
| `open` | activate a `MenuItem` (`Enter`/`Space`/click) | `item-press` → `closed` |
| `open` | `Escape` / outside pointer-down / `Tab` / `Shift+Tab` / `open` prop `false` | `dismissed` → `closed` |
| `submenu-open` | collapse (`ArrowLeft` / activate the collapse header) | `open` |
| `submenu-open` | activate a child `MenuItem` | `item-press` → `closed` |
| `submenu-open` | `Escape` / outside pointer-down | `dismissed` → `closed` |
| `item-press` | `onClick` fired | `closed` (`onOpenChange(false)`) |
| any-open | `disabled` toggled `true` | `closed` (blurs, `onOpenChange(false)`) |

Every path to `closed` fires `onOpenChange(false)`; every path to `open` fires
`onOpenChange(true)`.

## Sizes

**Sizable.** `MenuProps extends SizedControlProps<HTMLButtonElement>`
(ADR-0023) — the trigger exposes a `size` axis (the sim's §4 `SizeSweep` is the
decisive signal, distinguishing Menu from its not-sizable Popup-composing
siblings). The `<HTMLButtonElement>` type argument (charter §4) narrows the
forwarded `ref` to the concrete trigger `<button>` rather than the widened
`Ref<HTMLElement>` default.

```
export type MenuSize = Extract<Size, "small" | "regular">   // default "regular"
```

Only `small` and `regular` have authentic reference frames
(`SizeSweep(only: ["Small","Regular"])`; demo `Small` → `small`, `Regular` →
`regular`). The v1 axis is deliberately narrowed to that subset;
`mini` / `large` / `xlarge` are deferred until a reference frame exists (Open
question — expose the full `SIZE_SCALE` or keep the subset). `size` scales the
`style="button"` trigger capsule (`…/sizes-regular--open.png` vs
`…/sizes-small--open.png`); it drives geometry via `data-size` attribute
selectors, feeding both axes from the single `--lq-menu-pad` token (ADR-0026).
The `style="menu"` accent-text trigger uses the same type scale but has no
capsule chrome. On coarse pointers each item's hit target and the trigger
clamp up to `--lq-hit-target-touch` (44pt).

## Interaction

- **Controlled: no** value axis — Menu is a command surface. It exposes the
  open-state **presentation triad** (ADR-0015): `open` (controlled iff
  `open !== undefined`), `defaultOpen` (uncontrolled seed, default `false`),
  `onOpenChange(next: boolean)`, forwarded to Popup as controlled.
  `onOpenChange` always fires with the next boolean.
- **Per-item action** is fire-and-forget: `MenuItem.onClick?: (event: React.MouseEvent<HTMLDivElement>) => void`
  (the web analogue of the SwiftUI `Button` action closure). Selecting an item
  dismisses the menu (→ `onOpenChange(false)`; SwiftUI default dismiss
  behaviour — `menuActionDismissBehavior` deferred).
- **Open** — a plain click/tap on the trigger toggles the panel (Popup's
  default), unlike ContextMenu's long-press. The panel blooms below the
  anchor (`…/overview.png` → `…/basic--open.png`); the trigger label sits
  behind it. Spring params mirror `Popup`'s present animation (stills only —
  no duration asserted from a still).
- **Submenu drill-in** — activating a `MenuSubmenu` parent swaps the panel to
  the submenu (header + collapse chevron + divider + children), staying in the
  same glass surface in the iOS render (`…/nested-submenu--open.png` →
  `…/nested-submenu--expanded.png`). The web a11y contract treats the submenu
  as a child `role="menu"` reached by `ArrowRight` and dismissed by
  `ArrowLeft` (a render↔platform divergence, see Platforms — not
  auto-resolved).
- **Dismiss** — Popup owns outside-click + `Escape` dismiss + focus restore
  (ADR-0016); Menu forwards, never re-implements. No scrim (mirror
  ContextMenu/ActionSheet — the page stays visible).
- **Keyboard** (APG Menu / menu-button, via Popup + the shared roving attrs):
  - On the trigger (closed): `Enter` / `Space` / `ArrowDown` open + focus the
    first enabled item; `ArrowUp` opens + focuses the last.
  - Once open: `Enter` / `Space` activate an item (`onClick` + dismiss) or
    open a submenu parent; `ArrowDown` / `ArrowUp` move to next / previous
    item; `Home` / `End` jump to first / last; `ArrowRight` on a submenu
    parent opens it + focuses its first item; `ArrowLeft` in a submenu closes
    it + returns focus to the parent; `Escape` closes the menu + restores
    focus to the trigger; `Tab` / `Shift+Tab` close the menu + move focus out.
  - Sections share their containing level's navigation order, including when
    they contain submenus or other sections. Submenus may nest recursively;
    collapse returns exactly one level and restores its parent row. Collection
    mutations reconcile every level by stable id, falling back to an enabled
    row or the nearest surviving ancestor when an open branch disappears.
    Empty or all-disabled levels keep the panel keyboard reachable.
  - Character typeahead is optional and deferred v1 (Out of scope).
- **Disabled** — the trigger is not focusable (`tabIndex={-1}`), cannot open,
  and toggling `disabled` `true` while focused **blurs** it so focus leaves the
  control alongside its removal from the tab order.
- **Motion** — reuse Popup's present/dismiss keyframes and the drill-in
  transition; `prefers-reduced-motion: reduce` collapses the bloom + drill-in
  to an instant show/hide (Popup's RM path — no component work, no token
  pixel claim).

## Accessibility


### Consumer-owned text contract
Submenu chevrons are decorative SVG graphics rather than text characters. All menu content and names remain consumer-owned.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

WAI-ARIA APG **Menu Button** + **Menu** patterns
(`w3.org/WAI/ARIA/apg/patterns/menu-button/` and `/menu/`):

- **Trigger** — native `<button>` with `aria-haspopup="menu"`, `aria-expanded`
  (`false` closed / `true` open), and `aria-controls` referencing the panel —
  all wired by `Popup.Trigger` (mirror ContextMenu). Accessible name = `label`
  (the leading `icon` is `aria-hidden`). Keyboard-openable
  (`Enter`/`Space`/`ArrowDown`/`ArrowUp`) so the interaction is never
  pointer-only.
- **Panel** — `role="menu"`, `aria-orientation="vertical"`, `aria-label` = the
  trigger's accessible name (overridable via the `aria-label` prop), forwarded
  to `Popup.Content`.
- **Items** — `role="menuitem"` (MenuRow `ariaRole="menuitem"`). The
  `destructive` role does **not** change the ARIA role — red is a redundant
  cue; the label ("Delete") + position carry the meaning (ADR-0019). Disabled
  items: `aria-disabled="true"` + `data-disabled`, kept in the tree
  (discoverable), skipped by roving focus, click-guarded.
- **Sections** — a labelled `MenuSection` → `role="group"` with `aria-label`
  (the header text); a group boundary / unlabeled section →
  `role="separator"` (`aria-orientation="horizontal"`).
- **Submenu parent** — `role="menuitem"` + `aria-haspopup="menu"` +
  `aria-expanded`; its child is a nested `role="menu"` (the web a11y contract,
  per Platforms — even where the iOS visual drills in place).
- **Focus management** — roving `tabindex` via the shared MenuRow roving attrs
  (mirror ContextMenu/Picker). On open, focus moves to the first enabled item
  — via keyboard AND a programmatic controlled open (`open={true}`), not only
  `defaultOpen`. On close (`Escape` / select / outside-click / `Tab`), focus
  restores to the trigger (Popup owns restore).
- **Announcements** — the destructive role is announced by its visible label,
  not its colour; the submenu parent announces its expanded/collapsed state via
  `aria-expanded`.
- **Contrast** — follows Apple HIG system-colour pairings; the `-ic`
  increased-contrast palette is automatic via the token cascade (the component
  references base tokens only). Per ADR-0005 the e2e axe gate downgrades
  `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors (`data-style`, `data-size`, `data-role`, `data-state`,
`data-disabled`), not inline `style`.

- **Trigger — `data-style="menu"`:** plain text in `--lq-color-accent`
  (systemBlue), no glass surface of its own, both schemes
  (`…/{light,dark}/overview.png`). Disabled → `--lq-opacity-muted` desaturated
  gray (`…/disabled--rest.png`).
- **Trigger — `data-style="button"`:** a `size`-scaled glass capsule that
  carries `.lq-button`, `data-variant="glass"`, and the Button size contract;
  Menu fixes its label to the primary system label, keeps the glass fill while
  pressed, and grounds the surface with `--lq-shadow-interactive-idle`.
  `--lq-radius-pill`; Regular is visibly larger than Small
  (`…/sizes-regular--open.png` vs `…/sizes-small--open.png`).
- **Panel:** glass surface via Popup's `GlassPrimitive` (engine-owned
  `--lq-glass-*`, `frosted` material); `--lq-menu-min-width` (content floor,
  matching Picker's listbox), `--lq-radius-14` (panel corner), zero inset +
  `overflow: hidden` so rows sit flush; `--lq-shadow-presentational`
  (elevation, from `.lq-popup-content`).
- **Item row (`MenuRow` primitive):** matches Picker's option element +
  styling — a flat `--lq-radius-8` row, `--lq-space-12` block + inline padding,
  `--lq-space-8` row gap, an instant hover fill (8% wash of the row's label
  colour), a `--lq-space-2` accent focus-ring outline, and a reserved leading
  slot (`.lq-menu-row-leading`, `--lq-space-20`, icon sized to
  `--lq-font-size-body`). Label via `TextLabel` `variant="body"`
  `color="inherit"` (per-instance `labelProps` override, ADR-0028); per
  `data-role`: `default` → `--lq-color-label-primary-*`, `destructive` →
  `--lq-color-action-destructive` (label + icon, scheme-stable).
- **Section header:** `--lq-color-label-secondary` caption gray
  (`.lq-menu-section-label`), `--lq-menu-pad` block/inline padding
  (`…/icons-sections-roles--open.png`).
- **Separator:** a hairline `--lq-color-separator` rule (`.lq-menu-separator`)
  between groups and above submenu children.
- **Submenu chevrons:** trailing `chevron.forward` (`›`) on a submenu parent,
  `chevron.down` (`⌄`) on the expanded collapse header — `aria-hidden`, sized
  to `--lq-font-size-body`, colour following the item text.
- **Anchoring + motion:** Popup's tokens (`--lq-popup-*`, `--lq-duration-*`,
  `--lq-easing-*`) drive the anchor placement and the bloom present/dismiss;
  the drill-in shares `--lq-duration-quick` / `--lq-easing-standard`.
- **Hit target:** `--lq-hit-target-touch` (44pt) clamps the trigger and rows on
  coarse pointers.
- **`-ic` increased contrast** (ADR-0019 / ADR-0024) is colour-only and handled
  by the token cascade — every colour token has an `-ic` sibling and the
  component does nothing; it never hand-names an `-ic` colour.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine. Popup
applies it to the panel through `GlassPrimitive`; the button-style trigger uses
`useGlass()` and overrides only `--lq-glass-elevation` with the semantic
`--lq-shadow-interactive-idle` token, matching Button. Any token gap is closed
by adding a semantic token to `@liquidify/tokens` and amending this section —
never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt
touch clamp on the trigger + item rows is the iOS override; both light and dark
schemes are required). The panel inverts per scheme via the engine's
`light-dark()` tokens: light = light frost (`…/light/basic--open.png`), dark =
dark translucent glass with the diagonal backdrop stripes dimmed
(`…/dark/basic--open.png`).

**Submenu presentation — a deliberate render↔platform divergence** (ADR-0005 /
ADR-0027, not auto-resolved): the iOS **render** (the fidelity oracle) shows a
submenu drilling **in place** — the panel swaps to the submenu content in the
same glass surface (`…/nested-submenu--expanded.png`). The web **a11y
contract** (the APG Menu pattern) models a submenu as a **side-opening child
`role="menu"`** reached by `ArrowRight` and dismissed by `ArrowLeft`. v1 targets
the iOS in-place visual while honouring the APG keyboard + `role`/`aria-*`
semantics; reconciling the two into a single side-opening visual is deferred
pending human direction (Open question).

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `size` prop (Menu's `size` axis is
orthogonal to the viewport). The menu renders anchored to its trigger inside
each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage opens the basic sectioned menu (light + dark) on
Chromium across the five viewport widths, plus the `button`-style, a
destructive-item, and a nested-submenu capture; device-emulated `ios`/`ipados`
projects and the full `style × size × content` matrix are a v0.1 follow-up,
consistent with Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the basic sectioned menu
   (light + dark) is captured on Chromium across the 5 viewport widths, plus
   the `button`-style, destructive-item, and nested-submenu stories, with
   `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `controlled_props`, `size_sized_controls_only`, `component_sizes`,
   `material_presentational_only`, `restricted_colors`, `padding_symmetry`,
   `no_raw_css_units`, `token_refs_exist`, `css_namespaced`, `state_coverage`,
   `story_sections`, `no_story_styling`, `tsdoc_presence`, and `mutation_probe`
   are all green — Menu extends `SizedControlProps<HTMLButtonElement>`, declares
   no `material`/`perf`/`tint`, narrows `size` to `MenuSize`, and forwards `ref`
   as `Ref<HTMLButtonElement>` to the trigger `<button>`.
6. A plain click (and `Enter`/`Space`/`ArrowDown`/`ArrowUp` on the focused
   trigger) opens the menu; an outside pointer-down / `Escape` / `Tab` closes
   it and fires `onOpenChange(false)` (Popup's machinery). No scrim renders
   while open (the page stays visible).
7. Menu composes `<Popup>` + `MenuRow` (the shared primitives) — never a
   bespoke portal (§16); neither is exported from the package barrel.
8. Each collection node carries a required stable `id`; a duplicate `id` raises
   a dev-mode error (first occurrence wins); duplicate labels are permitted; the
   roving cursor reconciles by `id` on removal / disable / reorder to a valid
   enabled row.
9. Opening moves focus to the first enabled item — via keyboard AND a
   programmatic controlled open (`open={true}`); `Escape` / item activation
   restore focus to the trigger.
10. A `MenuSubmenu` parent is `role="menuitem"` + `aria-haspopup="menu"` +
    `aria-expanded`; `ArrowRight` opens it (focus first child), `ArrowLeft`
    closes it (focus parent); its children are a nested `role="menu"`.
11. A labelled `MenuSection` renders `role="group"` + `aria-label`; an
    unlabeled section / group boundary renders `role="separator"`.
12. The `destructive` role sets `data-role="destructive"`
    (`--lq-color-action-destructive`, scheme-stable) without changing the ARIA
    role; the meaning is also carried by the label (ADR-0019).
13. The forwarded `ref` reaches the trigger `<button>` and is a non-null
    `HTMLButtonElement` while the menu is closed (§16.4 — the documented
    semantic root); it is never the portalled panel.
14. `disabled` desaturates the trigger, sets `aria-disabled` + `data-disabled`,
    removes it from the tab order, prevents opening, and blurs it if toggled
    `true` while focused.
15. `size` is narrowed to `Extract<Size, "small" | "regular">` (default
    `regular`); the single `--lq-menu-pad` token feeds both padding axes
    (`padding_symmetry`).

### Command cancellation and focus policy

Commands use `onClick(event)` exactly once for pointer, Enter and Space. `preventDefault()` cancels automatic dismissal; thrown callbacks skip dismissal; promises are not awaited. After accepted closure, restore only unclaimed focus to a connected enabled trigger. A callback that moves focus or opens another presentation owns the new focus. Tab/Shift+Tab leave relative to the trigger rather than the body portal and respect an enclosing modal. Controlled close refusal never overwrites caller state.

## Out of scope

- **`value` / `selection` triad** — Menu is a command surface; items fire
  fire-and-forget `onClick` and the menu dismisses. There is no
  value-bearing controlled state (contrast Picker's `selection`).
- **`material` / `perf` props** — Menu extends `SizedControlProps`, not
  `PresentationalProps`; the panel's `frosted` glass is a fixed engine detail
  the component owns (ADR-0023).
- **`tint` axis** — the trigger draws the system accent only; there is no
  `tint` prop (mirrors the sim's accent-only triggers and ContextMenu's
  tint-free base, P0.B6). Adopting a tintable trigger without a reference frame
  is deferred (Open question).
- **`primaryAction` split button** — `Menu(content:label:primaryAction:)` is
  not exercised in `MenuDemo.swift`; no `onPrimaryAction` split-button form
  ships v1 (Open question — the scaffold description names "primary action" but
  the source renders none).
- **`mini` / `large` / `xlarge` sizes** — no authentic reference frame; the v1
  axis is `small` / `regular` only (Open question — expose the full
  `SIZE_SCALE` or keep the subset).
- **Side-opening submenu visual** — v1 targets the iOS in-place drill-in render
  while honouring the APG side-opening `role`/keyboard semantics; a single
  reconciled side-opening panel visual is deferred (Platforms, Open question).
- **`.menuOrder` / `.menuActionDismissBehavior` / `.menuIndicator` /
  `.menuStyle(.borderlessButton)`** — advanced 26-era menu modifiers, not
  exercised; deferred.
- **Character typeahead** — the APG optional type-to-focus is deferred v1
  unless a later pass adopts it.
- **Composed-children API** (`<Menu.Item>` / `<Menu.Section>` / `<Menu.Sub>`)
  — v1 uses the declarative `items: MenuNode[]` array (the house convention);
  a JSX-children compound form is deferred (Open question).

---

**Spec sign-off:** pending human review · 2026-07-16 · LQ-audit-phase-5
