# Alert

A modal alert dialog rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `.alert(_:isPresented:actions:message:)`.

## Purpose

A blocking, centered dialog that interrupts to confirm an action, surface a
short message, or collect one small input. It dims the screen with a scrim and
floats a frosted glass card carrying a **title**, an optional secondary
**message**, an optional accessory (e.g. a text field), and a row of **action**
buttons. It is the presentational counterpart to the `Overlay` scaffold it
composes — Overlay owns the scrim, centering, focus trap, and dismissal; Alert
owns the card content and the action semantics.

Alert is a **presentational surface** (`AlertProps extends PresentationalProps`,
ADR-0023): the consumer may override the card's inherited glass `material` and `perf`.

## Anatomy

Composes `<Overlay>` (the shared presentation scaffold, LQ-721): a portalled
scrim + a centered focus host. Inside it Alert renders a `<Modal>` (the shared
dialog card, `role="dialog"` + aria auto-wiring, a `GlassPrimitive` under
`.lq-alert`, the frosted glass surface) whose slots hold, top to bottom:

- `Modal.Header` (`.lq-alert-header`) — the title, routed through the shared
  `TextLabel` guard (ADR-0028): `title3` bold primary when a message is present,
  else the body role (body size, default weight, secondary colour) for a
  title-only alert. `labelProps` spreads **last** so a consumer typography
  override wins over that computed default. Modal wires it as the dialog's
  `aria-labelledby` target.
- `Modal.Body` (`.lq-alert-message`) — when a message is present, a secondary
  `Text` routed through `TextLabel`; `messageProps` spreads **last** over the
  `body`/`secondary` default. Modal wires it as the `aria-describedby` target.
- `.lq-alert-accessory` — an optional slot (`children`, **children role:
  accessory**) for one small input, e.g. a `<TextField variant="prominent">`
  (the "Rename" reference). Accessory controls take the same solid tonal fill as
  the action pills (no glass, no shadow) so they read as flat controls inside the
  glass card.
- `Modal.Footer` (`.lq-alert-actions`) — the button row. `data-layout="row"`
  when exactly two actions (side by side), else `data-layout="stack"`
  (full-width, stacked). Each action composes a `<Button variant="plain">`
  (`.lq-alert-action`) — a shadowless tonal pill with a shared grey fill;
  `destructive` / `cancel` set `data-role` (red / neutral label), a role-less
  action stays neutral (no `data-role`). Rows key by the action's stable,
  consumer-supplied `id` (never `role+label`), so two actions may share a visible
  `label` without colliding; a duplicate `id`, or an empty `actions` collection,
  is a dev-time error.

The `ref` is a `Ref<HTMLDivElement>` targeting that Modal dialog card (the
`<div>` carrying `role="dialog"`); it is attached while the alert is open and
`null` while closed.

Glass lives on the card only — never on the scrim (Overlay's rule) and never on
the individual action buttons (they are tonal pills inside the glass card).

## Variants

Alert has no visual `variant` axis; its shape is driven by **content** — the
number of actions (1 · 2 · 3+) and the presence of a message or accessory. The
orthogonal axes are the action `role` (`default · cancel · destructive`) and the
inherited glass `material`.

### SwiftUI → React prop map

| SwiftUI `.alert` | React `<Alert>` | Notes |
|------------------|-----------------|-------|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Overlay` |
| `titleKey: Text` (the title) | `title: string` | required; bold; the `aria-labelledby` target |
| `message: () -> Text` | `message?: string` | secondary; the `aria-describedby` target |
| `actions: () -> View` (Buttons) | `actions: AlertAction[]` | `{ id, label, role?, onClick?, disabled? }`; each action carries a stable, consumer-supplied `id` — rows key by `id` (never `role+label`), duplicate labels are supported, a duplicate `id` or an empty collection is a dev-time error; activation runs `onClick` then closes unless the event is cancelled |
| `Button.id` (collection identity) | `AlertAction.id: string` | required; the React key + collection identity (§16.6) |
| `Button(role: .destructive)` | `role: "destructive"` | red label (`--lq-color-action-destructive`) |
| `Button(role: .cancel)` | `role: "cancel"` | no visual emphasis — rendered like a `default` pill (Button's `cancel` role is a semantic hook only); the Escape / scrim-dismiss default |
| `Button(…).disabled(_:)` | `disabled?: boolean` | Shape N — native `disabled` on `<Button>`, no `aria-disabled`; hard-suppressed (no `onClick`, no close) |
| `actions: { TextField(…) }` | `children` | accessory slot above the buttons (**children role: accessory**) |
| `.font(_:)` / `.foregroundStyle(_:)` on the title | `labelProps?: LabelProps` | shared `Pick<TextProps,…>`; spread **last** into the title `TextLabel`, so a consumer override wins over the computed `title3`/`bold`/`primary` (message present) vs `body`/`secondary` (title-only) default |
| `.font(_:)` / `.foregroundStyle(_:)` on the message | `messageProps?: LabelProps` | spread **last** into the message `TextLabel` over its `body`/`secondary` default |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` — the card's glass surface; the base is tint-free (P0.B6 — no `tint` axis; actions take the role palette) |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | forwarded to the semantic root — the dialog card (Modal's glass element, the `<div>` carrying `role="dialog"`); attached while the alert is open, `null` while closed |

## States

| State        | Behaviour                                                        |
|--------------|-----------------------------------------------------------------|
| `closed`     | Nothing rendered (Overlay returns `null`). `open=false`.         |
| `open`       | Scrim + centered card; focus moves into the card; background inert. `open=true`. |
| `action-press` | An action button is activated → its `onClick` runs (once), then Alert closes (`onOpenChange(false)`, once). |
| `action-disabled` | An action with `disabled: true` is **Shape N**: a native `disabled` `<Button>` — dimmed (`--lq-opacity-muted`), removed from tab order, not activatable — with **no `aria-disabled`** and hard suppression (no `onClick`, no close). |
| `dismissed`  | Escape or a scrim tap closes (Overlay), firing `onOpenChange(false)`. The `cancel` role is the semantic dismissal. |
| `no-dismiss-path` (dev error) | A degenerate config with no way to escape — empty `actions`, or `dismissible={false}` with no enabled action — is invalid: it dev-warns (`console.error`) because it would otherwise focus-trap the modal with no exit. Production render is unchanged. |

Transition matrix: `closed → open` (consumer sets `open`); `open → closed` via
(a) any action press, (b) Escape, (c) scrim tap. Every path fires
`onOpenChange(false)`; focus returns to the invoker (Overlay's restore). State
is derived from the resolved `open` value (controlled or internal seed).

## Sizes

**Not sizable.** `AlertProps extends PresentationalProps` (ADR-0023) — Alert
exposes no `size` prop. It composes the shared `<Modal>` at the fixed `small`
size; Modal owns the `size` axis (`small · medium · large · fullscreen ·
dynamic`, fixed rem widths composed from `--lq-space-64`), and Alert pins it to
`small` so the card never spans a wide viewport. On coarse pointers each action's hit target clamps
up to `--lq-hit-target-touch` (44pt).

## Interaction

Action callbacks receive `React.MouseEvent<HTMLButtonElement>` through `onClick`.
Calling `event.preventDefault()` cancels automatic dismissal. Returned promises
are not awaited. Disabled actions invoke no callback.

- **Controlled: no** value axis — Alert is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015): `open` (controlled), `defaultOpen` (uncontrolled seed, default
  `false`), `onOpenChange(next)`. Passing `open` switches to controlled mode;
  otherwise `defaultOpen` seeds internal state. `onOpenChange` always fires with
  the next boolean.
- **Action press** (pointer or keyboard) → runs the action's `onClick` **once**,
  then closes unless the event is cancelled the alert (`onOpenChange(false)` **once**), in that order
  (charter §8 callback contract). A `disabled` action emits neither. Escape and a
  scrim tap fire only `onOpenChange(false)`.
- **Dismiss-path invariant.** Every non-empty `actions` press closes the alert,
  so an enabled action is always a dismiss path; `dismissible` gates only the
  Escape / scrim paths on top of that. The degenerate configs that would leave no
  escape — empty `actions`, or `dismissible={false}` with no enabled action — are
  invalid and dev-warn (see the `no-dismiss-path` state); the guaranteed contract
  is that a well-formed Alert always retains at least one dismiss path.
- **Keyboard** (via Overlay): `Escape` dismisses (when `dismissible`); `Tab` /
  `Shift+Tab` are trapped, cycling the focusable actions + accessory; focus
  returns to the invoking element on close.
- **Pointer:** a tap on the scrim dismisses; a tap inside the card does not.
- **Motion:** on open the scrim fades in and the card zooms back from slightly
  larger down to actual size while fading in; on close the reverse — the card
  grows past actual size as it fades out and the scrim fades away (Overlay's
  `lq-overlay-*` enter/exit animation; Overlay stays mounted through the exit and
  unmounts on its `animationend`). `prefers-reduced-motion: reduce` collapses
  both directions to an instant show/hide.

## Accessibility

- **WAI-ARIA dialog-modal** (via Overlay): the card host is `role="dialog"` with
  `aria-modal="true"`; `aria-labelledby` references the title and
  `aria-describedby` the message (ADR-0017).
- **Focus** moves into the dialog on open, is trapped while open, and returns to
  the invoking element on close (APG dialog).
- **Accessible name** is the `title` (always present). The `message` is the
  description.
- **Roles:** the `cancel` action is the keyboard/scrim dismissal default; the
  `destructive` action is colour-coded red AND labelled (text), so the role is
  never conveyed by colour alone (ADR-0019).
- **Color-only:** destructive is distinguished by its label text, not only its
  red colour. The `-ic` increased-contrast palette is automatic via the token
  cascade; the component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors, not inline `style`.

- **Card:** glass surface via `GlassPrimitive` (engine-owned `--lq-glass-*`),
  `material` inherited from `Material.default` with a `regular` fallback; width from Modal's `data-size="small"`;
  `--lq-alert-inset` (card inset, `--lq-space-20`), border-radius
  `calc(--lq-alert-inset + --lq-space-20)` so the card corners stay concentric
  with the action pills, `--lq-space-16` (header→accessory→actions gap),
  `--lq-shadow-presentational` (elevation, inherited from Overlay's panel).
- **Title:** routed through the shared `TextLabel`; with a message →
  `variant="title3"` `weight="bold"` `color="primary"` → `--lq-color-label-primary-*`;
  title-only → the body role, `variant="body"` (default weight) `color="secondary"`.
  A consumer `labelProps` (`Pick<TextProps,…>`) spreads **last**, so an explicit
  override wins over that computed default.
- **Message:** routed through `TextLabel`, `variant="body"` (default weight)
  `color="secondary"` → `--lq-color-label-secondary-*`; a consumer `messageProps`
  spreads **last** over that default.
- **Action button:** composes `<Button variant="plain">` as a shadowless tonal
  pill — shared `--lq-alert-control-fill` (a solid grey, darker in light /
  clearer in dark via `light-dark()`), `--lq-radius-pill`, `--lq-space-12` inset
  (symmetric, matching a prominent `<TextField>`), gap `--lq-space-8`. **Hover**
  scales up (`--lq-motion-hover-scale`) and re-points `--lq-button-fill` at
  `--lq-alert-control-fill-hover` — two steps along the system-grey ramp, which
  inverts by scheme, so the hovered pill reads lighter on light (gray-2 →
  gray-4) and darker on dark (gray-3 → gray-5); it mirrors ActionSheet's row
  hover. Label is default weight for every role;
  colour per `data-role`: neutral (role-less / `cancel`) →
  `--lq-color-label-secondary-*`, `destructive` → `--lq-color-action-destructive`.
- **Accessory controls:** a control in the accessory slot (`<TextField
  variant="prominent">`) takes the same `--lq-alert-control-fill` solid fill with
  `backdrop-filter` / `box-shadow` removed, so it reads flat inside the card.
- **Motion:** the scrim/card animation tokens are Overlay's
  (`--lq-duration-*` / `--lq-easing-*`).
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling and the component does
  nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through `GlassPrimitive`; Alert never references glass tokens directly. Any token
gap is closed by adding a semantic token to `@liquidify/tokens` and amending this
section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp on the action buttons is the iOS override; both light and dark schemes are
required). The scrim inverts per scheme (near-black dim in light, near-white in
dark) via Overlay's `light-dark()` token.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop. The dialog renders centered
inside each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the open two-button dialog (the destructive
+ cancel case) on Chromium across the five viewport widths, plus `focused` and
`action-disabled` per-state baselines. The light+dark scheme split and
device-emulated `ios`/`ipados` projects are a v0.1 follow-up, consistent with
Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the open two-button dialog is
   captured on Chromium across the 5 viewport widths, plus `focused` and
   `action-disabled` per-state baselines.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `material_presentational_only`, `no_raw_css_units`, `token_refs_exist`,
   `css_namespaced`, `tsdoc_presence`, and `mutation_probe` are all green.

## Out of scope

- **Non-modal / inline banners** — Alert is always modal (Overlay-backed); an
  inline notification banner is a separate component.
- **Multiple text fields / arbitrary form layout** — the accessory slot takes
  one small input; a full form belongs in a `Sheet`.
- **`size` axis on Alert** — excluded (PresentationalProps, ADR-0023); Alert
  pins the composed Modal to `small`. The `size` axis lives on the shared
  `<Modal>`, not on Alert's public API.
- **Bottom-sheet presentation** — that is `ActionSheet` (LQ-729) / `Sheet`.
- **Custom per-button tinting** — actions use the role palette
  (`default · cancel · destructive`); arbitrary per-action tint is deferred.

---

**Spec sign-off:** Juan Chavez · 2026-06-28 · LQ-730
