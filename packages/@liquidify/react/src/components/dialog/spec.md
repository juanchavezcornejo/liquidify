# Dialog

A generic modal-dialog container rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of the SwiftUI `.alert(_:isPresented:actions:message:)`
presentation family generalised to the WAI-ARIA **dialog (modal)** pattern.

## Purpose

A blocking, centered modal surface that interrupts the flow to present a
**title**, an optional **description** or arbitrary body `children`, an optional
accessory well (one small nested control), and a row of **action** buttons. It
dims the screen with a scrim and floats a frosted-glass card above the dimmed
content.

Dialog is the **public promotion of the internal shared `<Modal>` primitive**
(`src/shared/modal.tsx`) — the generic titled modal container of which `Alert`
(`components/alert/`) is the rigid preset. Where `Alert` maps SwiftUI
`.alert(_:isPresented:actions:message:)` 1:1 (single-string `message`, pinned
card width, no size axis), `Dialog` opens the same scaffold up: an **arbitrary
`children` body**, a public **size** axis, and the same presentation triad. The
demo-app ships no distinct "Dialog" screen — its only centered modal-card render
is the **Alert** screen (`refs/sim/dialog/{light,dark}/`), from which this spec
borrows its render truth and SwiftUI naming surface; the Dialog↔Alert boundary
is carried as the #1 open question below.

Per the audit (§16), Dialog **composes the shared `Overlay` + `Modal` primitives
— never a bespoke portal.** Overlay owns the scrim, centering, focus trap,
`inert` background, and dismissal; Modal owns the `role="dialog"` card, the aria
auto-wiring, and the glass surface; Dialog owns the content mapping and the
action semantics.

Dialog is a **presentational surface** (`DialogProps extends
SizedPresentationalProps`, ADR-0023 — see Sizes): the consumer may choose the
card's size and override its inherited glass material and perf. It is **not value-bearing** — Dialog threads no
`value`/`checked`; any nested accessory owns its own value.

## Anatomy

Composes `<Overlay>` (the shared presentation scaffold, LQ-721): a portalled
scrim + a centered focus host. Inside it Dialog renders a `<Modal>` (the shared
dialog card, `role="dialog"` + `aria-modal` + aria auto-wiring, a
`GlassPrimitive` under `.lq-dialog`, the frosted glass surface) whose slots hold,
top to bottom:

- `Modal.Header` (`.lq-dialog-header`) — the **title**, routed through the shared
  `TextLabel` guard (ADR-0028): `title3` bold primary when a description/body is
  present, else the body role (body size, default weight, secondary colour) for a
  title-only dialog. `labelProps` spreads **last** so a consumer typography
  override wins over that computed default. Modal wires it as the dialog's
  `aria-labelledby` target. A title is **always** present (HIG — every alert/
  dialog carries a title).
- `Modal.Body` (`.lq-dialog-body`) — the description / body. When `description`
  is supplied it renders a secondary `Text` routed through `TextLabel`
  (`descriptionProps` spreads **last**); when `children` is supplied it renders
  the arbitrary body content verbatim (the generic-Dialog superset over Alert's
  single-string `message`). Modal wires this slot as the `aria-describedby`
  target; a title-only dialog carries no stale `aria-describedby`.
- `.lq-dialog-accessory` — an optional slot (**children role: accessory**) for
  one small nested control, e.g. a `<TextField variant="prominent">` (the
  "Rename" reference, `triggers--with-text-field.png`). The accessory renders as
  an inset, flatter, more-opaque "well" — the same solid tonal fill as the action
  pills, `backdrop-filter`/`box-shadow` removed, so it reads flat (a nested well,
  not glass-on-glass).
- `Modal.Footer` (`.lq-dialog-actions`) — the button row. `data-layout="row"`
  when exactly two actions (a flex row that wraps under intrinsic label pressure), else
  `data-layout="stack"` (full-width, stacked, declaration order). Each action
  composes a `<Button variant="plain">` (`.lq-dialog-action`) — a shadowless
  tonal pill with a shared grey fill; `destructive` / `cancel` set `data-role`,
  a role-less action stays neutral (no `data-role`). Rows key by the action's
  **stable, consumer-supplied `id`** (never `role+label`), so two actions may
  share a visible `label` without colliding; a duplicate `id`, or an empty
  `actions` collection, is a dev-time error (§16.6).

The `ref` is a `Ref<HTMLDivElement>` targeting that Modal dialog card — the
`<div>` carrying `role="dialog"`, the documented semantic root (§16). It is
attached while the dialog is open and `null` while closed.

Glass lives on the card only — never on the scrim (Overlay's rule) and never on
the individual action pills or the accessory well (tonal, flat controls inside
the glass card).

Storybook page — the locked **StorySections** (each title drawn from
`STORY_SECTION_VOCAB`), every section rendered light + dark:

| StorySection     | Owner axis | Shows                                                                 |
|------------------|------------|-----------------------------------------------------------------------|
| States & Content | States     | `open` two-button dialog (destructive + cancel) and `action-disabled` side by side. |
| Styles           | Variants   | the content-driven shapes — single-button, title-only, two-button row, three-button stack, and the accessory-well case. |
| Sizes            | Sizes      | the `size` axis — `small · regular · large` cards centered in the viewport. |

There are no in-story provider wrappers; the dark scheme is the Storybook global
toggle (ADR-0020, `no_story_styling`).

## Variants

Dialog has no visual `variant` axis; its **shape is driven by content** — the
number of actions (1 · 2 · 3+) and the presence of a description/body or
accessory. The orthogonal axes are the action `role`
(`default · cancel · destructive`), the inherited glass `material`, and the
`size` axis (see Sizes). This is the deliberate distinction from `Alert`: Dialog
accepts arbitrary `children` as the body and exposes a public `size`, where Alert
takes a single-string `message` and pins the card to `small`.

### SwiftUI → React prop map

Built from `developer.apple.com/documentation/swiftui` `.alert(_:isPresented:
actions:message:)` (the render-true source; the demo-app labels this screen
"Alert"), generalised to the WAI-ARIA dialog pattern. Differences from the
existing `components/alert/spec.md` map are called out.

| SwiftUI `.alert` | React `<Dialog>` | Notes |
|------------------|------------------|-------|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Overlay`; **open-state only**, not value-bearing. Controlled iff `open !== undefined` (§8); else `defaultOpen` (default `false`) seeds internal state. |
| `titleKey: Text` (the title) | `title: string` | required; bold; the `aria-labelledby` target |
| `message: () -> Text` | `description?: string` **or** body `children` | the `aria-describedby` target. Alert takes a single-string `message`; Dialog generalises the slot to arbitrary `children` (or a convenience `description` string). |
| `actions: () -> View` (Buttons) | `actions: DialogAction[]` | `{ id, label, role?, onClick?, disabled? }`; each action carries a **stable, consumer-supplied `id`** — rows key by `id` (never `role+label`), duplicate labels are supported, a duplicate `id` or an empty collection is a dev-time error; activation runs `onClick` then closes unless the event is cancelled |
| `Button.id` (collection identity) | `DialogAction.id: string` | required; the React key + collection identity (§16.6) |
| `Button(role: .destructive)` | `role: "destructive"` | red label (`--lq-color-action-destructive`), same hue in both schemes |
| `Button(role: .cancel)` | `role: "cancel"` | the Escape / scrim-dismiss default; **neutral weight** (matches render — see States / open question, diverges from Alert's `bold`) |
| `Button(…).disabled(_:)` | `disabled?: boolean` | native `disabled` on `<Button>`, no `aria-disabled`; hard-suppressed (no `onClick`, no close) |
| `actions: { TextField(…) }` | `children` (accessory slot) | one small nested control above the footer (**children role: accessory**) |
| `.font(_:)` / `.foregroundStyle(_:)` on the title | `labelProps?: LabelProps` | shared `Pick<TextProps,…>`; spread **last** over the computed title default (ADR-0028) |
| `.font(_:)` / `.foregroundStyle(_:)` on the message | `descriptionProps?: LabelProps` | spread **last** over the `body`/`secondary` description default |
| (no SwiftUI analogue) | `size?: DialogSize` | **Dialog-only** — maps the internal Modal width axis onto `SIZE_SCALE` (Alert pins `small`); default `regular`. See Sizes. |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` — the card's glass surface; the base is tint-free (actions take the role palette) |
| (no SwiftUI analogue) | `dismissible?: boolean` | gates the Escape / scrim-tap dismissal (Overlay), default `true` |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | forwarded to the documented semantic root — the dialog card (Modal's glass `<div role="dialog">`); attached while open, `null` while closed |

No inherited prop is silently discarded (§8): `className` / `style` reach the
card, `material` / `perf` reach the `GlassPrimitive`, and unrecognised DOM props
land on the `role="dialog"` root.

## States

| State | Behaviour |
|-------|-----------|
| `closed` | Nothing rendered (Overlay returns `null` after any exit animation). `open=false` (resolved). |
| `open` | Scrim + centered card; focus moves into the card (first focusable, else the card); background `inert` + `aria-hidden`. `open=true`. |
| `action-press` | An action button is activated (pointer or keyboard) → its `onClick` runs **once**, then Dialog closes (`onOpenChange(false)`, once), in that order. |
| `action-disabled` | An action with `disabled: true` — a native `disabled` `<Button>`, dimmed (`--lq-opacity-muted`), removed from tab order, not activatable — with **no `aria-disabled`** and hard suppression (no `onClick`, no close). |
| `dismissed` | Escape (when `dismissible`) or a scrim tap closes (Overlay), firing `onOpenChange(false)` only. The `cancel` role is the semantic dismissal. |
| `no-dismiss-path` (dev error) | A degenerate config with no exit — empty `actions`, or `dismissible={false}` with no enabled action — dev-warns (`console.error`); production render is unchanged. |

Full transition matrix (rows = from-state, columns = trigger; a cell is the
resulting state, `—` = no transition, i.e. the trigger is inert in that state):

| from ↓ / trigger → | consumer `open=true` | consumer `open=false` | enabled action press | disabled action press | `Escape` (dismissible) | scrim tap (dismissible) | inside-card tap |
|--------------------|----------------------|-----------------------|----------------------|-----------------------|------------------------|-------------------------|-----------------|
| `closed`           | `open`               | —                     | —                    | —                     | —                      | —                       | —               |
| `open`             | —                    | `closed`              | `action-press`→`closed` | `action-disabled` (stays `open`) | `dismissed`→`closed` | `dismissed`→`closed` | — (stays `open`) |

Every `open → closed` path fires `onOpenChange(false)` exactly once and returns
focus to the invoking element (Overlay's restore). The `action-press` path fires
`onClick` **then** `onOpenChange(false)`; the Escape / scrim paths fire only
`onOpenChange(false)`. State is derived from the resolved `open` value
(controlled when `open !== undefined`, else the `defaultOpen` internal seed).

## Sizes

**Sizable.** `DialogProps extends SizedPresentationalProps` (ADR-0023) — Dialog
carries a `size` axis (its public differentiator from `Alert`, which pins the
card to `small`). The internal `<Modal>` primitive exposes a *different*
vocabulary — `small · medium · large · fullscreen · dynamic` — for card width;
Dialog **maps the Modal width axis onto the canonical `SIZE_SCALE`** (ADR-0018;
never `sm`/`md`/`lg`) so the public prop stays in the sanctioned vocabulary:

```
type DialogSize = Extract<Size, "small" | "regular" | "large">
```

| `size`    | Card width (via Modal) | Modal axis | Notes |
|-----------|------------------------|------------|-------|
| `small`   | `--lq-dialog-w-small`   | Modal `small`  | the Alert-equivalent compact card |
| `regular` | `--lq-dialog-w-regular` | Modal `medium` | **default** |
| `large`   | `--lq-dialog-w-large`   | Modal `large`  | the widest content card |

Default `regular`. The Modal `fullscreen` / `dynamic` extremes are **not**
surfaced on Dialog (they belong to full-screen / content-sized presentations —
see Out of scope). Each width is a fixed rem token composed from `--lq-space-*`;
Modal resolves the mapped axis via its `data-size` selector. On coarse pointers
each action's hit target clamps up to `--lq-hit-target-touch` (44pt) per the §05
iOS override; the card width axis is unaffected.

## Interaction

Action callbacks receive `React.MouseEvent<HTMLButtonElement>` through `onClick`.
Calling `event.preventDefault()` cancels automatic dismissal. Returned promises
are not awaited. Disabled actions invoke no callback.

- **Controlled triad — open-state only** (ADR-0015 / ADR-0017): `open`
  (controlled), `defaultOpen` (uncontrolled seed, default `false`),
  `onOpenChange(next: boolean)`. Controlled mode is entered iff
  `open !== undefined` (§8 controlled rule); otherwise `defaultOpen` seeds
  internal state. `onOpenChange` always fires with the next boolean on every
  path. Dialog is **not value-bearing** — there is no `value`/`checked` axis, so
  it is not a value-bearing control for `controlled_props`; any nested accessory
  (e.g. a `<TextField>`) owns its own value and Dialog does not thread it.
- **Action layout** — exactly **2** actions use a wrapping flex row
  (`data-layout="row"`), sharing the row when their intrinsic minimum widths fit
  and wrapping when needed. Equal action widths are preserved in the measured
  fitting cases; intrinsic label pressure can constrain a row. **1** or **3+** actions render full-width
  (`data-layout="stack"`) in declaration order — no reordering
  (`triggers--three-buttons.png`: Save → Discard → Cancel top-to-bottom). HIG
  confirms the stacked layout for 3+ actions.
- **Action press** (pointer or keyboard) → runs the action's `onClick` **once**,
  then closes unless the event is cancelled (`onOpenChange(false)` **once**), in that order (charter §8
  callback contract). A `disabled` action emits neither.
- **Dismiss-path invariant.** Every enabled action press closes the dialog, so an
  enabled action is always a dismiss path; `dismissible` gates only the Escape /
  scrim paths on top of that. The degenerate configs that leave no escape — empty
  `actions`, or `dismissible={false}` with no enabled action — are invalid and
  dev-warn (the `no-dismiss-path` state); a well-formed Dialog always retains at
  least one dismiss path.
- **Keyboard** (via Overlay): `Escape` dismisses (when `dismissible`); `Tab` /
  `Shift+Tab` are trapped, cycling the focusable accessory + actions in DOM
  order, wrapping at the ring edges; `Enter`/`Space` on a focused action
  activates it (native `<Button>`); focus returns to the invoking element on
  close.
- **Pointer:** a tap on the scrim dismisses (when `dismissible`); a tap inside
  the card does not.
- **Motion** — **inferred, not observed** (the driver captured only settled
  static frames; see open question 3). On open the scrim fades in and the card
  zooms back from slightly larger down to actual size while fading in; on close
  the reverse — the card grows past actual size as it fades out and the scrim
  fades away (Overlay's `lq-overlay-*` enter/exit animation; Overlay stays
  mounted through the exit and unmounts on its `animationend`).
  `prefers-reduced-motion: reduce` collapses both directions to an instant
  show/hide (Overlay unmounts at once, no `animationend` wait).

## Accessibility

- **WAI-ARIA dialog (modal)** (via Overlay + Modal, ADR-0017): the card host is
  `role="dialog"` with `aria-modal="true"`. [APG — Dialog (Modal) pattern]
- **Name / description** — Modal auto-wires `aria-labelledby` → the title
  (always present) and `aria-describedby` → the description/body slot when
  present. A title-only dialog carries no stale `aria-describedby`; a body-only
  dialog falls back to `aria-label`.
- **Focus order** — moves into the dialog on open (first focusable, else the
  card), is trapped while open (Tab / Shift+Tab wrap at the ends; pinned on the
  card when the focus ring is empty), and returns to the invoker on close. The
  background is `inert` + `aria-hidden` while open. [APG — Dialog]
- **Keyboard map** — `Escape` → dismiss (when `dismissible`); `Tab` / `Shift+Tab`
  → move within the trap, wrapping at the ends; `Enter`/`Space` on a focused
  action → activate.
- **Color-only** (ADR-0019): the `destructive` role is conveyed by its **label
  text**, never by red colour alone; the `cancel` role is the dismissal default.
  The `-ic` increased-contrast palette is automatic via the token cascade; the
  component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e axe
  gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors, not inline `style` (only the engine's `GlassPrimitive` custom-prop
carve-out is allowed inline).

- **Padding.** One `--lq-dialog-pad` token (ADR-0026) feeds both card axes
  symmetrically (`padding_symmetry`-ready), composed from `--lq-space-20`.
- **Card:** glass surface via `GlassPrimitive` (engine-owned `--lq-glass-*`),
  `material` inherited from `Material.default` with a `regular` fallback; width from the mapped Modal `data-size`
  (`--lq-dialog-w-small` / `-w-regular` / `-w-large`); border-radius
  `calc(--lq-dialog-pad + --lq-space-20)` so the card corners stay concentric
  with the action pills; `--lq-space-16` (header→body→accessory→actions gap);
  `--lq-shadow-presentational` (elevation, inherited from Overlay's panel).
- **Scrim:** dimmed + desaturated backdrop via Overlay's
  `--lq-overlay-scrim-opacity`, `light-dark()`-driven (near-black ink dim in
  light, near-white in dark). Never glass.
- **Title:** routed through the shared `TextLabel`; with a description/body →
  `variant="title3"` `weight="bold"` `color="primary"` →
  `--lq-color-label-primary-*`; title-only → the body role, `variant="body"`
  (default weight) `color="secondary"`. A consumer `labelProps` spreads **last**.
- **Description / body:** routed through `TextLabel`, `variant="body"` (default
  weight) `color="secondary"` → `--lq-color-label-secondary-*`; a consumer
  `descriptionProps` spreads **last**. Arbitrary `children` render verbatim.
- **Action pill:** composes `<Button variant="plain">` as a shadowless tonal
  pill — shared `--lq-dialog-control-fill` (a solid grey, darker in light /
  clearer in dark via `light-dark()`), `--lq-radius-pill`, `--lq-space-12` inset
  (symmetric), gap `--lq-space-8`; hover scales up (`--lq-motion-hover-scale`).
  Label is default weight for every role (including `cancel` — see open
  question 5); colour per `data-role`: neutral (role-less / `cancel`) →
  `--lq-color-label-secondary-*`, `destructive` → `--lq-color-action-destructive`
  (same red hue in both schemes).
- **Accessory well:** a control in the accessory slot takes the same
  `--lq-dialog-control-fill` solid fill with `backdrop-filter` / `box-shadow`
  removed, so it reads flat (a nested well, not glass-on-glass).
- **Motion:** the scrim/card animation tokens are Overlay's (`--lq-duration-*` /
  `--lq-easing-*`).
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the token
  cascade — every colour token has an `-ic` sibling and the component does
  nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through `GlassPrimitive`; Dialog never references glass tokens directly. Any
token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp on the action buttons is the iOS override; both light and dark schemes are
required). The scrim inverts per scheme (near-black dim in light, near-white in
dark) via Overlay's `light-dark()` token. Design-intent authority is Apple HIG:
[HIG — Alerts] (title requirement, 3+ button stacking), [HIG — Materials]
(the card floats on a material distinct from the dimmed content), and
[APG — Dialog (Modal)] for the interaction contract.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT the `size` prop. The dialog renders centered
inside each viewport at each `size`.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the open two-button dialog (destructive +
cancel) at `size="regular"` on Chromium across the five viewport widths, plus
`focused` and `action-disabled` per-state baselines. The light+dark scheme split,
the `size` sweep, and device-emulated `ios`/`ipados` projects are a v0.1
follow-up, consistent with Toggle / Alert.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the open two-button dialog is
   captured on Chromium across the 5 viewport widths, plus `focused` and
   `action-disabled` per-state baselines, with `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. Dialog composes the shared `<Overlay>` + `<Modal>` primitives — it introduces
   **no bespoke portal, scrim, or focus trap** (§16); `ref` forwards a
   `Ref<HTMLDivElement>` to the `role="dialog"` card; controlled mode is entered
   iff `open !== undefined`; every `DialogAction` carries a stable
   consumer-supplied `id` (duplicate / empty = dev error); no inherited prop is
   silently discarded.
6. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `controlled_props`, `material_presentational_only`,
   `size_sized_controls_only`, `component_sizes`, `padding_symmetry`,
   `no_raw_css_units`, `token_refs_exist`, `css_namespaced`, `state_coverage`,
   `story_sections`, `no_story_styling`, `tsdoc_presence`, and `mutation_probe`
   are all green.
7. Cross-model adversarial review on the diff returns no Major+ findings, or each
   is annotated `won't-fix` with an ADR pointer.

## Out of scope

- **Dialog ↔ Alert reconciliation** — this spec frames Dialog as the generic
  promotion of the internal Modal with Alert as its preset; whether Alert is
  later refactored to compose Dialog (or stays parallel) is deferred to the
  boundary decision (open question 1).
- **`fullscreen` / `dynamic` card sizes** — the Modal extremes are not surfaced
  on Dialog's `size` axis; full-screen presentation is `Sheet` territory.
- **Bottom-sheet / anchored presentation** — that is `ActionSheet` (LQ-729) /
  `Sheet`; Dialog is always centered + modal.
- **Multiple accessory controls / arbitrary form layout** — the accessory slot
  takes one small nested control; a full form belongs in a `Sheet` / `Form`.
- **Value threading** — Dialog is not value-bearing; a nested accessory owns its
  own value. Dialog exposes no `value`/`checked`.
- **Custom per-button tinting** — actions use the role palette
  (`default · cancel · destructive`); arbitrary per-action tint is deferred.
- **Non-modal / inline dialogs** — Dialog is always modal (Overlay-backed); an
  inline notification is a separate component (`Banner`).
- **Motion capture** — the enter/exit scale-fade is locked from Overlay + HIG/
  ADR-0005, not from a captured mid-transition frame (open question 3).

---

**Spec status:** DRAFT — awaiting human sign-off (unlocked; no `spec.lock`).
**Author:** spec-writer · 2026-07-16 · LQ-audit-phase-5


### Viewport fitting

The existing size widths remain when they fit. Dialog caps its content-box width
and height using the dynamic viewport, the Overlay's independent symmetric
space-20 inset, and the card's own overridable padding. Size rules permit the
card to shrink below min-content. A card and direct-slot ResizeObserver enables
vertical scrolling only when content exceeds the bounded height, so body and
actions remain reachable while fitting cards retain their unclipped glass edge.
The observation disconnects on teardown; the public ref remains stable. Two-action rows wrap under intrinsic label
pressure rather than introducing a new viewport breakpoint. This does not
change typography, material, colours, action order or modal focus ownership.
