# Menu — behaviour brief (Phase 5 / understand)

Component (kebab): `menu`. The web analogue of SwiftUI `Menu` (default menu style
and `.menuStyle(.button)`) — a **visible, sizable trigger** that, on a plain
click/tap, presents a Liquid Glass popover of command rows, with labelled and
unlabeled **sections**, **destructive** roles, leading icons, and **drill-in
submenus**.

Primary render truth: `refs/sim/menu/{light,dark}/…`, captured on a Diagonal
backdrop, both schemes (agent-private, gitignored). Naming authority:
`MenuDemo.swift` + `VariantGrid.swift` + `DemoCatalog.swift`. HIG is the
design-intent authority (ADR-0005); the sim is the fidelity oracle (ADR-0027).
No doc-fetcher bundle (`tmp/refs/menu.md`) and no `menu-figma.json` exist —
flagged in Open questions; prop/colour/a11y names below are sourced from the
Swift surface, the WAI-ARIA APG menu / menu-button patterns, and the already-built
sibling ecosystem.

## Where Menu sits in the existing ecosystem

The library already ships the shared primitives Menu should compose — do not
re-derive them:

- **`src/shared/popup.tsx`** (`Popup` / `Popup.Trigger` / `Popup.Content`, LQ-726)
  — the anchored glass-popover primitive. Owns the portal, anchoring
  (`placement: PopupPlacement`, logical sides), the open-state controlled triad
  (`open` / `defaultOpen` / `onOpenChange`, ADR-0015), outside-click + `Escape`
  dismissal, focus restore, and `aria-haspopup`/`aria-expanded`/`aria-controls`
  linkage. Glass lives on `Popup.Content` only, via `GlassPrimitive`. Never
  exported from the barrel.
- **`src/shared/menu-row.tsx`** (`MenuRow`) — the one row primitive rendering
  every menu/listbox line in the library. `ariaRole="menuitem" | "option"`
  (default `"menuitem"`), a reserved `leading` slot, `destructive` →
  `data-role="destructive"` (red label + icon), `onPress`, and `labelProps`
  (ADR-0028). Already consumed by **ContextMenu** (`menuitem`) and **Picker's
  `menu` option** (`option` + checkmark). Menu should render its rows through
  the same primitive so every menu in the library is one surface.
- Siblings that already compose `Popup` + `MenuRow`: **ContextMenu** (LQ-721,
  long-press/right-click opened, not sizable, no sections, no submenus) and
  **ActionSheet** (click-opened, anchored, not sizable). **Picker** (`.menu`
  style, LQ-716) reuses the same listbox rows.

**Menu's differentiators** (what none of the siblings provide, all confirmed by
the sim): (1) a **plain click/tap** open on a **visible trigger** with a
**size** axis; (2) **sections** — labelled group header + unlabeled divider-only
group; (3) **nested submenus** — drill-in. ContextMenu's own spec explicitly
defers "Nested submenus … a flat item list only; nested menus are a future
Menu" — **that future Menu is this component.** Menu is where the section +
submenu structure lands, built on the same Popup/MenuRow spine.

---

## SwiftUI surface

States, structure, and styles exercised by `MenuDemo.swift` (the on-screen a11y
tree matched the source 1:1 per the sim brief):

- **Trigger forms**
  - `Menu(_ title:)` — string-titled trigger ("Actions", "File", "Menu").
    Renders as plain system-accent (blue) text, no chrome of its own at rest
    (`refs/sim/menu/light/overview.png`, `…/dark/overview.png`).
  - `Menu { content } label: { Label("Edit", systemImage: "ellipsis.circle") }`
    — custom-label trigger: leading SF Symbol gutter + accent text
    (`…/light/overview.png`, leading `ellipsis.circle` glyph).
- **Content structure**
  - `Section("Edit") { … }` — labelled group: caption-gray header + items
    (`…/light/icons-sections-roles--open.png`, `…/dark/…`).
  - unlabeled `Section { }` — divider-only group (hairline above "Delete", same
    frame).
  - nested `Menu("Open Recent") { … }` — submenu: the parent row carries a
    trailing chevron `›` (`…/light/nested-submenu--open.png`); drilling in swaps
    panel content to a header row "Open Recent" + collapse chevron `⌄` + a
    divider above the children, **in the same glass surface**
    (`…/light/nested-submenu--expanded.png`).
- **Item forms**
  - `Button("Copy") {}` — neutral action item, left-aligned text.
  - `Label("Copy", systemImage: "doc.on.doc")` — item with a leading SF Symbol.
  - `Button(role: .destructive) { } label: { Label("Delete", systemImage: "trash") }`
    — destructive item: red text + red icon, **scheme-stable** (red in both
    light and dark: `…/light/icons-sections-roles--open.png`, `…/dark/…`).
- **Styles**: default menu style (§1–3) vs `.menuStyle(.button)` (§4). The
  default gives a plain accent-text trigger; the button style gives a compact
  popover over a button-shaped trigger
  (`…/light/sizes-regular--open.png`, `…/light/sizes-small--open.png`). No
  `.menuStyle(.borderlessButton)` exercised.
- **Sizes** (`VariantGrid.swift` `controlSizes = [Mini, Small, Regular, Large,
  XLarge]`): only `SizeSweep(only: ["Small","Regular"])` on the button-menu §4 —
  the Regular capsule + type are visibly larger than Small, same glass fill.
  Map to `SIZE_SCALE = ["mini","small","regular","large","xlarge"]`
  (`src/sizing.ts`): demo `Small` → `small`; demo `Regular` → `regular` (the
  default). `mini` / `large` / `xlarge` have **no authentic reference frame**
  (Open question).
- **Disabled**: `.disabled(true)` on the whole `Menu` — the trigger desaturates
  to gray, and tapping opens nothing (re-verified: no popover in the a11y tree
  post-tap, both passes; `…/{light,dark}/disabled--rest.png`,
  `…/{light,dark}/disabled--tapped.png` pixel-identical to rest).

Key SwiftUI modifiers in the surface: `.menuStyle(_:)`, `.controlSize(_:)`,
`.disabled(_:)`. **Not** exercised on this screen: `.tint(_:)`,
`Menu(primaryAction:)`, `menuOrder`, `menuActionDismissBehavior`,
`menuIndicator`.

---

## API map (SwiftUI → React)

`developer.apple.com/documentation/swiftui/menu` is a JS-rendered SPA and returns
no body to WebFetch — signatures below are the canonical SwiftUI forms verified
against `MenuDemo.swift` usage and the already-locked `context-menu` /
`action-sheet` / `picker` specs. React prop names are **proposals** for the
spec author; the presentation triad rides on the shared `Popup` primitive
(ADR-0015/0016). This table is the source for the spec's
`### SwiftUI → React prop map` under Variants.

| SwiftUI `Menu` / modifier | React `<Menu>` (proposed) | Notes |
|---|---|---|
| `Menu(_ title:, content:)` / `Menu(_ titleKey:, content:)` | `label: ReactNode` (e.g. `"Actions"`) | Fixed trigger text; NOT a current-value display (contrast Picker). |
| `Menu(content:, label:)` | `label: ReactNode` (custom node) + `icon?: ReactNode` | Custom trigger, e.g. `Label("Edit", systemImage:)`; leading icon slot (`…/overview.png`). |
| `Button("Copy") { }` (item) | `MenuItem = { id; label; onSelect?; disabled?; icon?; role? }` | `id` required + stable (mirror ContextMenu/Picker — rows key on `id`, duplicate `id` is a dev-mode error, duplicate labels allowed). Action → `onSelect`; activation closes the menu. |
| `Label("Copy", systemImage:)` (item) | `MenuItem.icon?: ReactNode` | Leading SF Symbol → MenuRow `leading` slot. |
| `Button(role: .destructive) { }` | `MenuItem.role?: "destructive"` | MenuRow `destructive` → `data-role="destructive"`, `--lq-color-action-destructive`, scheme-stable. Non-colour cue (label/position) also carries the meaning (ADR-0019). |
| `Section("Edit") { … }` | `MenuSection = { label?: ReactNode; items: MenuNode[] }` | Labelled group: caption header + items. |
| unlabeled `Section { }` | `MenuSection` with `label` omitted | Divider-only group (`role="separator"` between groups). |
| nested `Menu("Open Recent") { … }` | `MenuSubmenu = { label; icon?; items: MenuNode[] }` | Submenu: trailing chevron, drill-in. `aria-haspopup="menu"` + `aria-expanded` on the parent row. |
| `.menuStyle(.automatic)` (default, §1–3) | `style?: "menu"` (default) | Plain accent-text trigger, no chrome. Canonical name is the spec author's call (Open question). |
| `.menuStyle(.button)` (§4) | `style?: "button"` | Button-shaped trigger + compact popover (`…/sizes-regular--open.png`). |
| `.controlSize(.small / .regular)` | `size?: Size` (extends `SizedControlProps`) | Default `regular`. Full `SIZE_SCALE` per ADR — but only `small`/`regular` have reference frames (Open question). |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: `aria-disabled` + `data-disabled` on the trigger, removed from tab order, no popover (`…/disabled--rest.png`). |
| `Popover`/`isPresented` (implicit) | `open?` / `defaultOpen?` / `onOpenChange?` | Presentation triad (ADR-0015), forwarded to `Popup`. Default `defaultOpen = false`. |
| (menu anchor side) | `placement?: PopupPlacement` | Forwarded to `Popup`; default the sim's below-anchor placement. |
| (menu accessible name) | `aria-label?: string` | `role="menu"` accessible name; defaults to the trigger's accessible name, forwarded to `Popup.Content`. |
| (per-instance typography) | `labelProps?: LabelProps` | ADR-0028 seam, spread into every row's `TextLabel` (as ContextMenu). |
| `.tint(_:)` — **NOT exercised** | `tint?: LiquidColor` — **proposed, no reference** | If adopted, recolours the trigger label/icon only; panel stays neutral. Note ContextMenu declined tint (P0.B6). Open question. |
| `Menu(content:, label:, primaryAction:)` — **NOT exercised** | `onPrimaryAction?: () => void` — **proposed, no reference** | Split-button form. Scaffold description names "primary action" but the source ships none. Open question. |
| `.menuOrder`, `.menuActionDismissBehavior`, `.menuIndicator`, `.borderlessButton` | — (deferred) | Not exercised; out of scope v1. |

**Controlled-triad split.** The only stateful axis on Menu itself is **open /
closed**, owned by `Popup` — `open` (controlled) / `defaultOpen` (uncontrolled
seed, default `false`) / `onOpenChange`. There is **no `value` / `selection`
triad**: a Menu is a command surface — items fire fire-and-forget `onSelect`
callbacks and the menu dismisses (ADR-0015/0017). Contrast Picker, whose
`selection` is a value triad.

---

## Colour / material

Tokens-only (ADR-0003/0025) — no pixel/hex values; exact OS glass blur/fill is
internal and not transcribed. Glass on the moving element only (panel / button
trigger), never a static track (component preamble §2).

- **Trigger at rest (default style)**: plain text in `--lq-color-accent`
  (systemBlue), no glass surface of its own, both schemes
  (`…/{light,dark}/overview.png`). If `tint` is adopted, `data-tint` recolours it.
- **Trigger (button style §4)**: a button-shaped anchor sized by the `size` axis;
  Regular is visibly larger than Small (`…/sizes-regular--open.png` vs
  `…/sizes-small--open.png`).
- **Popover panel**: the strongest glass read of the screen — a
  continuous-corner rounded-rect Liquid Glass panel floating above the anchor
  with a soft drop shadow (`--lq-shadow-presentational`), the diagonal backdrop
  heavily refracted/frosted through it. Light = light frost
  (`…/light/basic--open.png`); dark = dark translucent glass, stripes dimmed
  (`…/dark/basic--open.png`). Mirror the siblings: panel =
  `Popup.Content` with the `frosted` material default and `--lq-radius-14`
  (matching Picker's listbox / ContextMenu's panel), portalled, `overflow:
  hidden` so rows sit flush. `frosted` from the `frosted · regular · clear`
  material vocabulary.
- **Item text**: `--lq-color-label-primary-*` (dark-on-light / white-on-dark,
  scheme-flips), via MenuRow `TextLabel variant="body" color="inherit"`.
- **Section header**: caption-style `--lq-color-label-secondary`-class gray
  (`…/icons-sections-roles--open.png`).
- **Divider / separator**: hairline in a `--lq-color-separator`-class token
  (between sections; above the "Delete" group and above submenu children).
- **Destructive item**: `--lq-color-action-destructive` (system red),
  **scheme-stable** — red in both passes (`…/{light,dark}/icons-sections-roles--open.png`).
- **Disabled trigger**: desaturated gray (a `*-disabled`/`--lq-opacity-muted`
  class), both schemes (`…/{light,dark}/disabled--rest.png`).
- **Submenu chevrons**: trailing `chevron.forward` (`›`) on a submenu parent;
  `chevron.down` (`⌄`) on the expanded header — `aria-hidden`, sized to an icon
  token, colour follows the item text.

**HIG design intent** (ADR-0005): menus present a short list of commands; group
related commands with dividers/sections; a destructive command is styled red and
conventionally sits last; submenus express hierarchy. The sim render matches
this intent; no render↔HIG conflict on colour/material.

(Inference: exact blur/fill are OS-internal; downstream is tokens-only, no pixel
claim.)

---

## Interaction + motion

- **Open**: a plain click/tap on the trigger pops the glass panel in above the
  anchor; the anchor label sits behind the panel. Before `…/overview.png` →
  after `…/basic--open.png`. This is a **plain click** (Popup's default toggle),
  unlike ContextMenu's long-press/right-click. Settle reads immediate in the
  captured stills, no overshoot — but stills only, so spring params are an
  inference; mirror `Popup`'s present animation rather than re-derive
  (do not assert a duration from a still).
- **Submenu drill-in**: activating "Open Recent" swaps panel content to the
  submenu (header + collapse chevron + divider + children), staying in the same
  glass surface (not a second floating panel in the captured stills). Before
  `…/nested-submenu--open.png` → after `…/nested-submenu--expanded.png`. NOTE: on
  the web, the WAI-ARIA APG pattern expects a submenu to open as a *child* menu
  to the side (`ArrowRight`/`ArrowLeft`); the sim shows iOS's in-place drill-in.
  Treat the visual as iOS render truth and the side-opening submenu semantics as
  the web a11y contract — a render↔platform divergence, not an auto-resolved
  conflict (Open question).
- **Dismiss**: while open, a full-screen "Dismiss context menu" backdrop button
  is present in the a11y tree; an outside tap collapses the panel. Popup owns
  outside-click + `Escape` dismiss + focus restore (ADR-0016) — Menu forwards,
  never re-implements. No scrim (mirror ContextMenu/ActionSheet — the page stays
  visible).
- **Select**: activating an item fires `onSelect` and dismisses the menu
  (SwiftUI default dismiss behaviour; `menuActionDismissBehavior` deferred).
- **Reduced-motion**: not observable from stills (no RM toggle exercised) —
  inference. Production: honour `prefers-reduced-motion: reduce` by collapsing
  the present + drill-in transitions to an instant show/hide (Popup's RM path),
  no token pixel claim.

---

## Accessibility

WAI-ARIA APG **Menu Button** + **Menu** patterns
(w3.org/WAI/ARIA/apg/patterns/menu-button/ and /menu/):

- **Trigger**: native `<button>` with `aria-haspopup="menu"`, `aria-expanded`
  (`false` closed / `true` open), optional `aria-controls` referencing the panel
  — all wired by `Popup.Trigger` (mirror ContextMenu). Accessible name = `label`
  (the leading `icon` is `aria-hidden`).
- **Panel**: `role="menu"`, `aria-orientation="vertical"` (default), `aria-label`
  = the trigger's accessible name (overridable via the `aria-label` prop).
  Supplied by the component, forwarded to `Popup.Content`.
- **Items**: `role="menuitem"` (MenuRow `ariaRole="menuitem"`). The destructive
  role does NOT change the ARIA role — red is a redundant cue; the label
  ("Delete") + position carry the meaning (ADR-0019). Disabled items:
  `aria-disabled="true"` + `data-disabled`, kept in the tree (discoverable),
  skipped by roving focus, click guarded.
- **Sections**: a labelled `Section` → `role="group"` with `aria-label` (the
  header). Group boundaries / unlabeled sections → `role="separator"`
  (`aria-orientation="horizontal"`).
- **Submenu parent**: `role="menuitem"` + `aria-haspopup="menu"` +
  `aria-expanded`; its child is a nested `role="menu"`.
- **Focus management**: roving `tabindex` via the shared MenuRow roving attrs
  (mirror ContextMenu/Picker for consistency). On open: focus moves to the first
  enabled item (via keyboard AND a programmatic controlled open, per ContextMenu
  AC). On close (`Escape` / select / outside-click): focus restores to the
  trigger (Popup owns restore).
- **Keyboard map** (APG Menu, once open):
  - `Enter` — activate item (`onSelect` + dismiss); open submenu if a parent.
  - `Space` — activate item / open submenu (treat as `Enter` for command items).
  - `ArrowDown` / `ArrowUp` — next / previous item.
  - `ArrowRight` — on a submenu parent, open submenu + focus its first item.
  - `ArrowLeft` — in a submenu, close it + return focus to the parent item.
  - `Home` / `End` — first / last item.
  - `Escape` — close menu, restore focus to trigger.
  - `Tab` / `Shift+Tab` — close menu, move focus out.
  - character typeahead — optional (defer unless the spec author wants parity).
  - On the trigger (closed): `Enter` / `Space` / `ArrowDown` open + focus first;
    `ArrowUp` opens + focuses last.
- **Contrast**: follows HIG system-colour pairings; the `-ic` increased-contrast
  palette is automatic via the token cascade (component references base tokens
  only). Per ADR-0005 the e2e axe gate downgrades `color-contrast` to a warning.

---

## Controlled / uncontrolled

Menu has **no value/selection triad** — it is a command surface, not a
value-bearing control (contrast Picker's `selection`). The single stateful axis
is **open / closed**, owned by `Popup` and forwarded (ADR-0015/0016/0017):

- `open?: boolean` — controlled open state.
- `defaultOpen?: boolean` — uncontrolled seed, **default `false`**.
- `onOpenChange?: (open: boolean) => void` — fires on activate / `Escape` /
  outside-click / select-dismiss.

Per-item action is fire-and-forget: `MenuItem.onSelect?: () => void` (the web
analogue of the SwiftUI `Button` action closure). Selecting an item dismisses
the menu (→ `onOpenChange(false)`).

**Props base — a genuine fork for the spec author.** The sim gives Menu a **size
axis** (§4 `SizeSweep`), which its Popup-composing siblings do NOT have
(ContextMenu and ActionSheet are both "Not sizable", `extends
PresentationalProps`). Two readings:
- **`extends SizedControlProps`** (recommended): Menu is an interactive control
  with a visible, sizable trigger. `size` is exposed; `material` is NOT (the
  panel's `frosted` material is a fixed engine detail the component owns, since
  `material` lives on `PresentationalProps` surfaces only). Tint would come from
  also extending `TintableControlProps` (Button's pattern) — but tint has no
  reference frame here (Open question).
- **`extends PresentationalProps`** (sibling-consistent): matches ContextMenu /
  ActionSheet, exposes `material`, but then has **no `size` axis** — which
  contradicts the sim. Not recommended; flagged only for consistency review.

The size axis in the sim is the decisive signal; `SizedControlProps` is the
better fit. Confirm with the human (Open question).

---

## Proposed StorySections (from STORY_SECTION_VOCAB)

| StorySection | Covers demo-app section(s) |
|---|---|
| **Styles** | `"Basic"` (default menu) + `.menuStyle(.button)` half of `"Sizes (button menu)"` |
| **Roles** | `"Icons, sections & roles"` (destructive role) |
| **Content** | `"Icons, sections & roles"` (icons + sections) and `"Nested submenu"` (nesting) |
| **Sizes** | `"Sizes (button menu)"` (Small, Regular) |
| **States & Content** | `"Disabled"` |

(No `Tint palette` — no `TintSweep`/`.tint(_:)` on this screen; no `Layout` /
`Placement` / `Density` analogue in the source.)

---

## Open questions for the human

1. **No doc-fetcher bundle / Figma JSON.** `tmp/refs/menu.md` and
   `tmp/refs/menu-figma.json` do not exist. The API/colour/a11y names lean on the
   Swift surface + APG + the built `context-menu`/`action-sheet`/`picker`
   siblings. Run `/fetch-components-documentation menu` before locking the spec,
   or accept the sibling-derived names as authoritative?
2. **Props base + size axis.** `SizedControlProps` (interactive + sizable, panel
   material fixed — recommended, honours the sim's §4 size sweep) vs
   `PresentationalProps` (sibling-consistent with ContextMenu/ActionSheet,
   exposes `material`, but no size axis). Confirm the fork.
3. **Sizes coverage.** Only `small` + `regular` have authentic frames
   (`SizeSweep(only: ["Small","Regular"])`). Expose the full `SIZE_SCALE`
   (`mini`/`large`/`xlarge`) without a reference, or restrict Menu to
   `small`/`regular`?
4. **Style API.** Surface `.menuStyle(.automatic)` vs `.menuStyle(.button)` as a
   `style` variant prop (proposed `"menu"` / `"button"`) — confirm the canonical
   liquidify names. `.borderlessButton` in scope (not exercised)?
5. **primaryAction (split button).** The scaffold description says "…roles,
   primary action and sizes" but `MenuDemo.swift` ships **no**
   `Menu(primaryAction:)` example and none rendered. Include an
   `onPrimaryAction` split-button form, or drop it to mirror the source?
6. **Tint.** No `TintSweep`/`.tint(_:)` for Menu in the demo — triggers use
   system accent only. ContextMenu explicitly declined tint (P0.B6, tint-free).
   Make Menu tintable (`tint?: LiquidColor`) without a reference, or accent-only
   like the sim + sibling?
7. **Items API shape.** Declarative `items: MenuNode[]` array (ContextMenu /
   ActionSheet / Picker all use the array form) vs composed children
   (`<Menu.Item>` / `<Menu.Section>` / `<Menu.Sub>`). Menu's sections + nesting
   may read more naturally as composed children, but the array form is the house
   convention. Which to mirror?
8. **Submenu presentation (render↔platform).** iOS render shows in-place drill-in
   (`…/nested-submenu--expanded.png`); the APG web pattern expects a side-opening
   child menu with `ArrowRight`/`ArrowLeft`. Confirm: web a11y follows APG
   (side-opening semantics) while the visual targets the iOS render — not an
   auto-resolved conflict (ADR-0005/0027).
