# ContextMenu

An anchored action menu rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `.contextMenu` / UIKit `UIContextMenuInteraction`.

## Purpose

An **invisible wrapper** around arbitrary `children` (the "source"). A
long-press, right-click, or keyboard press lifts and slightly scales the source
and blooms a glass menu of role-coded action rows anchored to it. An optional
`preview` render-prop swaps the lifted source with a floating preview while the
menu is open. Tapping an item, tapping outside, or pressing `Escape` closes the
menu and returns the source to rest. It is the presentational counterpart to the
shared `Popup` primitive it composes — Popup owns the portal, anchoring,
dismissal, and ARIA linkage; ContextMenu adds the long-press/right-click/keyboard
trigger, the source lift, and the `preview` swap that Popup's plain click-toggle
triggers do not provide.

Unlike `ActionSheet` — the other Popup-composing menu, opened by a click —
ContextMenu is opened by a hold/right-click/keyboard gesture. **Neither carries a
scrim**: the page stays visible and dismissal is an outside tap / `Escape`
(Popup's machinery). ContextMenu renders its rows through the shared `MenuRow`
primitive that also renders Picker's `menu` option, so every menu in the library
is one surface.

ContextMenu is a **presentational surface** (`ContextMenuProps extends
PresentationalProps`, ADR-0023): the consumer may choose the panel's glass
`material` (inherits `Material.default`, falling back to `regular`).

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726) — no scrim,
no separate portal of its own. The `children` role is **`trigger`** — the
instrumented source; `items` carries the menu's rows.

- The **source** — `children`, wrapped invisibly via `<Popup.Trigger asChild>`
  and wired with the `useLongPress` hook (long-press / `contextmenu` /
  keyboard) instead of Popup's default click toggle, rendered on the
  always-attached **source host** `.lq-context-menu-source` (the invisible
  `<div>` wrapper, the component's forwarded-`ref` target). While armed or open
  the source is lifted (`data-state="armed" | "open"`) and scaled via
  `--lq-context-menu-lift-scale`.
- The **items** — `items: ContextMenuItem[]` where each item carries a stable
  consumer-supplied `id` (§16.6); the rows key on `id` (never on role+label),
  so duplicate labels are permitted and a duplicate `id` is a dev-mode error
  (first occurrence wins). The roving cursor tracks the active row by `id`, so a
  removal / disable / reorder re-resolves focus to a valid enabled row.
- The **preview** (optional) — when `preview` is supplied, the lifted source
  cross-fades to `preview()`, floating in the same anchored position; on close
  it cross-fades back to the source.
- `<Popup.Content role="menu">` is the portalled glass panel
  (`.lq-context-menu-panel`), anchored to the source edge. The panel
  and its rows match **Picker's menu** (`.lq-picker-listbox` / `.lq-picker-option`,
  LQ-716) — a flush, overflow-clipped `--lq-radius-14` glass box of flat rows —
  so a ContextMenu and a Picker menu read as one surface. Inside it:
  - `.lq-context-menu-items` — the vertical list of `MenuRow` items
    (`role="menuitem"`), the shared `src/shared/menu-row.tsx` primitive —
    a `<div>` (not a `<button>`: a native button's UA chrome reads as a raised
    "3D" pill) carrying a reserved leading slot + a `TextLabel`, `data-role` for
    colour, disabled handling, and the roving-focus attrs the caller drives.
    **The same `MenuRow` renders Picker's `menu` option** (`ariaRole="option"`
    with a checkmark in the leading slot); ContextMenu passes `ariaRole="menuitem"`
    with an optional leading icon and a `destructive` colour. Migrating
    ActionSheet's own inline rows onto it is a deferred follow-up.

Glass lives on the menu panel only (Popup's rule, mirroring Toggle's "glass on
the moving element only") — never on the lifted source or the preview.

## Variants

ContextMenu has no visual `variant` axis; its shape is driven by **content** —
the `items` list, whether `preview` is supplied, and each item's `role`. The
orthogonal axes are the item `role` (`default · destructive`), the `placement`
(which edge of the source the panel sits, forwarded to Popup), and the
inherited glass `material`.

### SwiftUI → React prop map

| SwiftUI `.contextMenu` | React `<ContextMenu>` | Notes |
|-------------------------|------------------------|-------|
| (the modified view) | `children: ReactNode` | The content that opens the menu on context click or long press. |
| `menuItems: () -> View` (Buttons) | `items: ContextMenuItem[]` | `{ id, label, icon?, role?, onClick?, disabled? }`; each row carries a required stable `id` (§16.6 — rows key on `id`, duplicate `id` is a dev error); activation runs `onClick` then closes unless the event is cancelled |
| `.tag(_:)` / `id` (collection identity) | `id: string` (required, per item) | consumer-supplied stable identity; the roving cursor + reconciliation key on it |
| `Button`'s `Label(_:systemImage:)` | `icon?: ReactNode` | leading icon slot per item |
| `Button(role: .destructive)` | `role: "destructive"` | red label + icon (`--lq-color-action-destructive`) |
| `preview: () -> Preview` | `preview?: () => ReactNode` | render-prop; when present, replaces the lifted source while open |
| (long-press gesture, implicit) | (built in — long-press / right-click / keyboard) | no gesture prop; `useLongPress` wires all three trigger paths |
| `isPresented`-equivalent (implicit) | `open` / `defaultOpen` / `onOpenChange` | Use open for controlled visibility, or defaultOpen to set the initial visibility. onOpenChange reports visibility changes. |
| (menu anchor side) | `placement?: ContextMenuPlacement` | Selects the side of the source where the menu appears. Defaults to `"bottom"`. |
| (presentation chrome) | `material?` / `perf?` / `className?` | `PresentationalProps` (ADR-0023) — the panel's glass surface (inherits `Material.default`, falling back to `regular`); the base is tint-free (P0.B6 — **no `tint` prop**; `tint=` type-rejects; items take the role palette) |
| (menu accessible name) | `aria-label?: string` | Supplies the accessible name of the menu. |
| (per-instance typography) | `labelProps?: LabelProps` | charter §2 seam — `Pick<TextProps, "variant"\|"weight"\|"color"\|"tint"\|"tracking"\|"transform"\|"italic"\|"lineHeight"\|"wrap">` spread last into every item's `TextLabel` (ADR-0028), applied uniformly over all rows (rule 4) |
| (no SwiftUI analogue) | `ref?` | forwarded to the **source host** `.lq-context-menu-source` (the invisible wrapper), typed `Ref<HTMLDivElement>`, always attached (open or closed) — charter §4 (concrete element, semantic-root policy) |

## States

| State | Behaviour |
|---|---|
| `closed` | Only the (invisible) source wrapper is rendered at rest scale; `Popup.Content` returns `null`. The named source group has no panel relationship while closed. |
| `armed` | A long-press hold is in progress (past the initial pointer-down, before the ~500ms threshold) or the `contextmenu`/keyboard activation is mid-flight: the source scales `1 → ~1.05` (`data-state="armed"`). Pointer movement past the deadzone cancels back to `closed` without opening. |
| `open` | The menu blooms from the source edge (Popup keyframes); the lifted source (or, if `preview` is supplied, the cross-faded `preview()`) sits at the anchor. The page stays visible (no scrim). `aria-controls` links the named source group to the panel. |
| `item-press` | An item is activated → its `onClick` runs, then the menu closes (`onOpenChange(false)`). |
| `item-disabled` | An item with `disabled: true` is `aria-disabled` + `data-disabled` — dimmed (`--lq-opacity-muted`), skipped by roving focus, and not activatable (click is guarded), but stays in the menu so a screen reader can discover it. |
| `dismissed` | An outside pointer-down or `Escape` closes (Popup's machinery), firing `onOpenChange(false)`; the source (or preview) retracts to rest scale; focus returns to the source on `Escape`. |

Transition matrix: `closed → armed` (pointer-down starts a long-press hold, or
a `contextmenu`/keyboard activation begins); `armed → closed` (pointer moves
past the deadzone, or the hold/activation is released before opening);
`armed → open` (the ~500ms hold elapses, the `contextmenu` event fires, or the
keyboard activation completes); `closed → open` directly for the `open` prop
set programmatically; `open → closed` via (a) any item press, (b) `Escape`,
(c) outside tap. Every path to `closed` fires
`onOpenChange(false)`. State is derived from the resolved `open` value
(controlled or internal seed) plus the internal `armed` flag from
`useLongPress`, forwarded to Popup as controlled.

## Sizes

**Not sizable.** `ContextMenuProps extends PresentationalProps` (ADR-0023) —
there is no `size` axis; the panel sizes to its content (a fixed min-width so
short labels still read as a menu). On coarse pointers each item's hit target
clamps up to `--lq-hit-target-touch` (44pt).

## Interaction

Action callbacks receive `React.MouseEvent<HTMLDivElement>` through `onClick`.
Calling `event.preventDefault()` cancels automatic dismissal. Returned promises
are not awaited. Disabled actions invoke no callback.

- **Controlled: no** value axis — ContextMenu is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015): `open` (controlled), `defaultOpen` (uncontrolled seed, default
  `false`), `onOpenChange(next)`, forwarded to Popup as controlled.
  `onOpenChange` always fires with the next boolean.
- **Open gestures** (`useLongPress`, `src/shared/long-press.tsx`), any of:
  - **Long-press** — a pointer-hold of ~500ms (`--lq-context-menu-press-duration`)
    on the source; movement past a deadzone before the threshold cancels the
    hold without opening.
  - **Right-click** — the native `contextmenu` event; `preventDefault`'s the
    native browser menu and opens immediately (no hold).
  - **Keyboard** — `Enter` or `Space` on the focused source host opens
    immediately. Nested inputs, textareas, editable content, buttons and links
    keep their native editing/activation keys. The explicit `ContextMenu` key
    may also open from a descendant unless its handler prevents the event.
    Repeated, already-prevented and IME-composition key events do not open.
- **Press-arm**: while a long-press hold or a keyboard/right-click activation
  is in flight, the source scales `1 → ~1.05` (spring,
  `--lq-context-menu-lift-scale`) so the user sees the interaction register
  before the menu appears.
- **Item press** (pointer or keyboard) → runs the item's `onClick`, then
  closes.
- **Keyboard** (via Popup + roving focus): `ArrowUp`/`ArrowDown` move focus
  between items, `Home`/`End` jump to the first/last enabled item, `Escape`
  dismisses and returns focus to the source.
- **Pointer:** a pointer-down outside the panel + source dismisses (Popup's
  document listener); a tap inside the panel (on a row) does not (it activates
  the row instead).
- **Motion:** on open the menu blooms out of the source edge — a single-axis
  scale + fade along the `placement` direction (Popup's `lq-popup-bloom-in`);
  if `preview` is supplied the scaled source cross-fades to `preview()` at the
  same moment. On close the reverse: the menu retracts (`lq-popup-bloom-out`)
  and the preview (if any) cross-fades back to the source before it settles to
  rest scale. `prefers-reduced-motion: reduce` collapses all of the above — no
  press-arm scale, no bloom, no cross-fade — to an instant show/hide.

## Accessibility


### Consumer-owned text contract
The source and menu require consumer aria-label or aria-labelledby. There is no default name.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **WAI-ARIA menu / menu-button** (via Popup): the source advertises
  a named `role="group"` with an open-panel `aria-controls` relationship; the panel is `role="menu"` and each
  item is `role="menuitem"` (ADR-0017). The trigger is keyboard-openable
  (`Enter`/`Space`/`ContextMenu` key) so the interaction is never
  pointer-only.
- **Panel** accessible name is the `aria-label` prop, defaulting to "Context
  menu" — ContextMenu carries no title. The prop is forwarded to
  `Popup.Content` so a consumer can name the menu for its context.
- **Focus:** opening moves focus to the first enabled item — via keyboard AND
  via a programmatic controlled open (`open={true}`), not only `defaultOpen`;
  roving `ArrowUp`/`ArrowDown`/`Home`/`End` focus (ContextMenu's own model,
  driven through the shared `MenuRow` roving attrs). `Escape` and item
  activation both return focus to the source.
- **Roles:** the `destructive` item is colour-coded red AND carries a
  destructive icon/label (text), so the role is never conveyed by colour alone
  (ADR-0019).
- **Color-only:** destructive is distinguished by its label, not only its red
  colour. The `-ic` increased-contrast palette is automatic via the token
  cascade; the component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors, not inline `style`.

- **Panel:** glass surface via Popup's `GlassPrimitive` (engine-owned
  `--lq-glass-*`); `--lq-context-menu-min-width` (content floor, `space-48 × 3`
  matching Picker's listbox), `--lq-radius-14` (panel corner, matching Picker's
  listbox), zero inset + `overflow: hidden` so rows sit flush and their hover
  fills clip to the panel edge (exactly like Picker), `--lq-shadow-presentational`
  (elevation, from `.lq-popup-content`).
- **Source lift:** `--lq-context-menu-lift-scale` (the armed/open press-scale,
  `~1.05`), `--lq-context-menu-press-duration` (the long-press hold threshold,
  `~500ms`), both scoped to `.lq-context-menu-source`.
- **Item row (`MenuRow` primitive):** IS Picker's option element + styling
  verbatim (`.lq-picker-option`) — a flat `--lq-radius-8` row (no tonal fill),
  `--lq-space-12` block + inline padding, `--lq-space-8` row gap, and an
  **instant** hover fill (no transition) that is an 8% wash of the row's own
  label colour (`color-mix(... light-dark(label-primary) 8%, transparent)`,
  identical to `.lq-picker-option:hover`) — NOT ActionSheet's tonal-pill scale.
  Keyboard focus ring `--lq-space-2` accent outline. Reserved leading slot
  (`.lq-menu-row-leading`, `--lq-space-20`, icon sized to `--lq-font-size-body`)
  with the `--lq-space-8` option gap to the label. Label via `TextLabel`
  `variant="body"` `color="inherit"` (per-instance `labelProps` override,
  ADR-0028); per `data-role`: `default` → `--lq-color-label-primary-*`,
  `destructive` → `--lq-color-action-destructive` (applied to both label and icon).
- **Anchoring + motion:** Popup's tokens (`--lq-popup-*`, `--lq-duration-*`,
  `--lq-easing-*`); per-placement `--lq-popup-bloom-scale` drives the
  single-axis bloom; the preview cross-fade shares `--lq-duration-quick` /
  `--lq-easing-standard`.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling and the component
  does nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and
applied through Popup's `GlassPrimitive`; ContextMenu never references glass
tokens directly. Any token gap is closed by adding a semantic token to
`@liquidify/tokens` and amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt
touch clamp on the item rows is the iOS override; both light and dark schemes
are required). The panel inverts per scheme via the engine's
`light-dark()` tokens. On coarse pointers (iOS/iPadOS) the primary open
gesture is the long-press; on fine pointers (macOS) it is right-click, with
long-press and keyboard available on both.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop. The menu renders anchored
to its source inside each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage opens the basic item list (light + dark) on
Chromium across the five viewport widths, plus a `preview`-supplied and a
`destructive`-item capture; device-emulated `ios`/`ipados` projects are a v0.1
follow-up, consistent with Toggle.

### Stories

- **Basic menu** — a short `items` list, no `preview`, default placement.
- **With preview** — `preview` supplied; the source cross-fades to the preview
  while open.
- **Destructive item** — an `items` entry with `role="destructive"`.
- **Disabled item** — an `items` entry with `disabled: true`.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the basic item list (light +
   dark) is captured on Chromium across the 5 viewport widths, plus the
   with-preview and destructive-item stories.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `material_presentational_only`, `no_raw_css_units`, `token_refs_exist`,
   `css_namespaced`, `tsdoc_presence`, and `mutation_probe` are all green.
6. Long-press (~500ms hold with movement-cancel), `contextmenu` (right-click),
   and keyboard (`Enter`/`Space`/`ContextMenu` key) each independently open the
   menu; a hold cancelled by movement past the deadzone does not open it.
7. No scrim renders while the menu is open (the page stays visible); an outside
   pointer-down closes the menu and fires `onOpenChange(false)` (Popup's
   document listener).
8. When `preview` is supplied, the source is replaced by `preview()` while
   open and reverts to the source on close; when omitted, the (scaled) source
   itself remains visible.
9. `src/shared/menu-row.tsx` is a shared primitive consumed by **both
   `ContextMenu` (`ariaRole="menuitem"`) and Picker's `menu` option
   (`ariaRole="option"`)**, is not exported from the package barrel, and renders
   a `<div>` with `data-role` + roving-focus attributes. Migrating ActionSheet
   onto it is deferred (out of scope).
10. The forwarded `ref` reaches `.lq-context-menu-source` (the source host) and
    is a non-null `HTMLDivElement` **while the menu is closed** (charter §4);
    it is never the portalled panel.
11. Each item carries a required stable `id`; a **duplicate `id`** raises a
    dev-mode error (first occurrence wins in every build); duplicate labels are
    permitted. The active-row cursor reconciles by `id` on removal / disable /
    reorder to a valid enabled row.
12. `aria-label` names both the focusable source group and the menu (consumer-supplied name). The group references the open panel with `aria-controls` and carries no disclosure-only `aria-expanded` or `aria-haspopup`.
13. The source host renders **no `disabled` attribute** (invalid on a `<div>`;
    the shared Slot repair, P0.B4).
14. `--lq-context-menu-min-width` (the panel content floor) is defined and
    applied at `.lq-context-menu-panel` (`min-inline-size`).

15. A completed pointer hold consumes its following source click; short native clicks and keyboard/programmatic activation remain intact. Armed movement, release, cancellation and unmount are observed outside the source as well.
16. Real DOM focus follows the resolved active item identity even when its index stays unchanged, without reclaiming focus after intentional departure.
17. Tab/Shift+Tab and focus-out dismiss nonmodally without restoring the source; Escape retains restoration.
18. The invisible source is a named focusable group, preserving native descendants. The ref still reaches its always-attached div.
19. The body portal inherits the source's effective local RTL/LTR direction and updates while open; logical placement follows the same direction.
20. Explicit material and perf each override their provider. Omitted material inherits Material.default or falls back to regular. Omitted perf is high for Backdrop.type high and low otherwise.

## Out of scope

- **Nested submenus** — a flat item list only; nested menus are a future Menu.
- **Multi-select** — item activation closes unless its callback prevents the default; no persistent
  checkmark/multi-select state.
- **Drag-reorder** — the `items` list is static; no drag-to-reorder affordance.
- **Arbitrary per-item tint** — items use the `default`/`destructive` role
  palette only; custom per-item colour is explicitly declined (mirrors
  ActionSheet/Alert). The base carries **no `tint` prop** (P0.B6 — tint-free
  `PresentationalProps`); a `tint=` on `<ContextMenu>` is a compile-time type
  error, never accepted-and-ignored.
- **Refactoring ActionSheet onto the shared `menu-row`** — deferred; ActionSheet
  keeps its inline rows. The primitive matches ActionSheet's row shape so the
  migration is mechanical when it happens.
- **Full-screen scrim / dim backdrop** — ContextMenu is anchored and non-modal;
  the page stays visible behind the open menu (removed by design decision — the
  dim was cut in favour of a lighter, Picker-like anchored menu).
- **Exact iOS platter re-centering geometry** — v1 anchors the `preview` to
  the source rect and places the menu adjacent (Popup placement); the iOS
  behaviour of re-centering both preview and menu over the source is a later
  refinement if the (currently unavailable) simulator grade demands it.

---

**Spec sign-off:** pending human review · 2026-07-03 · LQ-721
