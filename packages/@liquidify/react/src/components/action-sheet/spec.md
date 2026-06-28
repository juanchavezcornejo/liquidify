# ActionSheet

An anchored action menu rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `.confirmationDialog(_:isPresented:titleVisibility:)`.

## Purpose

A short list of actions presented in a floating glass panel anchored to the
trigger that opened it, with a caret pointing back at that trigger — the iPad
`.confirmationDialog` form. Unlike `Alert` it has **no full-screen overlay**: the
page stays visible and the sheet dismisses on an outside tap, `Escape`, or any
action. It is the presentational counterpart to the shared `Popup` primitive it
composes — Popup owns the portal, anchoring, caret, dismissal, and ARIA linkage;
ActionSheet owns the optional header and the role-coded action rows.

ActionSheet is a **presentational surface** (`ActionSheetProps extends
PresentationalProps`, ADR-0023): the consumer may choose the panel's glass
`material`.

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726):

- `<Popup.Trigger asChild>` wraps the consumer's `trigger` element (e.g. a
  `<Button>`), wiring `aria-haspopup="menu"` / `aria-expanded` / `aria-controls`.
- `<Popup.Content role="menu" caret>` is the portalled glass panel
  (`.lq-action-sheet`) with a caret nub pointing at the trigger. Inside it,
  top to bottom:
  - `.lq-action-sheet-header` — shown only when `titleVisibility="visible"`; an
    optional `title` (`Text`, footnote, secondary) over an optional `message`
    (`Text`, caption, tertiary).
  - `.lq-action-sheet-actions` — the vertical list of `.lq-action-sheet-action`
    buttons (`role="menuitem"`), each carrying `data-role`.

Glass lives on the panel only (Popup's rule); the action rows are tonal. There
is no scrim — dismissal is outside-tap / `Escape` / action (Popup's machinery).

## Variants

ActionSheet has no visual `variant`; its shape is driven by **content** — the
`titleVisibility` (header shown or not) and the action list. The orthogonal axes
are the action `role` (`default · cancel · destructive`), the `placement`
(which side of the trigger the panel sits, forwarded to Popup), and the
inherited glass `material`.

### SwiftUI → React prop map

| SwiftUI `.confirmationDialog` | React `<ActionSheet>` | Notes |
|-------------------------------|-----------------------|-------|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Popup` |
| (the modified view) | `trigger: ReactNode` | the anchor element, merged via `Popup.Trigger asChild` |
| `titleKey` | `title?: string` | shown only when `titleVisibility="visible"` |
| `titleVisibility: Visibility` | `titleVisibility?: "automatic" \| "visible" \| "hidden"` | `visible` shows the header; `automatic`/`hidden` omit it |
| `message: () -> Text` | `message?: string` | secondary header line (with `title`) |
| `actions: () -> View` (Buttons) | `actions: ActionSheetAction[]` | `{ label, role?, onPress? }`; activation runs `onPress` then closes |
| `Button(role: .destructive)` | `role: "destructive"` | red label (`--lq-color-action-destructive`) |
| `Button(role: .cancel)` | `role: "cancel"` | bold label |
| (popover anchor side) | `placement?: "top" \| "bottom"` | forwarded to `Popup`; caret points at the trigger |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` — the panel's glass surface |

## States

| State          | Behaviour                                                       |
|----------------|----------------------------------------------------------------|
| `closed`       | Only the trigger is rendered; `Popup.Content` returns `null`. Trigger `aria-expanded="false"`. |
| `open`         | The anchored glass panel + caret are portalled above the trigger; `aria-expanded="true"`, `aria-controls` links the panel. |
| `action-press` | An action is activated → its `onPress` runs, then the sheet closes (`onOpenChange(false)`). |
| `action-disabled` | An action with `disabled: true` is `aria-disabled` + `data-disabled` — dimmed (`--lq-opacity-muted`), skipped by roving focus, and not activatable (click is guarded), but stays in the menu so a screen reader can discover it. |
| `dismissed`    | An outside tap or `Escape` closes (Popup), firing `onOpenChange(false)`; focus returns to the trigger on Escape. |

Transition matrix: `closed → open` (trigger click or `open` prop);
`open → closed` via (a) any action press, (b) `Escape`, (c) outside tap. Every
path fires `onOpenChange(false)`. State is derived from the resolved `open`
value (controlled or internal seed), forwarded to Popup as controlled.

## Sizes

**Not sizable.** `ActionSheetProps extends PresentationalProps` (ADR-0023) —
there is no `size` axis; the panel sizes to its content (a fixed min-width so
short labels still read as a menu). On coarse pointers each action's hit target
clamps up to `--lq-hit-target-touch` (44pt).

## Interaction

- **Controlled: no** value axis — ActionSheet is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015): `open` (controlled), `defaultOpen` (uncontrolled seed, default
  `false`), `onOpenChange(next)`, forwarded to Popup as controlled. `onOpenChange`
  always fires with the next boolean.
- **Trigger** click opens / toggles the sheet (Popup).
- **Action press** (pointer or keyboard) → runs the action's `onPress`, then
  closes.
- **Keyboard** (via Popup): `Escape` dismisses and returns focus to the trigger.
- **Pointer:** a tap outside the panel dismisses; a tap inside does not.
- **Motion:** the panel blooms from the anchor edge (Popup's `lq-popup-bloom`
  scale + fade). `prefers-reduced-motion: reduce` collapses it to an instant show.

## Accessibility

- **WAI-ARIA menu / menu-button** (via Popup): the trigger advertises
  `aria-haspopup="menu"` + `aria-expanded` + `aria-controls`; the panel is
  `role="menu"` and each action is `role="menuitem"` (ADR-0017).
- **Accessible name** of the panel is the `title` when present, else a supplied
  `aria-label` ("Actions" by default).
- **Focus** returns to the trigger on `Escape` (Popup's restore).
- **Roles:** the `destructive` action is colour-coded red AND labelled (text), so
  the role is never conveyed by colour alone (ADR-0019); `cancel` is bold.
- **Color-only:** destructive is distinguished by its label, not only its red
  colour. The `-ic` increased-contrast palette is automatic via the token
  cascade; the component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e axe
  gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors, not inline `style`.

- **Panel:** glass surface via Popup's `GlassPrimitive` (engine-owned
  `--lq-glass-*`); `--lq-action-sheet-min-width` (content floor), `--lq-space-8`
  (panel inset, Popup), `--lq-space-2` (row gap).
- **Header:** `title` → `Text variant="footnote"` `weight="semibold"`
  `color="secondary"` (`--lq-color-label-secondary-*`); `message` → `Text
  variant="caption"` `color="tertiary"` (`--lq-color-label-tertiary-*`).
- **Action row:** `--lq-color-action-secondary` fill, `--lq-radius-10` corners,
  `--lq-space-12` inset. Label `Text variant="body"` `color="inherit"`; per
  `data-role`: `default` → `--lq-color-label-primary-*`, `cancel` → same with
  `--lq-font-weight-semibold`, `destructive` → `--lq-color-action-destructive`.
- **Caret + anchoring + motion:** Popup's tokens (`--lq-popup-*`,
  `--lq-duration-*`, `--lq-easing-*`).
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the token
  cascade — every colour token has an `-ic` sibling and the component does nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through Popup's `GlassPrimitive`; ActionSheet never references glass tokens
directly. Any token gap is closed by adding a semantic token to
`@liquidify/tokens` and amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp on the action rows is the iOS override; both light and dark schemes are
required). The panel inverts per scheme via the engine's `light-dark()` tokens.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop. The sheet renders anchored to
its trigger inside each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage opens the basic action list (light + dark) on
Chromium across the five viewport widths; device-emulated `ios`/`ipados`
projects are a v0.1 follow-up, consistent with Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the open action list (light +
   dark) is captured on Chromium across the 5 viewport widths.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `material_presentational_only`, `no_raw_css_units`, `token_refs_exist`,
   `css_namespaced`, `tsdoc_presence`, and `mutation_probe` are all green.

## Out of scope

- **Full-screen overlay / scrim** — ActionSheet is anchored and non-modal; the
  modal scrim case is `Alert` (LQ-730).
- **iPhone bottom-sheet form** — the slide-up edge sheet is deferred; this is the
  anchored popover (`.confirmationDialog`) form.
- **`size` axis** — excluded; the panel sizes to content (PresentationalProps,
  ADR-0023).
- **Nested submenus** — a flat action list only; nested menus are a future Menu.
- **Custom per-action tinting** — actions use the role palette; arbitrary
  per-action tint is deferred.

---

**Spec sign-off:** Juan Chavez · 2026-06-28 · LQ-729
