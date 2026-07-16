# Banner — Behaviour Brief (`/understand`, design-driven)

Component: **banner** — an **inline, non-modal status/notification bar** rendering
Apple's Liquid Glass material via the glass engine. This is the inline counterpart
the `Alert` spec explicitly defers to (alert/spec.md §"Non-modal / inline banners":
"Alert is always modal (Overlay-backed); an inline notification banner is a separate
component").

Reference mode: **design-driven** — there is **no `BannerDemo.swift`** in the demo-app
and no SwiftUI `Banner` control, so there is no simulator render truth. Inputs
synthesised: Apple HIG design intent (ADR-0005; the HIG *Notifications* page is
JS-shelled, so HIG-standard notification guidance below is marked where inferred),
the WAI-ARIA APG **Alert** pattern (fetched), the closest SwiftUI vocabulary
(`Label`, system `Image(systemName:)` status glyphs, glass materials), and the
library's existing presentational precedents (`Alert`, `EmptyState`). Precedent for
building design-driven: DatePicker (LQ-738). No doc-fetcher bundle and no Figma
tokens exist for this component.

Nature: a **presentational, non-value-bearing** surface — a horizontal glass bar
that persists inline in the layout, carrying a **status glyph**, a **title**, an
optional secondary **message**, optional trailing **action(s)**, and an optional
**dismiss** control. It exposes a **dismissal (open) triad**, not a value triad
(ADR-0015). It is `PresentationalProps` (ADR-0023): the consumer may choose the
bar's glass `material`, unlike an interactive control whose material is fixed.

---

## SwiftUI naming surface

There is **no SwiftUI `Banner` type** to map one-to-one. The React surface is
synthesised from the closest Apple constructs; the spec's `### SwiftUI → React prop
map` should present these as *analogues*, not literal initialisers, and flag the
absence explicitly.

| Closest SwiftUI construct | React prop | Notes |
|---|---|---|
| `Label(_ title:, systemImage:)` | `title` + `icon` | The icon+title pairing. `systemImage:` → `icon` (accept an SF-Symbol-style name string and/or a React node). When `icon` is omitted, a **status-default glyph** is derived from `status` (see below), mirroring how iOS notification chrome pairs a symbol with a message. |
| `Text(_:)` (secondary line) | `message?` | Optional secondary copy; string or node. |
| `Image(systemName:)` status glyphs (`info.circle` / `checkmark.circle` / `exclamationmark.triangle` / `xmark.octagon`) | `status?: "info" \| "success" \| "warning" \| "error"` (+ optional `"neutral"`) | Severity axis. Drives the default glyph and the accent colour (icon/edge), **not** a full-surface colour wash — see Colour/material. |
| `Button(_:action:)` in a trailing slot | `actions?: BannerAction[]` | `{ id, label, role?, onPress?, disabled? }`, keyed by stable consumer `id` (mirror `AlertAction`, alert/spec.md §16.6). Trailing, inline (not a stacked footer). |
| `Button(role:)` (`.destructive` / `.cancel`) | `BannerAction.role?` | Reuse Alert's role palette vocabulary. |
| `.presentationDetents` / dismiss gesture (analogue only) | `dismissible?` + the open triad | A leading/trailing `xmark` control when `dismissible` (default `true` — see open Q4). |
| `.foregroundStyle` / `.font` on title / message | `labelProps?` / `messageProps?` | Shared `LabelProps` (`Pick<TextProps,…>`), spread **last** over computed defaults, mirroring Alert (ADR-0028). |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` — the bar's glass surface. Tint-free base (see Colour/material). |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | Forwarded to the semantic root (the bar element). |

**Controlled-triad splits:** the only triad is the **presentation (open) triad**
(`open` / `defaultOpen` / `onOpenChange`), *not* a value triad — Banner holds no
`value`/`checked`/`selected`. See Controlled/uncontrolled.

**Naming reconciliation:** `status` is the synthesised severity axis; keep the
canonical set small and idiomatic (`info · success · warning · error`, optional
`neutral`). Do not invent a numeric prominence scale here — density is open Q3.

---

## Surface anatomy

A single-row (wrapping-tolerant) horizontal glass bar, spanning the width of its
container, corner-radiused, top-to-bottom internal padding from `--lq-space-*`.
Left-to-right slots:

- **Status glyph** (leading) — an `Icon` rendering the `status` default symbol
  (or a consumer `icon`). Monochrome, tinted by the status accent colour. Decorative
  iff the same meaning is carried in text (`aria-hidden`), otherwise labelled — see
  Accessibility.
- **Text stack** — `title` (primary, semibold) over an optional `message`
  (secondary). Routed through the shared `TextLabel` guard (ADR-0028): title takes a
  `body`/`semibold`/`primary` default when a message is present, a single-line
  `body`/`primary` when title-only; `message` takes `footnote`/`secondary`.
  `labelProps` / `messageProps` spread **last**.
- **Actions** (trailing, optional) — an inline row of shadowless tonal
  `Button`s (mirror Alert's `.lq-alert-action` pills), keyed by stable `id`. Inline,
  never stacked (a banner is a bar, not a dialog); if space is tight the actions wrap
  below the text stack (inference; layout, open Q3).
- **Dismiss** (trailing-most, optional) — an `xmark` icon-button when
  `dismissible`; fires the open triad's `onOpenChange(false)`.

Glass lives on the **bar only** — never on the individual action/dismiss buttons
(tonal, flat) — mirroring Alert's "glass on the card only" rule.

The `ref` targets the bar element (the semantic root carrying the a11y role). It is
attached while `open`, `null` while dismissed.

---

## Colour / material

**Glass bar, tint-free base.** The bar is a frosted/regular glass surface
(`PresentationalProps.material`, default resolves `prop ?? <Material default> ??
"regular"`). Following Alert's P0.B6 decision (no full-surface `tint` axis), the
**status severity is carried by the leading glyph colour** and an **optional leading
accent edge**, *not* by washing the whole surface in the status colour — this keeps
the Liquid Glass reading intact and avoids colour-only signalling (ADR-0019: the
glyph shape + title text carry the meaning; colour is redundant reinforcement).

Token mapping (design intent; no pixels asserted — map to tokens, let them resolve
per theme):

| Element | `@liquidify` token intent |
|---|---|
| Bar surface | glass material (`frosted · regular · clear`); base background from the glass engine, not a status colour |
| Title | `--lq-color-label-primary` |
| Message | `--lq-color-label-secondary` |
| Status glyph — `info` | `--lq-color-system-blue-default-*` |
| Status glyph — `success` | `--lq-color-system-green-default-*` |
| Status glyph — `warning` | `--lq-color-system-orange-default-*` (open Q2: orange vs yellow) |
| Status glyph — `error` | `--lq-color-system-red-default-*` |
| Status glyph — `neutral` | `--lq-color-label-secondary` / system-gray |
| Action pill fill | shared tonal grey (as `.lq-alert-action`); `role` recolours the label only (`--lq-color-action-destructive` for destructive) |
| Dismiss glyph | `--lq-color-label-secondary` |
| Separator (if any between text and actions) | `--lq-color-separator` |

**Light↔dark:** title flips primary (near-black ↔ near-white); message/glyph-neutral
stay secondary; system status colours resolve per theme via the `-light`/`-dark`
token pairs. **Refraction/warp** on the bar follows the standard glass surface; no
custom lensing beyond `perf` (inference — no render truth exists to cite).

---

## Interaction + motion

- **Presentational; the bar itself has no press state.** Only the action buttons and
  the dismiss control are interactive (delegated to `Button`/`Icon`-button press
  feedback).
- **Action press** (pointer or keyboard) runs the action's `onPress` **once**. Unlike
  Alert, a banner action does **not** auto-close the banner (a banner persists after,
  e.g., "Retry") — closing is only via the dismiss control or the consumer setting
  `open` (inference; confirm open Q5).
- **Dismiss press** fires `onOpenChange(false)` once.
- **Entrance / exit motion** (HIG-standard, inferred — no render): a banner appearing
  inline should animate in (opacity + a short slide/height-collapse) and out, rather
  than popping. Durations from the library's motion tokens; the *shape* is a fade +
  translate/height transition.
- **Reduced-motion:** collapse to an **opacity-only** cross-fade (no slide/height
  animation), following the library's reduced-motion posture. (Inference — no frame to
  cite.)
- **No auto-dismiss by default.** WCAG 2.2.3 / APG *Alert* require that alert content
  not disappear automatically; an inline banner should default to **persistent**. An
  optional timed auto-dismiss is possible but conflicts with `role="alert"` semantics —
  see open Q4.

---

## Sizes

**Not sizable (proposed).** Mirroring `Alert` and `EmptyState` (both
`PresentationalProps`, no `size` axis, ADR-0018/0023): the bar's height is
content-driven, and there is no SwiftUI `controlSize` analogue for a banner. Per
ADR-0018, if non-sizable the component **omits the `size` axis entirely** — do **not**
propose `mini`/`small`/`regular`/`large`/`xlarge`. Coarse-pointer hit targets on the
action/dismiss buttons still clamp to `--lq-hit-target-touch` (44pt), as in Alert.

A density/prominence axis (compact vs comfortable) is a *possible* future knob but is
**not** the `SIZE_SCALE` and should not be conflated with it — raised as open Q3.

---

## States

| State | Behaviour |
|---|---|
| `closed` / dismissed | Nothing rendered (`open=false`). |
| `open` | The bar is rendered inline in normal document flow (no scrim, no focus trap — it is non-modal). `open=true`. |
| `status: info \| success \| warning \| error \| neutral` | Selects the default glyph + accent colour (glyph/edge only). Orthogonal to `open`. |
| `action-press` | An action's `onPress` runs once; the banner stays open (no auto-close — open Q5). |
| `action-disabled` | A `disabled` action is Shape N (native `disabled` `<Button>`, dimmed via `--lq-opacity-muted`, out of tab order, no `aria-disabled`), mirroring Alert. |
| `dismissed` | Dismiss control (or consumer `open=false`) fires `onOpenChange(false)`; the bar unmounts/collapses. |

Transition matrix: `closed → open` (consumer sets `open`, or an appearance event);
`open → closed` via the dismiss control or the consumer clearing `open`. Every close
path fires `onOpenChange(false)`. State derives from the resolved `open` value
(controlled or `defaultOpen` seed).

---

## Keyboard + accessibility contract

Design intent from the WAI-ARIA APG **Alert** pattern (fetched) + HIG-standard
notification guidance (HIG page JS-shelled; marked inferred). This is the key
open-design surface — see open Q1.

- **Live-region role by severity (inference to confirm — open Q1):**
  - `warning` / `error` → `role="alert"` (assertive; announced immediately). APG: a
    dynamically-rendered alert is auto-announced and must **not** disappear
    automatically (WCAG 2.2.3).
  - `info` / `success` / `neutral` → `role="status"` (`aria-live="polite"`;
    announced without interrupting). APG contrasts these: an alert interrupts, a
    status does not.
  - A banner that is **static** (present at page load, not dynamically raised) is a
    labelled `role="region"` with `aria-label`/`aria-labelledby` → title, **not** a
    live region (APG: alerts present before load complete are not announced).
- **The bar container is not focusable** and has no key handlers of its own (APG:
  alerts must not move or trap focus).
- **Actions & dismiss** are standard buttons (APG Button pattern): reachable by `Tab`,
  activated by `Enter`/`Space`. Focus order = DOM order: title/message (non-focusable)
  → actions (source order) → dismiss (trailing-most). Open Q6: whether dismiss should
  be first or last in focus order.
- **On dismiss**, focus must not be orphaned: move focus to a sensible sibling / the
  element that logically follows the banner, or let it fall through to `body` only if
  no better target exists (inference; open Q6).
- **Title** is the accessible name of the region (`aria-labelledby` → title id);
  **message** is associated via `aria-describedby` → message id.
- **Status glyph is decorative** (`aria-hidden="true"`) **when** the severity is also
  conveyed in the title/message text; if severity is *only* visual, the glyph needs an
  accessible label — but the recommended contract is text-carried severity so the icon
  stays decorative (ADR-0019: never colour/icon alone). Consider a visually-hidden
  severity prefix ("Error:") in the accessible name — open Q1.
- **Dismiss button** needs an accessible name (e.g. `aria-label="Dismiss"`), not just
  the `xmark` glyph.

---

## Controlled / uncontrolled

**Not value-bearing** — Banner exposes **no** `value`/`checked`/`onChange` value
triad. It exposes the **presentation (open) triad** (ADR-0015, as `Alert` does for
its modal state):

- `open?: boolean` — controlled visibility.
- `defaultOpen?: boolean` — uncontrolled seed (default **`true`**: a banner passed no
  `open` renders visible; confirm default — open Q4).
- `onOpenChange?: (next: boolean) => void` — fires with the next boolean on every
  dismissal path.

Passing `open` switches to controlled mode; otherwise `defaultOpen` seeds internal
state (standard React precedence). Because there is no value axis, the `controlled:
yes` marker in the spec's `## Interaction` (which triggers `controlled_props` for a
*value* triad) does **not** apply in the value sense — the open triad is the
presentation-triad convention, same as Alert. The spec-writer should follow Alert's
spec shape here (presentation triad, not value triad).

---

## Open questions for the human

1. **A11y role model.** Confirm the severity→role mapping (`warning`/`error` →
   `role="alert"`; `info`/`success`/`neutral` → `role="status"`; static banner →
   `role="region"`). And: should the accessible name carry a visually-hidden severity
   prefix ("Error: …") so screen-reader users get severity without relying on the
   glyph? (No SwiftUI/sim truth exists — this is a pure design decision.)
2. **Warning colour token.** `warning` → `--lq-color-system-orange-*` or
   `--lq-color-system-yellow-*`? Apple uses both in different contexts.
3. **Density axis.** Is a compact vs comfortable density wanted? If so it is a
   *separate* prop (e.g. `density`), explicitly **not** the `SIZE_SCALE`, and the
   component stays non-sizable. Confirm we ship a single density for v1.
4. **Dismissibility defaults.** Default `dismissible=true`? Default `defaultOpen=true`?
   And do we support a timed auto-dismiss at all — given it conflicts with WCAG 2.2.3 /
   `role="alert"` (would only be permissible for the polite `status` severities)?
5. **Action → close coupling.** Confirm banner actions do **not** auto-close the banner
   (unlike Alert actions, which close). A "Retry" banner typically persists; an
   "Undo" toast typically closes. Which is Banner's contract, and is per-action
   `closesOnPress` wanted?
6. **Dismiss focus order & post-dismiss focus.** Dismiss first or last in tab order,
   and where does focus land after dismissal (next sibling vs `body`)?
7. **Scope vs Toast.** Is a separately-positioned, stacking **toast/transient**
   presentation in scope for this component, or is Banner strictly inline-in-flow and a
   toast is a future sibling component? (Recommend: inline-only for v1.)
