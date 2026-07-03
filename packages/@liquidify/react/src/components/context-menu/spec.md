# ContextMenu

An anchored, scrim-backed action menu rendering Apple's Liquid Glass material
via the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `.contextMenu` / UIKit
`UIContextMenuInteraction`.

## Purpose

An **invisible wrapper** around arbitrary `children` (the "source"). A
long-press, right-click, or keyboard press lifts and slightly scales the
source, dims the rest of the page behind a full-screen scrim, and blooms a
glass menu of role-coded action rows anchored to the source. An optional
`preview` render-prop swaps the lifted source with a floating preview while the
menu is open. Tapping an item, tapping outside/the scrim, or pressing `Escape`
closes the menu and returns the source to rest. It is the presentational
counterpart to the shared `Popup` primitive it composes — Popup owns the
portal, anchoring, dismissal, and ARIA linkage; ContextMenu adds the scrim, the
long-press/right-click/keyboard trigger, the source lift, and the `preview`
swap that Popup's plain click-toggle triggers do not provide.

Unlike `ActionSheet` — the other Popup-composing menu, opened by a click and
carrying no scrim — ContextMenu is always scrim-backed (the iOS-authentic dim
behind the lifted source) and is opened by a hold/right-click/keyboard gesture
rather than a click. Both share the same row primitive so their menus render
identically.

ContextMenu is a **presentational surface** (`ContextMenuProps extends
PresentationalProps`, ADR-0023): the consumer may choose the panel's glass
`material` (default `frosted`, matching Alert/ActionSheet).

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726) plus an
Overlay-style full-screen scrim for the dim:

- `.lq-context-menu-scrim` — a full-screen dim layer behind the lifted source
  and the menu (reuses Overlay's scrim treatment/tokens). Rendered into the
  same portal as the Popup content. A pointer-down on the scrim dismisses.
- The **source** — `children`, wrapped invisibly via `<Popup.Trigger asChild>`
  and wired with the `useLongPress` hook (long-press / `contextmenu` /
  keyboard) instead of Popup's default click toggle. While armed or open the
  source is lifted (`data-state="armed" | "open"`) and scaled via
  `--lq-context-menu-lift-scale`; while open it sits above the scrim.
- The **preview** (optional) — when `preview` is supplied, the lifted source
  cross-fades to `preview()`, floating above the menu in the same anchored
  position; on close it cross-fades back to the source.
- `<Popup.Content role="menu">` is the portalled glass panel
  (`.lq-context-menu-panel`), anchored to the source edge, no caret. It carries
  the same tonal-pill row look as ActionSheet. Inside it:
  - `.lq-context-menu-items` — the vertical list of `MenuRow` items
    (`role="menuitem"`), the new shared `src/shared/menu-row.tsx` primitive
    (extracted from ActionSheet's inline row) — leading icon slot + `Text`
    label, `data-role` for colour, disabled handling, roving-focus wiring.
    The primitive matches ActionSheet's row DOM/token shape so the menus read
    as one family; migrating ActionSheet itself onto the primitive is a
    deferred follow-up (ActionSheet keeps its inline rows for now).

Glass lives on the menu panel only (Popup's rule, mirroring Toggle's "glass on
the moving element only") — never on the scrim and never on the lifted source
or the preview.

## Variants

ContextMenu has no visual `variant` axis; its shape is driven by **content** —
the `items` list, whether `preview` is supplied, and each item's `role`. The
orthogonal axes are the item `role` (`default · destructive`), the `placement`
(which edge of the source the panel sits, forwarded to Popup), and the
inherited glass `material`.

### SwiftUI → React prop map

| SwiftUI `.contextMenu` | React `<ContextMenu>` | Notes |
|-------------------------|------------------------|-------|
| (the modified view) | `children: ReactNode` | the source, wrapped invisibly via `Popup.Trigger asChild` |
| `menuItems: () -> View` (Buttons) | `items: ContextMenuItem[]` | `{ label, icon?, role?, onPress?, disabled? }`; activation runs `onPress` then closes |
| `Button`'s `Label(_:systemImage:)` | `icon?: ReactNode` | leading icon slot per item |
| `Button(role: .destructive)` | `role: "destructive"` | red label + icon (`--lq-color-action-destructive`) |
| `preview: () -> Preview` | `preview?: () => ReactNode` | render-prop; when present, replaces the lifted source while open |
| (long-press gesture, implicit) | (built in — long-press / right-click / keyboard) | no gesture prop; `useLongPress` wires all three trigger paths |
| `isPresented`-equivalent (implicit) | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Popup` |
| (menu anchor side) | `placement?: PopupPlacement` | default `"bottom"`; forwarded to `Popup` — the panel sits on that source edge (no caret) |
| (presentation chrome) | `material?` / `perf?` / `className?` | `PresentationalProps` (ADR-0023) — the panel's glass surface (default `frosted`) |

## States

| State | Behaviour |
|---|---|
| `closed` | Only the (invisible) source wrapper is rendered at rest scale; `Popup.Content` and the scrim return `null`. Trigger `aria-expanded="false"`. |
| `armed` | A long-press hold is in progress (past the initial pointer-down, before the ~500ms threshold) or the `contextmenu`/keyboard activation is mid-flight: the source scales `1 → ~1.05` (`data-state="armed"`). Pointer movement past the deadzone cancels back to `closed` without opening. |
| `open` | The scrim fades in; the menu blooms from the source edge (Popup keyframes); the lifted source (or, if `preview` is supplied, the cross-faded `preview()`) sits above the scrim. `aria-expanded="true"`, `aria-controls` links the panel. |
| `item-press` | An item is activated → its `onPress` runs, then the menu closes (`onOpenChange(false)`). |
| `item-disabled` | An item with `disabled: true` is `aria-disabled` + `data-disabled` — dimmed (`--lq-opacity-muted`), skipped by roving focus, and not activatable (click is guarded), but stays in the menu so a screen reader can discover it. |
| `dismissed` | A scrim/outside pointer-down or `Escape` closes (Popup + scrim), firing `onOpenChange(false)`; the source (or preview) retracts to rest scale; focus returns to the source on `Escape`. |

Transition matrix: `closed → armed` (pointer-down starts a long-press hold, or
a `contextmenu`/keyboard activation begins); `armed → closed` (pointer moves
past the deadzone, or the hold/activation is released before opening);
`armed → open` (the ~500ms hold elapses, the `contextmenu` event fires, or the
keyboard activation completes); `closed → open` directly for the `open` prop
set programmatically; `open → closed` via (a) any item press, (b) `Escape`,
(c) scrim tap, (d) outside tap. Every path to `closed` fires
`onOpenChange(false)`. State is derived from the resolved `open` value
(controlled or internal seed) plus the internal `armed` flag from
`useLongPress`, forwarded to Popup as controlled.

## Sizes

**Not sizable.** `ContextMenuProps extends PresentationalProps` (ADR-0023) —
there is no `size` axis; the panel sizes to its content (a fixed min-width so
short labels still read as a menu). On coarse pointers each item's hit target
clamps up to `--lq-hit-target-touch` (44pt).

## Interaction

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
  - **Keyboard** — `Enter`, `Space`, or the `ContextMenu` key while the source
    is focused opens immediately.
- **Press-arm**: while a long-press hold or a keyboard/right-click activation
  is in flight, the source scales `1 → ~1.05` (spring,
  `--lq-context-menu-lift-scale`) so the user sees the interaction register
  before the menu appears.
- **Item press** (pointer or keyboard) → runs the item's `onPress`, then
  closes.
- **Keyboard** (via Popup + roving focus): `ArrowUp`/`ArrowDown` move focus
  between items, `Home`/`End` jump to the first/last enabled item, `Escape`
  dismisses and returns focus to the source.
- **Pointer:** a pointer-down on the scrim or outside the panel dismisses; a
  tap inside the panel (on a row) does not (it activates the row instead).
- **Motion:** on open the scrim fades in and the menu blooms out of the source
  edge — a single-axis scale + fade along the `placement` direction (Popup's
  `lq-popup-bloom-in`); if `preview` is supplied the scaled source cross-fades
  to `preview()` at the same moment. On close the reverse: the menu retracts
  (`lq-popup-bloom-out`), the scrim fades away, and the preview (if any)
  cross-fades back to the source before it settles to rest scale.
  `prefers-reduced-motion: reduce` collapses all of the above — no press-arm
  scale, no bloom, no cross-fade — to an instant show/hide.

## Accessibility

- **WAI-ARIA menu / menu-button** (via Popup): the source advertises
  `aria-haspopup="menu"` + `aria-expanded`; the panel is `role="menu"` and each
  item is `role="menuitem"` (ADR-0017). The trigger is keyboard-openable
  (`Enter`/`Space`/`ContextMenu` key) so the interaction is never
  pointer-only.
- **Panel** accessible name is a supplied `aria-label` ("Context menu" by
  default) — ContextMenu carries no title.
- **Focus:** opening via keyboard moves focus to the first enabled item;
  roving `ArrowUp`/`ArrowDown`/`Home`/`End` focus (the shared `menu-row`
  wiring, lifted from ActionSheet). `Escape` and item activation both return
  focus to the source.
- **Roles:** the `destructive` item is colour-coded red AND carries a
  destructive icon/label (text), so the role is never conveyed by colour alone
  (ADR-0019).
- **Color-only:** destructive is distinguished by its label, not only its red
  colour. The `-ic` increased-contrast palette is automatic via the token
  cascade; the component references only base tokens.
- **Scrim:** marked `aria-hidden="true"` — it is a visual dim only, never part
  of the accessibility tree.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
px or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors, not inline `style`.

- **Panel:** glass surface via Popup's `GlassPrimitive` (engine-owned
  `--lq-glass-*`); `--lq-context-menu-min-width` (content floor),
  `--lq-radius-22` (panel corner, matching ActionSheet/Modal), `--lq-space-8`
  (panel inset), `--lq-shadow-presentational` (elevation).
- **Scrim:** reuses Overlay's scrim tokens verbatim — `--lq-overlay-scrim`
  (the `color-mix` dim colour), `--lq-overlay-scrim-opacity`
  (`--lq-opacity-muted`) — no new scrim tokens are introduced.
- **Source lift:** `--lq-context-menu-lift-scale` (the armed/open press-scale,
  `~1.05`), `--lq-context-menu-press-duration` (the long-press hold threshold,
  `~500ms`).
- **Item row (menu-row primitive):** reuses ActionSheet's row tokens verbatim
  — `--lq-action-sheet-control-fill` (tonal fill), `--lq-radius-pill` corner,
  `--lq-space-12` block / `--lq-space-20` inline padding, `--lq-space-8` row
  gap, hover `--lq-motion-hover-scale`. Icon slot sizes to `--lq-icon-size-sm`
  with `--lq-space-8` trailing gap to the label. Label `Text variant="body"`
  `weight="regular"` `color="inherit"`; per `data-role`: `default` →
  `--lq-color-label-primary-*`, `destructive` →
  `--lq-color-action-destructive` (applied to both label and icon).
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
are required). The panel and the scrim invert per scheme via the engine's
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
7. The scrim is present whenever the menu is open, is `aria-hidden`, and a
   pointer-down on it closes the menu and fires `onOpenChange(false)`.
8. When `preview` is supplied, the source is replaced by `preview()` while
   open and reverts to the source on close; when omitted, the (scaled) source
   itself remains visible above the scrim.
9. `src/shared/menu-row.tsx` is a shared primitive consumed by `ContextMenu`,
   is not exported from the package barrel, and renders the same DOM/ARIA shape
   as ActionSheet's rows (`role="menuitem"`, `data-role`, roving-focus
   attributes). Migrating ActionSheet onto it is deferred (out of scope).

## Out of scope

- **Nested submenus** — a flat item list only; nested menus are a future Menu.
- **Multi-select** — item activation always closes the menu; no persistent
  checkmark/multi-select state.
- **Drag-reorder** — the `items` list is static; no drag-to-reorder affordance.
- **Arbitrary per-item tint** — items use the `default`/`destructive` role
  palette only; custom per-item colour is explicitly declined (mirrors
  ActionSheet/Alert).
- **Refactoring ActionSheet onto the shared `menu-row`** — deferred; ActionSheet
  keeps its inline rows. The primitive matches ActionSheet's row shape so the
  migration is mechanical when it happens.
- **Exact iOS platter re-centering geometry** — v1 anchors the `preview` to
  the source rect and places the menu adjacent (Popup placement); the iOS
  behaviour of re-centering both preview and menu over the dimmed source is a
  later refinement if the (currently unavailable) simulator grade demands it.

---

**Spec sign-off:** pending human review · 2026-07-03 · LQ-721
