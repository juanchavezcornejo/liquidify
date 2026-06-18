# Menu

A command-surface overlay control rendering Apple's Liquid Glass material via
the shared `<Popover>` primitive, with SwiftUI-grade fidelity across iOS 26,
iPadOS 26, and macOS 26. The web analogue of SwiftUI `Menu` (default style and
`.menuStyle(.button)`).

## Purpose

A trigger that, on activation, presents a floating Liquid Glass panel of
selectable actions. Unlike `PopUpButton`, Menu is a **command surface only**
— it never displays a current selection value. The closed trigger is either
plain accent-coloured text (default style) or a pill-shaped glass anchor
(button style). The open panel is a frosted-glass `role="menu"` floating above
the trigger, containing `role="menuitem"` rows with optional leading icons,
section headers, destructive-role items, and drill-in submenus.

The SwiftUI analogue is `Menu` in its default form (`Menu(_ title:, content:)`
and `Menu(content:, label:)`) and with `.menuStyle(.button)` for the
pill-anchor trigger variant. The component builds exclusively on the shared
`<Popover>` primitive (`src/overlay/overlay.tsx`); no per-component overlay is
invented (ADR-0016).

## Anatomy

The root is a wrapper `<div>` carrying `data-style`, `data-size`, `data-disabled`,
and `data-state` attributes. It renders no ARIA role of its own; the ARIA
contract is split between `<Popover.Trigger>` and `<Popover.Content>`.

Inside the root, the control consists of two collaborating surfaces:

1. **Trigger** — a `<Popover.Trigger>` (renders a native `<button>`) with:
   - `aria-haspopup="menu"` and `aria-expanded` (`false` closed / `true` open),
     wired automatically by the `<Popover>` primitive.
   - For `style="menu"` (default): the trigger is plain accent-coloured text
     only, no pill chrome of its own at rest. An optional leading `icon?:
     ReactNode` slot precedes the label (e.g. an `ellipsis.circle` glyph as in
     demo §2). Colour: `--lq-color-accent`. No glass material on the trigger.
   - For `style="button"`: the trigger gains a pill-shaped glass anchor — a
     `GlassPrimitive material="regular"` capsule with `--lq-radius-pill` that
     wraps the label. This is the moving/glassy element; the trigger is the
     only glass surface other than the panel.
   - A trailing `aria-hidden` chevron glyph sized to `--lq-font-size-caption1`
     is present on the button-style trigger only.

2. **Panel** — a `<Popover.Content material="frosted">` portalled to
   `document.body` when open. This is the primary glass surface in the
   component; for `style="menu"` it is the only glass surface. The panel
   carries:
   - `role="menu"` with `aria-orientation="vertical"`, supplied by the component,
     not the consumer.
   - `aria-label` forwarded from the trigger's accessible name.
   - `--lq-radius-14` corner radius; `--lq-shadow-ambient-3` drop shadow.
   - Item rows: `role="menuitem"`. A `role="destructive"` item renders label and
     icon in `--lq-color-action-destructive` (system red), scheme-stable.
   - Section group: a labelled section wraps its items in `role="group"` with
     `aria-label`; an unlabeled section renders a `role="separator"` between
     groups.
   - Submenu rows: `role="menuitem"` with `aria-haspopup="menu"` and
     `aria-expanded`; a trailing `aria-hidden` chevron (`›`) indicates the
     drill-in. Expanding a submenu replaces the panel content in-place (iOS
     render truth: `refs/sim/menu/light/nested-submenu--expanded.png`) while the
     web a11y contract follows the APG side-opening menu pattern
     (`ArrowRight`/`ArrowLeft`); the `<Popover>` primitive mediates both
     (see Out of scope for the platform divergence).

The `<Popover>` primitive owns portal rendering, Escape dismiss, outside-click
dismiss, and focus-restore — `<Menu>` never re-implements these (ADR-0016).

## Variants

`style?: "menu" | "button"`, default `"menu"`. Resolved via the `data-style`
attribute selector in CSS; mirrors SwiftUI's `.menuStyle(.automatic)` (maps to
`"menu"`) and `.menuStyle(.button)`. No `"borderlessButton"` style in v1.

| `style` value | SwiftUI analogue | Trigger appearance | Panel role | Size axis |
|---|---|---|---|---|
| `"menu"` (default) | `.menuStyle(.automatic)` | Plain accent-text label; optional leading icon; no pill chrome | `role="menu"` | Not sizable in this style |
| `"button"` | `.menuStyle(.button)` | Pill-shaped glass anchor (`GlassPrimitive material="regular"`) | `role="menu"` | `size="small" \| "regular"` (ADR-0023) |

The orthogonal item-level role (`MenuItem.role?: "destructive"`) and the
`disabled` prop are not variants.

`Menu` is **not tintable** in v1 — no `tint` prop is specified. The demo app
exercises no `TintSweep` for Menu and the trigger accent uses the system blue
only (`refs/sim/menu/light/overview.png`). Tintability is deferred (see Out of
scope).

`Menu` has **no `onPrimaryAction` split-button form** in v1 — `MenuDemo.swift`
ships no `Menu(primaryAction:)` example; that form is provided by `PopUpButton
variant="split"` instead.

### SwiftUI → React prop map

| SwiftUI `Menu` / modifier | React `<Menu>` | Notes |
|---|---|---|
| `Menu(_ title: S, content:)` / `Menu(_ titleKey:, content:)` | `label: ReactNode` (e.g. `"Actions"`) | Fixed trigger text; NOT a current-value display. |
| `Menu(content:, label:)` | `label: ReactNode` (custom node) | Custom trigger, e.g. `<Icon name="ellipsis.circle" /> + "Edit"`. |
| `Label("Edit", systemImage: "ellipsis.circle")` | `icon?: ReactNode` + `label: ReactNode` | Leading icon slot on the trigger (`refs/sim/menu/light/overview.png`). |
| `Button("Copy") { }` (item) | `MenuItem = { label: ReactNode; onSelect?: () => void; disabled?: boolean; icon?: ReactNode; role?: "destructive" }` | Items supplied as `items: MenuNode[]`; `onSelect` = the SwiftUI `Button` action closure. |
| `Label("Copy", systemImage: "doc.on.doc")` (item) | `MenuItem.icon?: ReactNode` | Leading icon slot on a menu item. |
| `Button(role: .destructive) { }` | `MenuItem.role?: "destructive"` | Red label + icon in panel, scheme-stable; position + literal text are non-colour cues (ADR-0019). |
| `Section("Edit") { … }` | `MenuSection = { label?: ReactNode; items: MenuItem[] }` | Labelled group: `role="group"` + `aria-label`; visible caption header. |
| unlabeled `Section { }` | `MenuSection` with `label` omitted | Divider-only group; a `role="separator"` appears between sections. |
| nested `Menu("Open Recent") { … }` | `MenuSubmenu = { label: ReactNode; icon?: ReactNode; items: MenuNode[] }` | Submenu: trailing chevron `›`, `aria-haspopup="menu"` + `aria-expanded`. |
| `.menuStyle(.automatic)` (§1–3 default) | `style="menu"` (default) | Plain accent-text trigger, no pill chrome. |
| `.menuStyle(.button)` (§4) | `style="button"` | Pill glass-anchor trigger + compact panel. |
| `.controlSize(.small / .regular)` | `size?: "small" \| "regular"` (button style only; `SizedControlProps`, ADR-0023) | Default `"regular"`. Authenticated frames: small + regular only (`SizeSweep(only: ["Small","Regular"])`). |
| `.disabled(true)` | `disabled?: boolean` | Whole-control disable: `data-disabled` + native `<button disabled>` + no popover on tap (`refs/sim/menu/{light,dark}/disabled--rest.png`). |
| `Popover` open/close (implicit) | `open? / defaultOpen? / onOpenChange?` (forwarded to `<Popover>`) | The `<Popover>` primitive's controlled triad (ADR-0015/0016); `<Menu>` forwards, never re-implements. Default `defaultOpen = false`. |
| `.menuStyle(.borderlessButton)` | — (deferred) | Not exercised in the demo; out of scope v1. |
| `.menuOrder`, `.menuActionDismissBehavior`, `.menuIndicator` | — (deferred) | Not exercised; out of scope v1. |
| `Menu(content:, label:, primaryAction:)` | — (deferred to `PopUpButton variant="split"`) | No `Menu(primaryAction:)` example in `MenuDemo.swift`; split-button form owned by `pop-up-button`. |
| `.tint(_:)` | — (deferred) | Not exercised; see Out of scope. |

`MenuNode` is a discriminated union: `MenuItem | MenuSection | MenuSubmenu`.
Items are passed as a declarative `items: MenuNode[]` array (mirroring the
`pop-up-button` convention) rather than composed children, so the nesting
structure is statically typed.

## States

The state machine applies to the whole control. Per-item `disabled` is an
additional per-row attribute.

| State | Behaviour |
|---|---|
| `idle` | Trigger closed; label in `--lq-color-accent`; button-style trigger shows pill glass anchor. `data-state="idle"`. |
| `open` | Panel visible; trigger has `aria-expanded="true"`; focus moves inside panel. `data-state="open"`. |
| `focused` | `:focus-visible` ring on the focused trigger or panel row; visible on keyboard only. |
| `disabled` | Whole-control: `data-disabled`; native `<button disabled>` on trigger; label drops to `--lq-color-fg-secondary` (muted gray); `pointer-events: none`; removed from tab order; tapping opens nothing. |
| `item-disabled` | Per-item: `MenuItem.disabled = true`; row greyed; `aria-disabled="true"` on that row; skipped by keyboard navigation. |

Full transition matrix:

| From → To | Trigger |
|---|---|
| `idle → open` | Trigger click / `Enter` / `Space` / `↓` on trigger |
| `open → idle` | Item selected (fires `onSelect` + dismiss) / `Escape` / outside-click / `Tab` leaves panel |
| `idle → focused` | `Tab` brings keyboard focus to trigger |
| `focused → idle` | `Tab` moves focus out of trigger |
| `focused → open` | `Enter` / `Space` / `↓` while trigger is focused |
| `open → focused` | Focus is inside panel (items are focused rows; trigger remains `aria-expanded="true"`) |
| `idle → disabled` | `disabled` prop becomes `true` |
| `disabled → idle` | `disabled` prop becomes `false` |
| `any → item-disabled` | `MenuItem.disabled = true` (per-row attribute; not a runtime transition) |

## Sizes

`Menu` is sizable only for `style="button"`. `MenuProps extends SizedControlProps`
(ADR-0023) with `size?: Extract<Size, "small" | "regular">`, default `"regular"`.
The `size` prop is only meaningful when `style="button"` — for `style="menu"` the
trigger has no pill geometry and the `size` prop has no visual effect. Authenticated
reference frames: `small` and `regular` only (`SizeSweep(only: ["Small","Regular"])`
from `refs/sim/menu/{light,dark}/sizes-button-menu--*`). The `mini`, `large`, and
`xlarge` levels have no reference frames and are not exposed in v1.

| `size` | Button-style trigger geometry | Reference |
|---|---|---|
| `small` | Reduced pill height + padding (`--lq-menu-pad-sm`) | `refs/sim/menu/light/sizes-button-menu--small-open.png` |
| `regular` (default) | Standard pill height + padding (`--lq-menu-pad`) | `refs/sim/menu/light/sizes-button-menu--rest.png` |

For `style="menu"` the trigger is plain text; the `size_sized_controls_only`
checker is satisfied because `MenuProps extends SizedControlProps` which exposes
`size`. On coarse pointers the trigger and each panel row clamp up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`.

## Interaction

- **Controlled triad (ADR-0015) — open/closed only.** Menu has no value/selection
  triad — it is a command surface, not a value control. The single stateful axis is
  **open/closed**, owned by the `<Popover>` primitive and forwarded:
  - `open?: boolean` — controlled open state.
  - `defaultOpen?: boolean` — uncontrolled seed, default `false`.
  - `onOpenChange?: (open: boolean) => void` — change callback; fires on trigger
    activation, item selection, Escape, outside-click, and Tab-close.
  Per-item action is fire-and-forget: `MenuItem.onSelect?: () => void`. Selecting
  an item dismisses the menu (→ `onOpenChange(false)` fires).
- **Trigger pointer:** click / tap opens the panel; `<Popover>` primitive handles
  the toggle. For `style="button"`: pointer-down on the pill triggers the glass
  anchor's press state (`GlassPrimitive` interaction), then on release opens the
  panel.
- **Panel — menu keyboard (APG Menu Button pattern):**
  - Trigger (closed): `Enter` / `Space` / `↓` open + focus first item; `↑` opens +
    focuses last item.
  - Inside menu (open): `↑` / `↓` move focus between `menuitem`s (no wrap; clamp at
    ends); `Home` / `End` focus first / last item; `Enter` / `Space` activate item
    (fire `onSelect` + dismiss); `Escape` close + restore focus to trigger (via
    `<Popover>`); `Tab` / `Shift+Tab` close all menus + move focus out.
  - Submenu parent row: `→` open submenu + focus its first item; `←` from inside a
    submenu close it + return focus to the parent item (APG web a11y contract).
  - Disabled rows are skipped by keyboard navigation.
- **Dismiss:** outside pointer-down and Escape are handled entirely by the
  `<Popover>` primitive; `<Menu>` does no additional dismiss work (ADR-0016).
- **No liquid-lens motion.** Menu has no traveling indicator. The only motion is
  the `<Popover>` panel present/dismiss animation for `style="menu"` and the
  button-style pill's `GlassPrimitive` press engagement for `style="button"`. Do
  NOT graft `useLiquidLens` onto this control.
- **Reduced-motion:** the `<Popover>` primitive's open/close transition honours
  `prefers-reduced-motion: reduce` (snap, no scale/fade). No component-level work
  needed.
- **Touch:** 44pt minimum hit target (`--lq-hit-target-touch`) on trigger and each
  panel row via `(pointer: coarse) and (hover: none)`.
- **Disabled:** `pointer-events: none`; trigger is native `<button disabled>`;
  label muted; tapping opens nothing.

## Accessibility

- **ARIA roles (WAI-ARIA APG Menu Button pattern):**
  - Trigger `<button>` carries `aria-haspopup="menu"`, `aria-expanded`
    (`false` / `true`), and optional `aria-controls` referencing the panel — all
    wired by the `<Popover>` primitive.
  - `<Popover.Content>` carries `role="menu"` with `aria-orientation="vertical"`;
    `aria-label` forwarded from the trigger's accessible name.
  - Each action item: `role="menuitem"`. Destructive role does NOT change the ARIA
    role — red is a redundant cue; label text (e.g. "Delete") + position carry the
    meaning (ADR-0019).
  - Section (labelled): `role="group"` + `aria-label` from the section header; the
    visible header may be `aria-hidden` if `aria-label` already provides the name.
  - Section (unlabeled): `role="separator"` with `aria-orientation="horizontal"`
    between groups.
  - Submenu parent: `role="menuitem"` + `aria-haspopup="menu"` + `aria-expanded`;
    child panel is a nested `role="menu"`.
- **Accessible name (required):** `aria-label` or `aria-labelledby` on the trigger
  `<button>`; Menu renders no visible label text of its own beyond the consumer's
  `label` prop (the `label` prop IS the button text; for custom-label triggers it
  must include a text node for the accessible name).
- **Focus management:** roving `tabindex` within the panel (each `menuitem` has
  `tabindex="-1"`; the focused row has `tabindex="0"`). On open: focus moves to the
  first item (or last on `↑`-open). On close (Escape / select / outside-click):
  focus restores to the trigger — `<Popover>` owns focus-restore.
- **Keyboard map (summary):**
  - Trigger: `Enter` / `Space` / `↓` open + focus first; `↑` open + focus last.
  - Menu open: `↑` / `↓` navigate; `Home` / `End` first / last; `Enter` / `Space`
    activate + close; `Escape` close; `Tab` / `Shift+Tab` close + move out.
  - Submenu: `→` open + focus first child; `←` close + return to parent.
- **Disabled (whole control):** native `<button disabled>` on the trigger removes it
  from the tab order; no `aria-disabled` needed (native `disabled` is preferred for
  interactive controls per ADR-0017).
- **Disabled (per item):** `MenuItem.disabled = true` → `aria-disabled="true"` on
  that `menuitem`; the row remains focusable but non-interactive; keyboard nav skips
  it.
- **Color-only (ADR-0019):** destructive items must not rely on red alone — label
  text and position also carry the meaning. The `-ic` increased-contrast palette is
  automatic via the token cascade (`data-glass-contrast`); the component never
  hand-names an `-ic` colour (ADR-0024).
- **Focus ring:** WCAG 2.2 SC 2.4.13 two-stop `box-shadow` on `:focus-visible`:
  2px halo of `--lq-color-bg-primary` immediately around the element, then 2px ring
  of `--lq-color-accent` outside it. Panel rows use the same ring.
- **Contrast:** Apple HIG system-colour pairings; e2e axe gate downgrades
  `color-contrast` to a warning per ADR-0005 (`runAxeWithHigPolicy`).

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, no absolute units (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`) in
component source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute
selectors in the component CSS; inline `style` is forbidden except for
`<Popover.Content>` / `GlassPrimitive` engine custom-prop carve-outs.

- **Trigger label (default style, untinted):** `--lq-color-accent` (system blue).
  Source: `refs/sim/menu/light/overview.png` (blue "Actions"/"Edit"/"File" labels).
- **Trigger label (disabled):** `--lq-color-fg-secondary` (muted gray).
  Source: `refs/sim/menu/{light,dark}/disabled--rest.png`.
- **Button-style trigger glass:** `GlassPrimitive material="regular"`;
  `--lq-radius-pill` (capsule corner); the engine owns `--lq-glass-*` internally —
  Menu never references `--lq-glass-*` directly.
- **Button-style trailing chevron:** `aria-hidden`; sized `--lq-font-size-caption1`;
  coloured `--lq-color-accent`.
- **Open panel (glass):** `<Popover.Content material="frosted">`; the four-layer
  `--lq-glass-*` surface is engine-owned; Menu never references `--lq-glass-*`
  directly. Corner radius `--lq-radius-14`; drop shadow `--lq-shadow-ambient-3`.
  Source: `refs/sim/menu/light/basic--open.png` (light frost panel),
  `refs/sim/menu/dark/basic--open.png` (dark frost panel).
- **Panel item text (default):** `light-dark(var(--lq-color-label-primary-light),
  var(--lq-color-label-primary-dark))`.
  Source: `refs/sim/menu/light/basic--open.png` (dark-on-light).
- **Section header text:** `light-dark(var(--lq-color-label-secondary-light),
  var(--lq-color-label-secondary-dark))` (caption-gray).
  Source: `refs/sim/menu/light/icons-sections-roles--open.png` ("Edit" header).
- **Section divider / separator:** `--lq-color-separator`.
  Source: hairline above "Delete" in `refs/sim/menu/light/icons-sections-roles--open.png`.
- **Destructive item text and icon:** `--lq-color-action-destructive` (system red),
  scheme-stable (red in both schemes).
  Source: `refs/sim/menu/light/icons-sections-roles--open.png` + dark variant.
- **Submenu chevrons:** `aria-hidden`; sized `--lq-font-size-caption1`;
  colour follows item text (`--lq-color-label-primary-*`).
  Source: trailing `›` on "Open Recent" in `refs/sim/menu/light/nested-submenu--open.png`.
- **`--lq-menu-pad`:** the single component-local padding token feeding BOTH block
  and inline axes of the button-style trigger (ADR-0026 `padding_symmetry`).
  Composed from `--lq-space-*`.
- **`--lq-menu-pad-sm`:** the small-size variant of `--lq-menu-pad` for
  `size="small"` button-style triggers. Composed from `--lq-space-*`.
- **Panel row padding:** `--lq-menu-item-pad` feeds both axes of each `menuitem`
  row (ADR-0026). Composed from `--lq-space-*`.
- **Trigger geometry (button style):** `--lq-menu-pad` / `--lq-menu-pad-sm`
  (padding both axes); `--lq-radius-pill` (capsule corner); `--lq-hit-target-touch`
  (44pt coarse-pointer clamp).
- **`-ic` increased contrast** (ADR-0019/ADR-0024): handled by the token cascade;
  the component never hand-names an `-ic` colour.

The only glass in the component is the open panel's `<Popover.Content>` (both
styles) and the button-style trigger's `GlassPrimitive`. Any token gap is closed by
adding a semantic token to `@liquidify/tokens` and amending this section — never by
inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base; iOS/iPadOS override with 44pt touch
targets and the frosted-glass popover as the default presentation. Both light and
dark schemes are required.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a `size` prop. The matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Platform-specific notes:
- **iOS/iPadOS:** 44pt touch targets on trigger and each panel row. The panel
  presents as a contextual floating overlay anchored near the trigger. Submenu
  drill-in is in-place (iOS render truth: same glass surface, header row +
  collapse chevron, as in `refs/sim/menu/light/nested-submenu--expanded.png`).
  The web a11y contract follows the APG side-opening pattern
  (`ArrowRight` / `ArrowLeft`) for keyboard users; visual drill-in is a
  platform-layer concern (see Out of scope). HIG source:
  [iOS 26 Menus](https://developer.apple.com/design/human-interface-guidelines/menus).
- **macOS:** The default `style="menu"` with plain text trigger is the primary
  macOS form (pull-down button / contextual menu). The `style="button"` pill
  trigger maps to a toolbar-style button menu. HIG sources:
  [macOS 26 Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
  and [macOS 26 Pull-down Buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons).
- **iPadOS:** same behaviour as iOS; panel positions relative to the trigger's
  layout position in the viewport.

Initial Playwright coverage captures the default `style="menu"` variant (closed/
rest, light + dark) across the five viewports on Chromium per scheme; variant ×
style × state × platform parametrisation is a v0.1 follow-up (LQ-tbd), consistent
with Toggle / Slider / PopUpButton.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   `style="menu"` variant (closed/rest, light + dark) is captured on Chromium
   across the 5 viewport widths as full-viewport screenshots with
   `maxDiffPixelRatio` ≤ 0.005. Full (style × size × state × platform) matrix
   coverage is the v0.1 follow-up (LQ-tbd).
4. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`, `viewport_matrix.py`,
   `controlled_props.py`, `shared_props_base.py`, `material_presentational_only.py`,
   `size_sized_controls_only.py`, `restricted_colors.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
   `mutation_probe.py` all green (`MenuProps extends SizedControlProps`; declares
   no `material`/`perf`; glass is on `<Popover.Content>` and the button-style
   `GlassPrimitive` trigger only; no `tint` prop in v1).
7. The shared `<Popover>` primitive (`src/overlay/overlay.tsx`) is reused for both
   styles — no per-component overlay is invented (ADR-0016).
8. Disabled state: `disabled` prop prevents panel from opening; confirmed by a11y
   tree post-tap showing no `role="menu"` element (mirrors sim §5
   `refs/sim/menu/{light,dark}/disabled--rest.png`).
9. The `MenuItem.role="destructive"` renders red in both light and dark schemes
   (scheme-stable); a non-colour cue (label text) also carries the meaning
   (ADR-0019).

## Out of scope

- **Tintable trigger** (`tint?: LiquidColor`, ADR-0024) — no `TintSweep` in the
  demo; triggers use system accent blue only. Tint axis is deferred; when adopted
  it would extend `TintableControlProps` and recolour the trigger label/icon only
  (the panel stays neutral).
- **`primaryAction` split-button form** — `MenuDemo.swift` ships no
  `Menu(primaryAction:)` example; the split-button form is owned by
  `PopUpButton variant="split"`.
- **`mini`, `large`, `xlarge` sizes** — only `small` and `regular` have
  authenticated reference frames (`SizeSweep(only:…)`); the three remaining
  `SIZE_SCALE` levels are deferred.
- **`.menuStyle(.borderlessButton)`** — not exercised in the demo.
- **iOS in-place submenu drill-in as a visual transition** — the iOS render shows
  same-surface content replacement; the APG web a11y contract uses side-opening
  semantics. The visual transition strategy (animate content swap vs. side-opening
  panel) is a render↔platform divergence deferred to the implementation phase
  (ADR-0027 / ADR-0005).
- **Typeahead** — first-character-match focus movement is an optional APG
  enhancement; not required for v1 green.
- **`.menuOrder`, `.menuActionDismissBehavior`, `.menuIndicator`** — not exercised;
  deferred.
- **Multi-level submenus beyond one level deep** — the demo shows one level of
  nesting; deeper nesting is not authenticated and deferred.
- **`asChild` / Slot composition** — omitted; the control has fixed internal
  elements (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011); the panel glass is the engine's
  `useGlass`, no custom shader.
- **Real icon set** — `icon?: ReactNode` on the trigger and `MenuItem.icon` accept
  any `ReactNode`; consumers pass the LQ-710 `<Icon>` or any node. A glyph
  registry is a follow-up.

---

**Spec sign-off:** pending human review · LQ-NNN
