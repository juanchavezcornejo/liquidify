# ActionSheet

An anchored action menu rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `.confirmationDialog(_:isPresented:titleVisibility:)`.

## Purpose

A short list of actions presented in a floating glass panel anchored to the
trigger that opened it — the iPad `.confirmationDialog` form. Unlike `Alert` it
has **no full-screen overlay**: the page stays visible and the sheet dismisses on
an outside tap, `Escape`, or any action. It is the presentational counterpart to
the shared `Popup` primitive it composes — Popup owns the portal, anchoring,
dismissal, and ARIA linkage; ActionSheet owns the optional header and the
role-coded action rows.

The panel deliberately reuses the `Modal`/`Alert` look and feel — the same
inherited glass material, card inset, and tonal action pills — so an anchored
ActionSheet and a centered Alert read as one family; only the anchoring (no
scrim) differs.

ActionSheet is a **presentational surface** (`ActionSheetProps extends
PresentationalProps`, ADR-0023): the consumer may choose the panel's glass
`material` (inherits `Material.default`, falling back to `regular`).

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726):

- `<Popup.Trigger asChild>` wraps the consumer's `trigger` element (e.g. a
  `<Button>`), wiring `aria-haspopup="menu"` / `aria-expanded` / `aria-controls`.
- `<Popup.Content role="menu">` is the portalled glass panel
  (`.lq-action-sheet`). It carries the Modal card look (space-20 inset,
  radius-22, inherited material). Inside it, top to bottom:
  - `.lq-action-sheet-header` — shown only when `titleVisibility="visible"`;
    left-aligned like the Alert header. When a `message` is present the `title`
    is the bold dialog title (`Text` title3/bold/primary) over the `message`
    (`Text` body/secondary); a title-only header takes the softer body/secondary
    role. Both `title` and `message` render through the shared `TextLabel` guard
    (ADR-0028) — an empty/absent string elides the element — and each accepts a
    per-instance typography override (`labelProps` / `messageProps`) spread last.
  - `.lq-action-sheet-actions` — the vertical list of `.lq-action-sheet-action`
    tonal pills (`role="menuitem"`), keyed and reconciled by each action's stable
    consumer-supplied `id` (audit §16.6 / §6.5 collection identity — never by
    `role + label`), each carrying `data-role`. Each row is a native `<button
    role="menuitem">` rendered directly by ActionSheet with hand-rolled Shape R
    disabled handling (`aria-disabled` + `data-disabled` + a click guard,
    charter §3) — adoption of the shared `shared/menu-row` primitive is deferred
    (see ContextMenu spec ## Out of scope). Its label routes through the same
    `TextLabel` guard `menu-row` uses (ADR-0028) at `weight="regular"` for every
    role — `cancel` carries no weight emphasis, so the rows read as one uniform
    tonal stack.

Glass lives on the panel only (Popup's rule); the action rows are tonal pills
matching Alert's action buttons. There is no scrim — dismissal is
outside-tap / `Escape` / action (Popup's machinery).

## Variants

ActionSheet has no visual `variant`; its shape is driven by **content** — the
`titleVisibility` (header shown or not) and the action list. The orthogonal axes
are the action `role` (`default · cancel · destructive`), the `placement`
(which side of the trigger the panel sits, forwarded to Popup), and the
inherited glass `material`.

### SwiftUI → React prop map

| SwiftUI `.confirmationDialog` | React `<ActionSheet>` | Notes |
|-------------------------------|-----------------------|-------|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | Use open for controlled visibility, or defaultOpen to set the initial visibility. onOpenChange reports visibility changes. |
| (the modified view) | `trigger: ReactElement` | The element that opens and anchors the action sheet. |
| `titleKey` | `title?: string` | shown only when `titleVisibility="visible"` |
| `titleVisibility: Visibility` | `titleVisibility?: "automatic" \| "visible" \| "hidden"` | `visible` shows the header; `automatic`/`hidden` omit it |
| `message: () -> Text` | `message?: string` | secondary header line (with `title`) |
| `actions: () -> View` (Buttons) | `actions: ActionSheetAction[]` | `{ id, label, role?, onClick?, disabled? }`; rows are keyed and roving/active-item reconciled by the stable `id` (§16.6, never `role + label`); a duplicate `id` is a dev-mode error; activation runs `onClick` then closes unless the event is cancelled (mirrors `AlertAction`) |
| `Button(role: .destructive)` | `role: "destructive"` | red label (`--lq-color-action-destructive`) |
| `Button(role: .cancel)` | `role: "cancel"` | the dismiss action — rendered like `default` (`weight="regular"`, primary ink); distinguished by its label + `data-role="cancel"`, not by weight |
| (popover anchor side) | `placement?: "top" \| "bottom" \| "left" \| "right"` | Selects the trigger edge where the panel appears. |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` — the panel's glass surface (inherits `Material.default`, falling back to `regular`); the base is tint-free (P0.B6 — no `tint` axis; rows take the role palette) |
| (header typography) | `labelProps?: LabelProps` | per-instance typography seam (charter §2, the shared `LabelProps` `Pick`) spread last into the header `title` `Text` |
| (message typography) | `messageProps?: LabelProps` | per-instance typography seam spread last into the header `message` `Text` |
| (explicit web accessible name) | `aria-label: string` | required localized menu name, independent of the optional visible title; missing or blank values throw in every build, with no fallback |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | `ActionSheetProps extends PresentationalProps<HTMLDivElement>` (charter §4) — forwarded to the semantic root, the portalled menu panel (the `role="menu"` glass `<div>`); attached while mounted, `null` while closed; the internal `ref as Ref<HTMLDivElement>` cast is gone |

## States

| State          | Behaviour                                                       |
|----------------|----------------------------------------------------------------|
| `closed`       | Only the trigger is rendered; `Popup.Content` returns `null`. Trigger `aria-expanded="false"`. |
| `open`         | The anchored glass panel is portalled beside the trigger (on the `placement` edge); `aria-expanded="true"`, `aria-controls` links the panel. |
| `action-press` | An action is activated → its `onClick` runs, then the sheet closes unless the event is cancelled (`onOpenChange(false)`). |
| `action-cancel` | The `cancel`-role row renders exactly like a `default` row (`weight="regular"`, primary ink) and carries `data-role="cancel"`, while still activating + closing like any action. |
| `action-disabled` | An action with `disabled: true` is `aria-disabled` + `data-disabled` — dimmed (`--lq-opacity-muted`), skipped by roving focus, and not activatable (click is guarded), but stays in the menu so a screen reader can discover it. |
| `dismissed`    | An outside tap, `Escape`, **or focus leaving the menu (Tab-out / programmatic blur to an outside node)** closes (Popup + focus-loss handler), firing `onOpenChange(false)`; focus returns to the trigger on `Escape`; focus-loss preserves the reached outside target. |

Transition matrix: `closed → open` (trigger click or `open` prop);
`open → closed` via (a) any action press, (b) `Escape`, (c) outside tap,
(d) focus leaving the menu (Tab-out / programmatic blur to an outside node).
Every path fires `onOpenChange(false)`. State is derived from the resolved `open`
value (controlled or internal seed) through the shared `useControllableState`
machine (§6.1), forwarded to Popup as controlled.

## Sizes

**Not sizable.** `ActionSheetProps extends PresentationalProps<HTMLDivElement>`
(ADR-0023, charter §7) and must **not** extend `SizedControlProps` — there is no
`size` / `data-size` axis; the panel sizes to its content (a fixed min-width so
short labels still read as a menu). On coarse pointers each action's hit target
clamps up to `--lq-hit-target-touch` (44pt).

## Interaction

Action callbacks receive `React.MouseEvent<HTMLButtonElement>` through `onClick`.
Calling `event.preventDefault()` cancels automatic dismissal. Returned promises
are not awaited. Disabled actions invoke no callback.

- **Controlled: no** value axis — ActionSheet is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015): `open` (controlled), `defaultOpen` (uncontrolled seed, default
  `false`), `onOpenChange(next)`, forwarded to Popup as controlled. `onOpenChange`
  always fires with the next boolean.
- **Trigger** click opens / toggles the sheet (Popup).
- **Action press** (pointer or keyboard) → runs the action's `onClick`, then
  closes.
- **Keyboard**: `Escape` dismisses and returns focus to the trigger.
- **Pointer:** a tap outside the panel dismisses; a tap inside does not.
- **Focus-loss** — tabbing out of the menu or any focus move to a node outside
  the panel closes it while preserving the reached outside target. This is the fourth dismissal path alongside outside-tap / `Escape` /
  action; a controlled consumer still owns the mount and only receives the
  `onOpenChange(false)` notification.
- **Motion:** the panel blooms out of the trigger — a single-axis scale + fade
  along the `placement` direction (Popup's `lq-popup-bloom-in`), and retracts the
  same way on close (`lq-popup-bloom-out`, the panel held mounted through the exit
  animation). `prefers-reduced-motion: reduce` collapses both to an instant
  show/hide.

## Accessibility

### Consumer-owned text contract

The required menu aria-label is checked for nonblank consumer text in every build, including SSR. Invalid names throw rather than issuing a deferred diagnostic.

- **WAI-ARIA menu / menu-button** (via Popup): the trigger advertises
  `aria-haspopup="menu"` + `aria-expanded` + `aria-controls`; the panel is
  `role="menu"` and each action is `role="menuitem"` (ADR-0017).
- **Accessible name** of the panel is the required caller-supplied `aria-label`,
  independent of `title` and `titleVisibility`. Supply a localized, nonblank
  string. Invalid values throw in every build; there is no implicit title or English fallback.
- **Focus** returns to the trigger on `Escape` (Popup's restore). Tabbing out
  or moving focus to an outside node closes the menu while preserving that
  target, so forward and backward Tab progression remains natural.
- **Children role: none** — ActionSheet takes no `children`; its structured
  content is supplied through the `actions` prop, each row identified by a
  consumer-supplied stable `id` (charter §8, §16.6).
- **Roles:** the `destructive` action is colour-coded red AND labelled (text), so
  the role is never conveyed by colour alone (ADR-0019); `cancel` carries no
  visual emphasis at all — it is identified by its label and `data-role`, so
  there is no colour-only (or weight-only) signal to fall back on.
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
  `--lq-glass-*`); `--lq-action-sheet-min-width` (content floor), `--lq-space-20`
  (Modal card inset, overriding Popup's base), `--lq-radius-22` (Modal card
  corner), `--lq-space-16` (header↔actions gap, Modal card gap).
- **Header:** left-aligned. With a `message`, `title` → `Text variant="title3"`
  `weight="bold"` `color="primary"` over `message` → `Text variant="body"`
  `color="secondary"`; a title-only header → `Text variant="body"`
  `color="secondary"` — mirroring the Alert header type. Both render through the
  shared `TextLabel` guard and are overridable per instance via `labelProps`
  (into `title`) / `messageProps` (into `message`), spread **last** so a consumer
  value wins over the computed default (ADR-0028).
- **Action row (tonal pill):** `--lq-action-sheet-control-fill` (the same tonal
  grey as Alert's action pills), `--lq-radius-pill` corner, `--lq-space-12` block
  / `--lq-space-20` inline padding, `--lq-space-8` row gap. **Hover** takes
  `--lq-action-sheet-control-fill-hover` alongside `--lq-motion-hover-scale` —
  two steps along the system-grey ramp, which inverts by scheme, so the hovered
  pill reads lighter on light (gray-2 → gray-4) and darker on dark (gray-3 →
  gray-5). Label `Text variant="body"` `color="inherit"` `weight="regular"` for
  every role — no per-`data-role` weight leg. Colours: `default`/`cancel` →
  `--lq-color-label-primary-*`, `destructive` →
  `--lq-color-action-destructive`.
- **Anchoring + motion:** Popup's tokens (`--lq-popup-*`, `--lq-duration-*`,
  `--lq-easing-*`); per-placement `--lq-popup-bloom-scale` drives the single-axis
  bloom.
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

### Trigger composition contract correction (P2 O-14)

`trigger` must be one interactive/focusable React element. Native controls and
Liquidify Button/Link are supported. A custom component must forward injected
props and its DOM ref. Text, null, arrays, and Fragments are not supported. The
`ReactElement` compiler type cannot prove DOM/ref forwarding or reject Fragments;
the single-element Slot runtime guard remains authoritative for untyped callers.
This narrows previously compiling calls that already failed at runtime; body and
label slots retain their existing ReactNode contracts.
