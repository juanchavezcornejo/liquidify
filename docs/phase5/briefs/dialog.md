# Dialog — behaviour brief

Authoritative behaviour synthesis for the new `dialog` component. Source of
render truth: the demo-app **"Alert"** screen on iPhone 17 Pro / iOS 26.5
simulator (light + dark, diagonal background), frames under
`refs/sim/dialog/{light,dark}/`. Design-intent authority: Apple HIG
(cited inline). Naming authority: `~/Projects/demo-app/Sources/Screens/
Presentation/AlertDemo.swift` + `DemoCatalog.swift`. Read-only pass; no source
touched.

> **Scope flag (read first).** The demo-app's only centered modal-card render is
> the **Alert** screen, and `@liquidify/react` already ships a fully-specced
> `Alert` component (`components/alert/`) that maps `.alert(_:isPresented:
> actions:message:)` 1:1 and composes an internal shared `<Modal>` card
> (`src/shared/modal.tsx`) + `<Overlay>` scaffold (`src/shared/overlay.tsx`).
> This brief treats **Dialog as the generic modal-dialog container** — the
> public promotion of that internal `Modal` primitive (WAI-ARIA `dialog`
> pattern: title + arbitrary body + action footer, a size axis, presentation
> triad), of which **Alert is the rigid preset**. The render truth and SwiftUI
> naming surface are therefore borrowed from the Alert screen; the Dialog↔Alert
> boundary is the #1 open question below.

## Surface anatomy

A blocking, centered modal surface: a dimmed/desaturated backdrop scrim with a
single frosted-glass card floated slightly above vertical center, ~60–65% of
screen width (`light/triggers--simple.png`). The card is the WAI-ARIA
`role="dialog"` host; the scrim is semantics-free and never glass. Card slots,
top to bottom (mirrors the internal `Modal.Header`/`Body`/`Footer`):

- **Header / title** — bold/semibold primary text; the accessible name and
  `aria-labelledby` target. When a body/message is present it renders emphasized
  (title role); title-only cards render more compact with a smaller weight
  (`light/triggers--title-only.png` "Bookmarked" sits directly above "OK",
  visibly tighter than `light/triggers--simple.png`). HIG: an alert/dialog
  always carries a title. [HIG — Alerts, "Keep titles short… every alert needs a
  title"]
- **Body / message** — optional secondary-color, regular-weight text; the
  `aria-describedby` target. Two of five reference states omit it ("Three
  buttons", "Title only"), collapsing the card height (`triggers--three-
  buttons.png` has no message line). For generic Dialog this slot is arbitrary
  content, not just a single `Text`.
- **Accessory / content well** (optional) — one small nested control. Reference:
  the "Rename" text field renders as an inset, flatter, more-opaque grey
  rounded-rect "well" sitting between message and buttons — a materially
  distinct surface from the card glass, not glass-on-glass
  (`light/triggers--with-text-field.png`, `dark/triggers--with-text-field.png`).
- **Footer / actions** — the button row (see Interaction for layout rules). Each
  action is an individually rounded, full-width-or-half tonal pill with its own
  subtle grey fill — NOT a bare text link (`light/triggers--three-buttons.png`
  shows three distinct pill buttons). Glass lives on the card only, never on the
  action pills.

The `ref` targets the dialog card (`<div role="dialog">`), attached while open,
`null` while closed (matches Alert/Modal convention).

## SwiftUI surface

| Facet | SwiftUI (AlertDemo.swift) | Notes |
|---|---|---|
| States | presented / dismissed | driven by `@State private var … : Bool` per instance |
| Presentation | `.alert(_:isPresented:actions:message:)` + message-less overload | `isPresented: Binding<Bool>`, auto-set `false` on any button tap |
| Title | first positional `LocalizedStringKey` | "Saved", "Delete file?", "Rename", "Bookmarked" |
| Message | `message: @ViewBuilder () -> Text` (optional) | omitted in 2/5 examples |
| Actions | `actions: @ViewBuilder () -> View` of `Button`s | 1 · 2 · 3+ buttons |
| Button roles | default (none), `.destructive`, `.cancel` | red for destructive; cancel always paired |
| Accessory | `TextField("Name", text: $name)` inside `actions` | one field only; no secure/multi-field |
| Variants/sizes/tints | **none** | Alert is presentation-only — absent from `VariantGrid.swift` `controlSizes`/`systemTints`/`Stateful`/`SizeSweep`/`TintSweep` |
| Catalog | `case .alert: "Alert"` (`exclamationmark.bubble`), "Presentation" section | via `DemoScreen.alert` → `AlertDemo()` |

Every SwiftUI button dismisses on tap regardless of role (Apple docs, verified);
there is no explicit "close" — dismissal is a side effect of activation.

## API map — SwiftUI → React prop

The source for the spec's `### SwiftUI → React prop map` under Variants. Dialog
generalizes the Alert map (existing `components/alert/spec.md`); differences from
Alert are called out.

| SwiftUI | React `<Dialog>` | Notes |
|---|---|---|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Overlay`; **not** a value-bearing triad → not `controlled_props` value-bearing |
| `titleKey` (title) | `title: string` | required; bold; `aria-labelledby` target |
| `message: () -> Text` | `description?: string` **or** body `children` | secondary; `aria-describedby` target. For generic Dialog the body is arbitrary content, unlike Alert's single-string `message` |
| `actions: () -> View` | `actions: DialogAction[]` | `{ id, label, role?, onPress?, disabled? }`; stable consumer `id` is the React key + collection identity (never `role+label`); duplicate `id` / empty collection = dev error; activation runs `onPress` then closes |
| `Button(role: .destructive)` | `role: "destructive"` | red label `--lq-color-action-destructive` |
| `Button(role: .cancel)` | `role: "cancel"` | the Escape / scrim-dismiss default; see open-question on weight |
| `Button(…).disabled(_:)` | `disabled?: boolean` | native `disabled` on `<Button>`, no `aria-disabled`; hard-suppressed |
| `actions: { TextField(…) }` | `children` (accessory slot) | one small nested control above the footer |
| `.font` / `.foregroundStyle` on title | `labelProps?: LabelProps` | spread **last** over computed default (ADR-0028) |
| `.font` / `.foregroundStyle` on message | `descriptionProps?: LabelProps` | spread **last** |
| (no SwiftUI analogue) | `size?` | **Dialog-only** — the internal `Modal` size axis, absent on Alert (Alert pins `small`). See size conflict below |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` (ADR-0023); card glass surface, tint-free base |
| (no SwiftUI analogue) | `dismissible?: boolean` | gates Escape / scrim dismissal (Overlay), default `true` |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | the dialog card; attached while open, `null` while closed |

Controlled-triad split: the presentation triad is **open-state only**; Dialog is
not value-bearing (no `value`/`checked`). See Controlled/uncontrolled.

## Colour / material

- **Card** — frosted glass via the engine's `GlassPrimitive` (`--lq-glass-*`,
  four-layer, engine-owned; never referenced directly). Reads as a lighter,
  blurred panel distinct from the flat scrim. Light: near-white translucent glass
  (`light/triggers--simple.png`). Dark: charcoal (not pure black) translucent
  glass that still shows the diagonal background faintly bleeding beneath the
  card edge (`dark/triggers--simple.png`). A soft blue-white haze/refraction
  highlight is visible near the card top in both themes
  (`light/triggers--with-text-field.png`, `dark/triggers--with-text-field.png`).
  Consumer-selectable `material` (frosted · regular · clear), default **frosted**
  (PresentationalProps, ADR-0023). Design intent per HIG: alerts/dialogs float on
  a material distinct from the dimmed content. [HIG — Materials]
- **Scrim** — dimmed + desaturated backdrop; content behind greys and stripes
  mute (compare `triggers--base.png` full-strength vs any triggered state).
  `light-dark()`-driven: near-black ink dim in light, near-white in dark
  (Overlay's `--lq-overlay-scrim-opacity`). Never glass.
- **Title** — `--lq-color-label-primary-*`, bold (message present) / lighter
  weight (title-only).
- **Message / description** — `--lq-color-label-secondary-*`, regular weight,
  visibly dimmer (`light/triggers--simple.png`).
- **Action pills** — shared solid tonal grey fill (`--lq-alert-control-fill`
  analogue; darker in light / clearer in dark via `light-dark()`), shadowless,
  `--lq-radius-pill`. Label colour per role: neutral (role-less / `cancel`) →
  `--lq-color-label-secondary-*`; `destructive` → `--lq-color-action-destructive`
  (same red hue in BOTH themes — not scheme-adapted, per
  `dark/triggers--three-buttons.png`).
- **Accessory well** — same solid tonal fill as pills, `backdrop-filter` /
  `box-shadow` removed so it reads flat (a nested "well", not glass-on-glass).
- **`-ic` increased contrast** (ADR-0019) is colour-only, automatic via the token
  cascade; the component references base tokens only.

All colour/geometry from `@liquidify/tokens` `var(--lq-*)`; no raw px or literals
(ADR-0003). No pixel values are asserted here — corner radius and widths are
described qualitatively from frames, to be pinned to tokens at spec time.

## Interaction + motion

- **Two-button layout** — exactly 2 actions render side-by-side in equal-width
  halves, split down the card's horizontal center
  (`light/triggers--destructive-cancel.png`, `light/triggers--with-text-field.png`).
- **Three-plus-button layout** — 3+ actions stack vertically, full-width, in
  declaration order (Save → Discard → Cancel top-to-bottom, no reordering
  observed) (`light/triggers--three-buttons.png`,
  `dark/triggers--three-buttons.png`). HIG confirms stacked layout for 3+
  actions. [HIG — Alerts, button layout]
- **Single-button layout** — one full-width pill below the title/message
  (`triggers--simple.png`, `triggers--title-only.png`).
- **Activation** — pointer or keyboard on an action runs its `onPress` **once**,
  then closes the dialog (`onOpenChange(false)` **once**), in that order. A
  `disabled` action emits neither. Matches SwiftUI's "any button dismisses".
- **Dismissal paths** (via Overlay) — Escape (when `dismissible`), scrim tap,
  or any enabled action press. Each fires `onOpenChange(false)`. Tap inside the
  card does not dismiss. The `cancel` role is the semantic dismissal.
- **Focus** — moves into the card on open (first focusable, else the card),
  trapped while open (Tab / Shift+Tab wrap at ring edges), returns to the
  invoking element on close (Overlay implements this; APG dialog). Background is
  `inert` + `aria-hidden` while open.
- **Motion** — **inferred, not observed.** The driver captured only settled
  static frames; no mid-transition frame pair exists. Per platform convention +
  ADR-0005 and the Overlay implementation: on open the scrim fades in and the
  card zooms from slightly-larger down to actual size while fading in; on close
  the reverse (card grows past actual size, fades out, scrim fades). Tokens are
  Overlay's `lq-overlay-*` enter/exit (`--lq-duration-*` / `--lq-easing-*`).
  `prefers-reduced-motion: reduce` collapses both directions to instant
  show/hide (Overlay unmounts at once, no `animationend` wait). Motion is an
  open question (see below).

## Sizes

- **SwiftUI has no size axis** for `.alert` — absent from `VariantGrid.swift`'s
  sweep lists; Alert pins the internal `Modal` to a single small width.
- **`SIZE_SCALE` conflict (must resolve at spec time).** The canonical component
  size vocabulary is `mini · small · regular · large · xlarge` (ADR-0018;
  never `sm`/`md`/`lg`). The internal `Modal` primitive already exposes a
  *different* axis — `small · medium · large · fullscreen · dynamic` — for card
  width. These are **not** the same vocabulary. If Dialog surfaces a public size
  prop it must either (a) map the Modal card-width axis onto `SIZE_SCALE`
  (`small·regular·large` + the `fullscreen`/`dynamic` extremes handled
  separately), or (b) treat card sizing as a non-`SIZE_SCALE` presentation
  concern owned by the shared Modal, keeping Dialog itself non-sizable like
  Alert. Flagged as an open question — do not invent a mapping here.
- **Touch targets** — on coarse pointers each action hit target clamps up to
  `--lq-hit-target-touch` (44pt) per §05 iOS override.

## Accessibility

- **Role** — the card is `role="dialog"` with `aria-modal="true"` (WAI-ARIA
  dialog-modal, ADR-0017). [APG — Dialog (Modal) pattern]
- **Name / description** — `aria-labelledby` → the title (always present);
  `aria-describedby` → the body/description when present (Modal auto-wires these
  from the Header/Body slots; a title-only dialog carries no stale
  `aria-describedby`, and a body-only dialog falls back to `aria-label`).
- **Focus order** — into the dialog on open → trapped cycle over
  accessory + actions in DOM order → back to the invoker on close. [APG — Dialog]
- **Keyboard map** —
  - `Escape` → dismiss (when `dismissible`).
  - `Tab` / `Shift+Tab` → move within the trap, wrapping at the ends; pinned on
    the card when the focus ring is empty.
  - `Enter`/`Space` on a focused action → activate (native `<Button>`).
- **Colour-only** (ADR-0019) — the `destructive` role is conveyed by its **label
  text**, never by red colour alone; `cancel` is the dismissal default. The `-ic`
  palette is automatic via the cascade.
- **Contrast** — follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate downgrades `color-contrast` to a warning, not a failure.

## Controlled / uncontrolled

- **Presentation triad only** (ADR-0015 / ADR-0017): `open` (controlled),
  `defaultOpen` (uncontrolled seed, default `false`), `onOpenChange(next:
  boolean)`. Passing `open` switches to controlled mode; otherwise `defaultOpen`
  seeds internal state. `onOpenChange` always fires with the next boolean on
  every path.
- **Not value-bearing.** There is no `value`/`checked` axis — Dialog is a
  presentation surface, so it is not a value-bearing control for
  `controlled_props`. Any nested accessory control (e.g. a `<TextField>`) owns
  its own value; Dialog does not thread it.
- **Callback ordering** — action press: `onPress` → then `onOpenChange(false)`.
  Escape / scrim: `onOpenChange(false)` only.
- **Dismiss-path invariant** — a well-formed Dialog always retains at least one
  dismiss path; the degenerate configs (empty `actions`, or `dismissible=false`
  with no enabled action) dev-warn (`console.error`), production render
  unchanged.

## Open questions for the human

1. **Dialog ↔ Alert boundary (blocking).** `Alert` already exists and maps
   `.alert(...)` 1:1 off this exact "Alert" screen. Is `dialog` the intended
   **public promotion of the internal `Modal`** (generic titled modal container
   with arbitrary body + size axis, Alert becoming its preset), a **rename** of
   Alert, or a **third** distinct surface? The whole prop shape (arbitrary
   `children` body vs Alert's single-string `message`, presence of a `size` prop)
   hinges on this. No separate demo-app screen exists for a generic dialog.
2. **Size axis vocabulary.** If Dialog is sizable, the internal Modal axis
   (`small·medium·large·fullscreen·dynamic`) collides with `SIZE_SCALE`
   (`mini·small·regular·large·xlarge`, ADR-0018). Decide: map to `SIZE_SCALE`,
   keep card-sizing internal to Modal (Dialog non-sizable like Alert), or amend
   ADR-0018 for presentation surfaces.
3. **Motion/transition.** The enter/exit animation was not captured mid-flight —
   the scale-fade is inferred from platform convention + the existing Overlay
   implementation, not observed. Confirm the spec may lock motion from
   HIG/ADR-0005 + Overlay, or whether a motion-capture pass is wanted.
4. **Accessory-well material.** The nested text-field "well" reads as a flatter,
   more-opaque surface distinct from the card glass
   (`with-text-field.png` frames). Confirm this is a separate `--lq-*` fill token
   (as Alert models it) vs. a plain input reusing Text Field tokens.
5. **Cancel-button emphasis.** No bold/weight distinction was observed between
   `.cancel` and default-role buttons in the 3-button stack
   (`light/triggers--three-buttons.png`). Confirm cancel is visually neutral
   (current HIG) and not a demo-app simplification before locking the role→style
   map. (Note: the existing Alert spec marks `cancel` as **bold** — a direct
   render↔spec conflict to reconcile, per ADR-0027 this is an open question, not
   an auto-win.)
6. **Component name.** The demo-app calls this "Alert" throughout (catalog row,
   heading, description). Confirm "dialog" aligns with `STORY_SECTION_VOCAB` and
   the catalog, given `Alert` already owns that name.
