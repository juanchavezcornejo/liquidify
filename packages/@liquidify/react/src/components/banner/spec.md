# Banner

An inline, non-modal status / notification bar rendering Apple's Liquid Glass
material via the glass engine, with SwiftUI-grade fidelity across iOS 26,
iPadOS 26, and macOS 26. **Design-driven** (no `BannerDemo.swift` / no SwiftUI
`Banner` type exists): the surface is synthesised from the closest Apple
vocabulary — `Label(_:systemImage:)`, `Image(systemName:)` status glyphs, and
glass materials — plus the WAI-ARIA APG **Alert** pattern and the library's
`Alert` / `EmptyState` presentational precedents. It is the inline counterpart
that `Alert`'s spec explicitly defers to (alert/spec.md §"Out of scope →
Non-modal / inline banners").

## Purpose

A persistent, in-flow bar that surfaces a short status or notification without
blocking the page: a **status glyph**, a **title**, an optional secondary
**message**, an optional row of trailing **actions**, and an optional
**dismiss** control. Unlike `Alert`, Banner is **non-modal** — no scrim, no
focus trap, no centering, no `Overlay` composition; it lives in normal document
flow. It is the design-driven analogue of a SwiftUI `Label` + system status
`Image(systemName:)` presented as a notification bar (there is no one-to-one
SwiftUI `Banner` initialiser to mirror — see the SwiftUI → React prop map).

Banner is a **presentational surface** (`BannerProps extends
PresentationalProps`, ADR-0023): the consumer may choose the bar's glass
`material`, unlike an interactive control whose material is fixed. It is
**not value-bearing** — it exposes the presentation (open) triad, not a value
triad (ADR-0015), exactly as `Alert` does for its modal state.

## Anatomy

A single-row (wrapping-tolerant) horizontal glass bar spanning the width of its
container, corner-radiused, with symmetric internal padding from one
`--lq-banner-pad` token (ADR-0026). Unlike `Alert`, Banner does **not** compose
`Overlay` / `Modal` — it is an inline `<div>` in document flow, so it owns its
own semantic root directly. Left-to-right slots:

- **Status glyph** (leading, `.lq-banner-glyph`) — an `<Icon>` rendering the
  `status` default symbol (`info.circle` / `checkmark.circle` /
  `exclamationmark.triangle` / `xmark.octagon`), or a consumer-supplied `icon`.
  Monochrome, tinted by the status accent colour. The same accent also tints
  the translucent surface wash, perimeter ring, rail, and action pills. `aria-hidden="true"` when severity is also carried in the
  title/message text (the recommended contract); otherwise labelled — see
  Accessibility.
- **Text stack** (`.lq-banner-text`) — `title` (primary, semibold) over an
  optional `message` (secondary). Routed through the shared `TextLabel` guard
  (ADR-0028): title takes a `body` / `semibold` / `primary` default when a
  message is present, a single-line `body` / `primary` default when title-only;
  `message` takes `footnote` / `secondary`. `labelProps` / `messageProps`
  spread **last** over those computed defaults, so a consumer typography
  override wins.
- **Actions** (trailing, optional, `.lq-banner-actions`) — an inline row of
  shadowless tonal `<Button variant="plain">` pills (the same `.lq-alert-action`
  fill vocabulary), keyed by each action's stable, consumer-supplied `id`
  (never `role+label`). Inline, never stacked (a banner is a bar, not a dialog);
  if space is tight the row wraps below the text stack.
- **Dismiss** (trailing-most, optional, `.lq-banner-dismiss`) — an `xmark`
  icon-button rendered when `dismissible`; activation fires the open triad's
  `onOpenChange(false)`.

Glass lives on the **bar only** — never on the individual action / dismiss
buttons (tonal, flat), mirroring Alert's "glass on the card only" rule. The
public `ref` is `Ref<HTMLDivElement>` targeting this bar `<div>` — the semantic
root carrying the a11y role; it is attached while `open` and `null` while
dismissed.

Storybook page (`Presentational/Banner` — the `story_sections` checker only
sanctions the `Controls/` / `Presentational/` categories; Banner is a
presentational surface per `PresentationalProps`, so it lives under
`Presentational/`, not a `Feedback/` category) — the locked **StorySections** (titles drawn
from `STORY_SECTION_VOCAB`), each rendered light + dark:

| StorySection     | Owner axis | Shows |
|------------------|-----------|-------|
| States & Content | States    | `open` with title-only, title+message, and title+message+actions+dismiss, side by side; plus a `action-disabled` action. |
| Styles           | Variants  | the five `status` severities (`info · success · warning · error · neutral`), each with its default glyph + accent. |

## Variants

Banner has no visual `variant` axis of the Slider kind; its shape is driven by
**content** (title-only vs. title+message, presence of `actions`, presence of
`dismissible`) and by the **`status`** severity axis, which selects the default
glyph and accent colour across the translucent surface wash, perimeter ring,
rail, glyph, and action pills. This shipped treatment departs from ADR-0019's
glyph/edge-only default while retaining glyph shape and text alongside colour. The orthogonal glass `material` is inherited
from `PresentationalProps`.

`status?: "info" | "success" | "warning" | "error" | "neutral"`, default
`"info"`, resolved via a `data-status` attribute selector in CSS.

### SwiftUI → React prop map

There is **no SwiftUI `Banner` type** to map one-to-one. The rows below are
*analogues* — the closest Apple construct for each React prop, not literal
initialisers — flagged explicitly per the design-driven brief.

| Closest SwiftUI construct | React `<Banner>` | Notes |
|---------------------------|------------------|-------|
| `Label(_ title:, systemImage:)` | `title: string` (+ `icon?`) | the icon+title pairing; `title` is required and is the accessible name |
| `Image(systemName:)` status glyph | `icon?: string \| ReactNode` | Supplied decorative ReactNode; strings render literally, use `<Icon name="info.circle" />` for a registry glyph; when omitted a **status-default glyph** is derived from `status` |
| `Text(_:)` (secondary line) | `message?: string \| ReactNode` | optional secondary copy; the `aria-describedby` target |
| `Image(systemName:)` severity family | `status?: "info" \| "success" \| "warning" \| "error" \| "neutral"` | severity axis; drives the default glyph and accent across the wash, ring, rail, and action pills, and the a11y role (see Accessibility) |
| `Button(_:action:)` in a trailing slot | `actions?: BannerAction[]` | `{ id, label, role?, onClick?, disabled?, closesOnClick? }`; each carries a stable, consumer-supplied `id` — rows key by `id` (never `role+label`), duplicate labels are supported, a duplicate `id` is a dev-time error |
| `Button.id` (collection identity) | `BannerAction.id: string` | required; the React key + collection identity (audit §16) |
| `Button(role: .destructive)` | `BannerAction.role: "destructive"` | red label (`--lq-color-action-destructive`); reuses Alert's role palette |
| `Button(role: .cancel)` | `BannerAction.role: "cancel"` | neutral bold label |
| `Button(…).disabled(_:)` | `BannerAction.disabled?: boolean` | Shape N — native `disabled` on `<Button>`, no `aria-disabled`; hard-suppressed (no `onClick`) |
| (undo-style coupling) | `BannerAction.closesOnClick?: boolean` | opt-in per-action close; default `false` — banner actions do **not** auto-close (unlike Alert; resolved Q5 — iOS-faithful: an inline status bar's action does not implicitly dismiss it) |
| dismiss gesture (analogue only) | `dismissible?: boolean` | renders the trailing `xmark` control; default `true` (resolved Q4 — orchestrator decision, 2026-07-16) |
| `isPresented: Binding<Bool>` (analogue) | `open` / `defaultOpen` / `onOpenChange` | presentation (open) triad (ADR-0015); **not** a value triad — Banner holds no `value` |
| `.font(_:)` / `.foregroundStyle(_:)` on the title | `labelProps?: LabelProps` | shared `Pick<TextProps,…>`; spread **last** into the title `TextLabel` (ADR-0028) |
| `.font(_:)` / `.foregroundStyle(_:)` on the message | `messageProps?: LabelProps` | spread **last** into the message `TextLabel` |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` — the bar's glass surface; the engine material remains visible beneath the status accent wash |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | forwarded to the semantic root (the bar `<div>` carrying the a11y role); attached while `open`, `null` while dismissed |

## States

| State | Behaviour |
|-------|-----------|
| `closed` / dismissed | Nothing rendered (`open=false`). No scrim, no unmount side effects beyond the bar itself. |
| `open` | The bar is rendered inline in normal document flow (non-modal — no scrim, no focus trap). `open=true`. |
| `status: info \| success \| warning \| error \| neutral` | Selects the default glyph and accent across the wash, ring, rail, and action pills. Orthogonal to `open`; drives the a11y role (Accessibility). |
| `action-press` | An action's `onClick` runs **once**; the banner stays open unless that action set `closesOnClick: true` (then `onOpenChange(false)` fires once, after `onClick`). |
| `action-disabled` | An action with `disabled: true` is **Shape N**: a native `disabled` `<Button>` — dimmed (`--lq-opacity-muted`), removed from tab order, not activatable — with **no `aria-disabled`** and hard suppression (no `onClick`). |
| `dismissed` | The dismiss control (or the consumer clearing `open`) fires `onOpenChange(false)`; the bar collapses / unmounts. |

Transition matrix (the full set):

| From | Trigger | To | Fires |
|------|---------|----|-------|
| `closed` | consumer sets `open=true` (or `defaultOpen=true` seed, or an appearance event) | `open` | — (mount) |
| `open` | dismiss-control press | `closed` | `onOpenChange(false)` once |
| `open` | consumer clears `open` (controlled) | `closed` | — (consumer already knows) |
| `open` | action press, `closesOnClick` unset/false | `open` | `onClick` once (no close) |
| `open` | action press, `closesOnClick: true` | `closed` | `onClick` then `onOpenChange(false)`, once each, in order |
| `open` | disabled action press | `open` | — (hard-suppressed) |

State is derived from the resolved `open` value — controlled when `open !==
undefined` (audit §8), otherwise seeded by `defaultOpen`. There is **no** value
state; the `status` axis is orthogonal presentation, not a state the component
transitions between.

## Sizes

**Not sizable.** `BannerProps extends PresentationalProps` (ADR-0023) — no
`size` axis; geometry is content-driven (the bar's height follows its content),
mirroring `Alert` and `EmptyState`. Per ADR-0018 a non-sizable component omits
the `size` axis entirely — there is no `mini` / `small` / `regular` / `large` /
`xlarge` and no `BannerSize` type. On coarse pointers the hit target of each
action / dismiss button clamps up to `--lq-hit-target-touch` (44pt) via
`(pointer: coarse) and (hover: none)`, as in Alert.

A density / prominence axis (compact vs. comfortable) is a *possible* future
knob — it would be a **separate** `density` prop, explicitly **not** the
`SIZE_SCALE`, and Banner would stay non-sizable — but v1 ships a single density
(resolved Q3 — library-consistency: deferred, no `density` prop in v1).

## Interaction

Action callbacks receive `React.MouseEvent<HTMLButtonElement>` through `onClick`.
Calling `event.preventDefault()` cancels automatic dismissal. Returned promises
are not awaited. Disabled actions invoke no callback.

- **Controlled: no** value axis — Banner is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015): `open` (controlled), `defaultOpen` (uncontrolled seed, default
  `true` — a banner passed no `open` renders visible; resolved Q4),
  `onOpenChange(next: boolean)`. Controlled mode is entered when `open !==
  undefined` (audit §8); otherwise `defaultOpen` seeds internal state.
  `onOpenChange` always fires with the next boolean on every close path.
- **The bar itself has no press state** and no key handlers of its own (APG
  Alert: an alert must not move or trap focus). Only the action buttons and the
  dismiss control are interactive, delegating to `<Button>` / icon-button press
  feedback.
- **Action press** (pointer or keyboard) runs the action's `onClick` **once**.
  Unlike Alert, a banner action does **not** auto-close by default (a "Retry"
  banner persists after activation). A per-action `closesOnClick: true` opts in
  to undo-style close: `onClick` runs, then `onOpenChange(false)` fires once, in
  that order (charter §8 callback contract). A `disabled` action emits neither.
- **Dismiss press** fires `onOpenChange(false)` **once**.
- **No auto-dismiss by default.** WCAG 2.2.3 and APG *Alert* require that alert
  content not disappear automatically; an inline banner defaults to
  **persistent**. Timed auto-dismiss is out of scope for v1 (it conflicts with
  `role="alert"` semantics and would be permissible only for the polite
  `status` severities — resolved Q4, deferred).
- **Motion:** entrance animates in (opacity + a short slide / height-collapse)
  and exit reverses, rather than popping; durations from the library's
  `--lq-duration-*` / `--lq-easing-*` motion tokens; the *shape* is a fade +
  translate/height transition (HIG-standard, inferred — no render truth).
  `prefers-reduced-motion: reduce` collapses to an **opacity-only** cross-fade
  (no slide / height animation).
- **No silently-discarded inherited props** (audit §8): `className`, `style`
  (custom-prop only), `id`, and `data-*` land on the bar root; unknown DOM
  props are forwarded, not dropped.

## Accessibility


### Consumer-owned text contract
The built-in dismiss control requires dismissLabel unless dismissible is false.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

Design intent from the WAI-ARIA APG **Alert** pattern (fetched) + HIG-standard
notification guidance (HIG *Notifications* page JS-shelled, marked inferred).
This was the key open-design surface — resolved Q1 (iOS-faithful-first: the
sim/HIG severity vocabulary maps directly onto the APG `alert` / `status`
split below; adopted as specified, no further confirmation gate).

- **Live-region role by severity** (resolved Q1):
  - `warning` / `error` → **`role="alert"`** (implicit `aria-live="assertive"`;
    announced immediately). A dynamically-rendered alert is auto-announced and
    must **not** disappear automatically (WCAG 2.2.3).
  - `info` / `success` / `neutral` → **`role="status"`**
    (`aria-live="polite"`; announced without interrupting).
  - A **static** banner (present at page load, not dynamically raised) is a
    labelled **`role="region"`** with `aria-label` / `aria-labelledby` → title —
    **not** a live region (APG: alerts present before load completes are not
    announced). Selected by a `live={false}` (or `static`) prop escape hatch.
- **The bar container is not focusable** and has no key handlers of its own
  (APG: alerts must not move or trap focus). `tabIndex` is never set on the root.
- **Actions & dismiss** are standard buttons (APG Button pattern): reachable by
  `Tab`, activated by `Enter` / `Space`. Focus order = DOM order: title /
  message (non-focusable) → actions (source order) → dismiss (trailing-most).
  Dismiss renders trailing-most, after actions (resolved Q6 — matches the
  Anatomy slot order above).
- **On dismiss**, focus must not be orphaned: focus moves to a sensible sibling
  / the element that logically follows the banner, falling through to `body`
  only if no better target exists (resolved Q6).
- **Accessible name** is the `title` (`aria-labelledby` → title id); the
  `message` is associated via `aria-describedby` → message id.
- **Status glyph is decorative** (`aria-hidden="true"`) when the severity is
  also conveyed in the title / message text (the recommended contract). If
  severity is *only* visual, the glyph needs an accessible label — but per
  ADR-0019 the meaning is carried by the glyph shape + title text, never colour
  alone. A visually-hidden severity prefix ("Error: …") in the accessible name
  is proposed so screen-reader users get severity without the glyph (resolved
  Q1 — deferred to a future release; v1 relies on glyph + title text only).
- **Dismiss button** carries an accessible name (consumer `dismissLabel`,
  consumer-overridable), not just the `xmark` glyph.
- **Color-only** (ADR-0019): severity is conveyed by glyph shape + text, not
  colour alone — satisfied by construction. The `-ic` increased-contrast palette
  is automatic via the token cascade; the component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (ADR-0003 / ADR-0025); resolution is via `data-*` attribute
selectors, not inline `style` (only the engine's lens/custom-prop carve-out via
`GlassPrimitive` is inline).

- **Bar surface:** glass surface via `GlassPrimitive` (engine-owned
  `--lq-glass-*`), `material` defaulting to `regular` (`prop ?? <Material
  default> ?? "regular"`); a translucent status-accent wash is mixed over the
  engine's material fill, preserving the underlying glass. `--lq-radius-*` corner radius; `--lq-shadow-presentational`
  elevation.
- **Padding:** one symmetric `--lq-banner-pad` token (built from `--lq-space-*`)
  feeds **both** axes (ADR-0026, `padding_symmetry`-ready); `--lq-banner-gap`
  (glyph ↔ text ↔ actions gap) from `--lq-space-*`.
- **Title:** routed through `TextLabel`; message present → `variant="body"`
  `weight="semibold"` `color="primary"` → `--lq-color-label-primary`;
  title-only → `variant="body"` `color="primary"`. `labelProps` spreads last.
- **Message:** routed through `TextLabel`, `variant="footnote"`
  `color="secondary"` → `--lq-color-label-secondary`. `messageProps` spreads last.
- **Severity accent** (surface wash, perimeter ring, rail, glyph, and action pills):
  - `info` → `--lq-color-system-blue-default`
  - `success` → `--lq-color-system-green-default`
  - `warning` → `--lq-color-system-orange-default` (resolved Q2 — orchestrator
    decision, 2026-07-16: system orange, matching iOS `.systemOrange` warning
    idiom, over yellow)
  - `error` → `--lq-color-system-red-default`
  - `neutral` → `--lq-color-label-secondary`
- **Action pill:** composes `<Button variant="plain">` — shared
  accent-tinted `--lq-banner-control-fill`, `--lq-radius-pill`, and `--lq-space-*`
  inset. Ordinary labels use the severity accent; destructive labels retain
  `--lq-color-action-destructive`.
  `disabled` dims via `--lq-opacity-muted`.
- **Dismiss glyph:** `--lq-color-label-secondary`.
- **Separator** (if drawn between text and actions): `--lq-color-separator`.
- **Motion:** `--lq-duration-*` / `--lq-easing-*` for the enter/exit fade +
  slide/height transition.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling and the component does
  nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through `GlassPrimitive`; Banner never references glass tokens directly. Any
token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp on the action / dismiss buttons is the iOS override; both light and dark
schemes are required). System status colours resolve per theme via the
`-light` / `-dark` token pairs; the title flips primary (near-black ↔
near-white) per scheme. Source: HIG *Notifications* / status-communication
guidance (JS-shelled — design intent inferred, ADR-0005) plus the
`Alert` / `EmptyState` presentational precedents.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `size` prop (Banner has none). The bar
renders at its single content-driven geometry inside each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the open `info` banner (title + message +
one action + dismiss, light + dark) on Chromium across the five viewport
widths, plus per-severity (`warning` / `error` → `role="alert"`; `success` →
`role="status"`) and `action-disabled` baselines. Device-emulated `ios` /
`ipados` projects are a v0.1 follow-up, consistent with Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the open `info` banner (title
   + message + action + dismiss, light + dark) is captured on Chromium across
   the 5 viewport widths, plus per-severity and `action-disabled` baselines,
   with `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. `role` is derived from `status` per the Accessibility matrix
   (`warning` / `error` → `alert`; `info` / `success` / `neutral` → `status`;
   `live={false}` → `region`), asserted in unit tests.
6. Controlled mode is entered iff `open !== undefined` (audit §8); `onOpenChange`
   fires exactly once per close path (dismiss, or `closesOnClick` action);
   a plain action press does **not** fire `onOpenChange`.
7. Every `BannerAction` renders keyed by its consumer-supplied `id`; a duplicate
   `id` is a dev-time error; two actions may share a `label`.
8. `ref` is forwarded as `Ref<HTMLDivElement>` to the bar root (the element
   carrying the a11y role), attached while `open` and `null` while dismissed.
9. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `controlled_props`, `material_presentational_only`,
   `size_sized_controls_only`, `restricted_colors`, `contrast_color_only`,
   `padding_symmetry`, `no_raw_css_units`, `token_refs_exist`, `css_namespaced`,
   `state_coverage`, `no_story_styling`, `tsdoc_presence`, and `mutation_probe`
   are all green (Banner extends `PresentationalProps`, declares no
   `size` / `value`, and forwards `ref` as `Ref<HTMLDivElement>`).

## Out of scope

- **Toast / transient presentation** — Banner is strictly inline-in-flow. A
  separately-positioned, stacking, auto-timed **toast** is a future sibling
  component, not a Banner variant (resolved Q7 — orchestrator decision,
  2026-07-16: inline-in-flow only for v1, no toast presentation).
- **Modal presentation** — that is `Alert` (Overlay-backed, scrim + focus trap).
  Banner never composes `Overlay` / `Modal` and mounts no portal; it is inline
  by construction (audit §16: overlay-ish components compose the shared
  primitives — Banner is deliberately *not* overlay-ish, so it composes neither).
- **Timed auto-dismiss** — deferred; conflicts with WCAG 2.2.3 / `role="alert"`
  and is at most permissible for polite `status` severities (open Q4).
- **`size` axis** — excluded (PresentationalProps, ADR-0023); geometry is
  content-driven.
- **`density` axis** (compact vs. comfortable) — a single density ships in v1; a
  future `density` prop (explicitly not `SIZE_SCALE`) is deferred (open Q3).
- **Alternative status treatments** — any future change to the shipped accent
  wash, ring, rail, or action fills requires a separate design decision. The
  current component uses the registered `Icon` glyphs and the status treatment
  described under Geometry & material; this cleanup does not restyle either.

---

**Spec status:** LOCKED (design-driven; open design questions Q1–Q7 resolved
by orchestrator decision, 2026-07-16 — iOS-faithful-first, library-consistency
-second, per ADR-0014 / ADR-0027) · LQ-audit-phase-5. `spec.lock` re-signed
after resolution.

### Icon slot contract correction (P2 O-13)

Both `icon` and `dismissIcon` render their supplied ReactNode unchanged. A string
such as `"info.circle"` is literal text, not a name lookup. Use an explicit
`<Icon name="info.circle" />` or `<Icon name="xmark" />` for a registered glyph.
Omitted slots keep the existing status-default and dismiss glyphs. The leading
slot remains decorative, and custom dismiss content retains `dismissLabel` as
the control's accessible name. No rendering or accepted type changes are made.
