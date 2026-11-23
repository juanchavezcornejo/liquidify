# Tooltip

A presentational, transient, **non-interactive** descriptive overlay rendering
Apple's Liquid Glass material via the glass engine, with HIG-driven fidelity
across iPadOS 26 and macOS 26 (there is no iOS primitive). The web analogue of
SwiftUI's `.help(_:)` view modifier (and UIKit `UIToolTipInteraction` / AppKit
`NSView.toolTip`).

> **Draft status — design-driven, no simulator reference.** Tooltip has no iOS
> UIKit control and no SwiftUI Tooltip view, so HIG is the design-intent
> authority (ADR-0005) and the SwiftUI/UIKit API is the naming surface only.
> Precedent for a design-driven build without a sim capture: DatePicker
> (LQ-738). Every render / material / motion / timing claim below is an
> **inference** (marked); no pixel or millisecond value is invented — the
> proposed geometry/delay tokens are declared with `value TBD` and resolved in
> `@liquidify/tokens`, never inlined. Whether to ship Tooltip at all, and on
> which platform basis, is the human checkpoint (Open questions §1).

## Purpose

A short glass label that floats next to a trigger while the pointer **hovers**
it or the trigger holds **keyboard focus**, describing that trigger — the web
analogue of SwiftUI's `.help(_:)` (macOS / iPadOS-with-pointer) and UIKit's
`UIToolTipInteraction` (iPadOS 16+). It is a **presentation surface**, not a
value-bearing control: there is no `value` / `checked` axis, only an *optional*
open-state presentation triad; the primary driver is hover/focus, not a click.

Tooltip is the **non-interactive, hover-driven sibling of `Popover`**. Both
compose the shared `Popup` primitive (`src/shared/popup.tsx`, LQ-726) for
portal-out-of-`overflow`, collision-aware positioning, viewport-padding, and the
`color-scheme` re-stamp. The three load-bearing
differences from Popover are:

1. **Content is text-only.** A Tooltip carries a short `label` (a `ReactNode`
   that is text/inline, never focusable), not Popover's arbitrary `children`.
2. **It is never focusable and never in the tab order** — focus stays on the
   trigger the whole time (WAI-ARIA APG Tooltip).
3. **Its trigger↔surface ARIA linkage diverges from Popup's default.** A tooltip
   panel is `role="tooltip"` and the trigger references it with
   **`aria-describedby`** — it **must not** advertise Popup's default
   `aria-haspopup` / `aria-expanded` / `aria-controls` disclosure triad
   (APG Tooltip). This divergence is the single biggest structural decision —
   see Variants (§ARIA) and Open questions §2.

The label is Apple Liquid Glass — a small rounded-rect frosted card tracking
system appearance (bright near-white frosted in light, charcoal/graphite frosted
in dark), engine-owned through Popup's `GlassPrimitive`; Tooltip never references
glass tokens directly (ADR-0025). It is a **presentational surface**
(`TooltipProps extends PresentationalProps`, ADR-0023): the consumer may choose
the panel's glass `material` (default `frosted`, an inference matching the
anchored-surface family — Open questions §6).

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726) — Tooltip
never opens a bespoke portal (audit §8: overlay-ish components — popover, dialog,
menu, tooltip — MUST compose the shared `Popup` / `Overlay` primitives). Top to
bottom:

- `<Popup.Trigger asChild>` wraps the consumer's `trigger` element (e.g. a
  `<Button>` or icon), merging the trigger seam onto the consumer's own element
  rather than adding a wrapper (ADR-0016). **The trigger's ARIA linkage is
  overridden to the tooltip contract:** it carries **`aria-describedby`**
  pointing at the panel (only while shown, per APG) and does **not** receive
  `aria-haspopup` / `aria-expanded` / `aria-controls`. Whether this is a new
  `Popup` "describedby / tooltip" ARIA mode or a Tooltip-local override of
  Popup's wiring is Open questions §2.
- `<Popup.Content role="tooltip">` is the portalled glass label
  (`.lq-tooltip`), anchored to the resolved `placement` edge of the trigger
  (Popup keeps it beside the trigger after any collision shift). The panel
  carries the frosted card look: a symmetric `--lq-tooltip-pad` inset feeding both axes
  (ADR-0026), a `--lq-radius-*` corner, and a `--lq-tooltip-max-width` ceiling
  (value TBD) so long help text wraps to a few lines rather than a very wide
  strip. It is **not focusable** (`tabIndex` is never set; no interactive
  descendants). Inside it, the consumer's `label` renders as inline text, routed
  through the shared content colour contract (`color="inherit"`, ADR-0028) so it
  picks up the platform label colour (`--lq-color-label-primary-*`: black on
  light, white on dark).

Glass lives on the label panel only (Popup's moving-element rule); the trigger
is glass-free.

The public `ref` is `Ref<HTMLDivElement>` and targets the **semantic root** — the
portalled `role="tooltip"` glass panel (`.lq-tooltip`); it is attached while the
tooltip is shown and `null` while hidden. There are no secondary refs (audit §8:
ref forwarded to a documented semantic root).

Storybook page (`Presentational/Tooltip`) — these are the proposed
**StorySections** (each rendered light + dark, per ADR-0020 / `no_story_styling`;
the dark scheme is the Storybook global toggle, never an in-story provider
wrapper). Because a demo reuses a similar trigger label across stories, every
story and e2e assertion disambiguates triggers by **scoped queries** (a
per-section container / `within`), never by label text.

| StorySection | Owner axis | Shows |
|--------------|------------|-------|
| States & Content | States | `hidden` (trigger only) and `shown` (label, short text) side by side. |
| Placement | Placement | the label anchored on each `placement` edge of the trigger (`top` (default) / `bottom` / `left` / `right`), the panel tracking the anchor. |
| Materials | Material | the label across the `frosted` (default) / `regular` / `clear` glass materials (glass-v2 charter). |
| Controlled | States | a live, controlled label — `open` + `onOpenChange` round-trip through parent `useState`, caption mirrors the presentation state. |

> **StorySection vocab note:** `States & Content` and `Placement` are in the
> sanctioned `STORY_SECTION_VOCAB` (`scripts/checks/story_sections.py`);
> **`Materials` is not yet in the vocab set** (Popover uses it too). Adding
> `Materials` — and any `Focus vs Hover` / `Delay` section — to the VOCAB set is
> a PR gated on human sign-off before `/scaffold` (Open questions §9).

## Variants

Tooltip has **no visual `variant`**; its shape is driven by **content** (the
short `label` text) plus two orthogonal axes: the `placement` (which trigger edge
the label sits on, forwarded to Popup) and the inherited
glass `material`. The `align` axis positions the panel on the cross-axis. None of
these is a `data-variant`.

### ARIA divergence (load-bearing)

Unlike Popover — a `role="dialog"` disclosure whose trigger advertises
`aria-haspopup` / `aria-expanded` / `aria-controls` — a Tooltip is the WAI-ARIA
**Tooltip** pattern: the panel is `role="tooltip"` and the trigger points at it
with **`aria-describedby`** (the tooltip *describes* the trigger). The trigger
never gains the disclosure triad. This is why Tooltip cannot simply inherit
Popup's default trigger wiring; see Anatomy and Open questions §2 for whether
Popup gains a describedby mode or Tooltip overrides it locally.

### SwiftUI → React prop map

Standard `.help(_:)` overloads are the naming surface (the `developer.apple.com`
pages did not render server-side — same limitation the Popover brief recorded;
signatures are the documented SwiftUI declarations, none invented):
`func help(_ textKey: LocalizedStringKey) -> some View` /
`func help(_ text: Text) -> some View` /
`func help<S>(_ string: S) -> some View where S : StringProtocol`.

| SwiftUI / UIKit | React `<Tooltip>` | Notes |
|-----------------|-------------------|-------|
| `.help(_ textKey: LocalizedStringKey)` / `.help(_ text: Text)` / `.help<S>(_ string: S)` / `UIToolTipConfiguration.title` | `label: ReactNode` | The tooltip's text body — mirrors `.help`'s single text argument. **Text / inline only, no focusable descendants** (APG); enforcement is a runtime dev warning (Open questions §8). `label` vs `content` naming is Open questions §8. |
| (the modified view) | `trigger: ReactElement` | The anchored element, merged via `Popup.Trigger asChild` (ADR-0016); receives **`aria-describedby`** (only while shown), **not** the disclosure triad. |
| (system-owned placement) | `placement?: "top" \| "bottom" \| "left" \| "right"` | Forwarded to `Popup`. `placement` names the *trigger* side the panel sits on (Popup-native), with collision auto-flip. Apple exposes no placement API → default `"top"` is an inference (Open questions §4). |
| `attachmentAnchor` (no `.help` analogue) | `align?: "start" \| "center" \| "end"` (`"center"` default) | Popup's cross-axis alignment. |
| (system-owned show delay) | `delay?: number` (ms) | Hover-open delay; keyboard-focus opens immediately (APG). Apple exposes no public value → a token-backed default (`--lq-tooltip-delay`, value TBD) is proposed (Open questions §7). *Inference.* |
| `UIToolTipInteraction` open/close (system) | `open?` / `defaultOpen?` / `onOpenChange?` | Presentation triad (ADR-0015 / ADR-0017) — **optional**; the primary driver is hover/focus, not a controlled click. `open` is controlled iff `open !== undefined` (audit §8). Whether to expose the triad at all is Open questions §5. |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` (ADR-0023) — the label's glass surface (default `frosted`, an inference — no sim; Open questions §6). Materials: `frosted` · `regular` · `clear`. The base is tint-free (no `tint` axis). |
| `.help` supplies the a11y help/hint | `aria-label` / `aria-labelledby` | The label text is the accessible **description** of the trigger (`aria-describedby`), not a name; a supplied `aria-label` names the panel itself only if needed. |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | `TooltipProps extends PresentationalProps<HTMLDivElement>` — forwarded to the semantic root, the portalled `role="tooltip"` glass panel; attached while shown, `null` while hidden. |

Any inherited prop the consumer passes and Tooltip does not model is forwarded to
the semantic root — never silently discarded (audit §8).

## States

| State | Behaviour |
|-------|-----------|
| `hidden` | Only the trigger is rendered; `Popup.Content` returns `null`; the trigger carries **no** `aria-describedby`. `data-state="hidden"`. |
| `shown` | The anchored glass label is portalled beside the trigger on the resolved `placement` edge; the trigger's `aria-describedby` links the `role="tooltip"` panel; the panel's `ref` is attached. `data-state="shown"`. |
| `dismissed` | Pointer-leave of **both** trigger and panel (WCAG 1.4.13 hoverable), focus-out of the trigger, `Escape`, or scroll / anchor-loss hides it, firing `onOpenChange(false)`. Transitional → resolves to `hidden`; focus never moves (it was never on the panel). |

Transition matrix (the FULL set of edges):

| From | Event | To | Side effect |
|------|-------|----|-------------|
| `hidden` | pointer-enter trigger, after `delay` (fine pointer) | `shown` | `onOpenChange(true)` |
| `hidden` | trigger focus-in (keyboard) — immediate, no delay | `shown` | `onOpenChange(true)` |
| `hidden` | `open` prop → `true` (controlled) | `shown` | (consumer-owned; no echo) |
| `shown` | pointer-leave of **both** trigger and panel | `hidden` | `onOpenChange(false)` |
| `shown` | pointer moves from trigger **onto** the panel | `shown` | (stays shown — WCAG hoverable; no event) |
| `shown` | trigger focus-out (blur) | `hidden` | `onOpenChange(false)` |
| `shown` | `Escape` (trigger keeps focus) | `hidden` | `onOpenChange(false)` (WCAG dismissable) |
| `shown` | scroll / resize / anchor-loss | `hidden` | `onOpenChange(false)` |
| `shown` | `open` prop → `false` (controlled) | `hidden` | (consumer-owned; no echo) |
| any | coarse pointer, hover unavailable | (see Interaction §Touch) | hover paths suppressed; focus path only (Open questions §3) |

State is derived from the resolved `open` value (controlled iff `open !==
undefined`, else the `defaultOpen` seed, default `false`) through the shared
`useControllableState` machine, forwarded to Popup as controlled. Every hide path
fires `onOpenChange(false)`; a controlled consumer owns the mount and only
receives the notification. There is **no `disabled` state** — a presentation
surface is not itself focusable; disabling the trigger is the consumer's concern.
There is **no auto-timeout dismissal** (WCAG persistent) — the label stays until
the pointer/focus leaves or `Escape`, stricter than `UIToolTipInteraction`'s
timeout, and this wins on web.

## Sizes

**Not sizable.** `TooltipProps extends PresentationalProps<HTMLDivElement>`
(ADR-0023, ADR-0018) — no `size` axis; geometry is fixed. The label sizes to its
short text content, bounded by a `--lq-tooltip-max-width` ceiling (value TBD) so
long help text wraps rather than forming a wide strip. The scale
`mini · small · regular · large · xlarge` is unused — never propose
`sm` / `md` / `lg`. On coarse pointers the **trigger** hit target clamps up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`.

## Interaction

- **Controlled: no** value axis — Tooltip is a presentation surface, not a
  value-bearing control. It optionally exposes the open-state **presentation
  triad** (ADR-0015 / ADR-0017): `open?: boolean` (controlled — active iff
  `open !== undefined`, audit §8), `defaultOpen?: boolean` (uncontrolled seed,
  default `false`), `onOpenChange?: (next: boolean) => void`. The **primary
  driver is hover/focus**, not a click; the triad is for programmatic override.
  Resolved through the shared `useControllableState` machine and forwarded to
  Popup as controlled. `onOpenChange` fires with the next boolean on every
  show/hide path (hover-in/out, focus-in/out, `Escape`, anchor-loss). Whether to
  expose the triad at all is Open questions §5.
- **Show:** pointer-enter on the trigger after a short **hover delay**
  (`delay` / `--lq-tooltip-delay`), **or** keyboard focus-in on the trigger
  (immediate, no delay — APG). No click / press opens it.
- **Hide:** pointer-leave of **both** the trigger and the panel (WCAG 1.4.13
  hoverable — moving the pointer from trigger onto the label keeps it shown),
  trigger focus-out, `Escape` (trigger keeps focus — WCAG dismissable), or
  scroll / resize / anchor-loss. **No auto-timeout** (WCAG persistent).
- **Pointer (fine):** `pointerenter` on the trigger starts the `delay` timer;
  `pointerleave` that lands outside both trigger and panel cancels/hides. A
  `pointerenter` on the panel while shown holds it open (the hoverable path).
- **Touch / coarse pointer:** there is **no hover on touch**, and Apple's tooltip
  expressions are pointer-only. **Proposed default: suppress the hover path on
  coarse pointers** (`(pointer: coarse) and (hover: none)`) and rely on the
  **focus path** only (a tooltip still shows when its trigger is focused). Whether
  to instead map to long-press is Open questions §3 — no precedent to copy.
- **Keyboard** (via Popup, APG Tooltip): the label shows on trigger focus-in and
  hides on trigger blur; **`Escape` dismisses** it while the trigger **keeps
  focus** (WCAG dismissable). The panel itself is never focusable and never in
  the tab order — `Tab` moves between triggers, never into the label.
- **Motion:** a quiet **fade** (± a small settle), **not** Popover's directional
  `bloom` — a tooltip is an unobtrusive hint, so a plain opacity fade reads more
  faithfully than a scale bloom (inference from HIG "tooltips are subtle,
  transient"; the exact Popup transition token is confirmed at `/implement`
  against Popup's available transitions). The panel is held mounted through the
  exit fade. `prefers-reduced-motion: reduce` collapses both to an instant
  show/hide (Popup's engine idle mode — no component work).

## Accessibility

- **WAI-ARIA Tooltip pattern** (APG "Tooltip", ADR-0019): the panel is
  `role="tooltip"`; the trigger references it with **`aria-describedby`** (the
  tooltip *describes* the trigger) **while shown**. The trigger **must not**
  advertise `aria-haspopup` / `aria-expanded` / `aria-controls` — that is
  Popover's disclosure contract, not a tooltip's (Variants §ARIA; Open
  questions §2).
- **Not focusable:** the tooltip panel never receives focus and is never in the
  tab order (APG). Focus stays on the **trigger** the entire time; a show/hide
  never moves focus.
- **No interactive content:** the label must not contain focusable / interactive
  descendants — a consumer needing that wants a `Popover` (`role="dialog"`), not a
  Tooltip. Enforcement is a **runtime dev warning** when a focusable descendant is
  detected (type is `ReactNode`, so text is not enforced at the type level);
  strictness is Open questions §8.
- **Keyboard:** shows on trigger focus, hides on trigger blur; `Escape` dismisses
  while the trigger keeps focus (WCAG 1.4.13 dismissable).
- **WCAG 1.4.13 "Content on Hover or Focus"** — the three obligations are met:
  **dismissable** (`Escape` without moving the pointer / focus), **hoverable**
  (the hide path keys off leaving *both* trigger and panel, so the pointer can
  travel onto the label), and **persistent** (no auto-timeout — it stays until
  dismissed or the pointer/focus leaves).
- **Accessible name / description:** the `label` text is the accessible
  *description* of the trigger via `aria-describedby`; a supplied `aria-label` /
  `aria-labelledby` names the panel only if a consumer needs it. Any `aria-*` the
  consumer passes is forwarded to the panel root (audit §8 — no
  silently-discarded props).
- **Color-only** (ADR-0019): no role or state is conveyed by colour alone — the
  shown/hidden state is structural (mount + `aria-describedby`), not colour. The
  `-ic` increased-contrast palette is automatic via the token cascade; the
  component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e axe
  gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, and no absolute unit (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`)
anywhere in component source (ADR-0003 / ADR-0025); resolution is via `data-*`
attribute selectors in the shared component CSS, not inline `style` (only the
engine's Popup geometry custom props are written inline by the primitive). Every
proposed geometry / timing token is declared here with `value TBD` and resolved
in `@liquidify/tokens` — never inlined (no sim reference; no invented value).

- **Label panel:** glass surface via Popup's `GlassPrimitive` (engine-owned
  `--lq-glass-*`); the symmetric **`--lq-tooltip-pad`** inset feeding **both**
  block and inline axes (one token, `padding_symmetry`-ready, ADR-0026),
  `--lq-tooltip-max-width` (the long-text wrap ceiling, value TBD), and a
  `--lq-radius-*` corner (matching the anchored-surface family — the exact radius
  token confirmed at `/implement` against Popover / Alert).
- **Content colour:** the `label` inherits the platform label colour —
  `--lq-color-label-primary-*` (black on light, white on dark) — via the
  `color="inherit"` content contract (ADR-0028); Tooltip applies no accent.
- **Timing:** `--lq-tooltip-delay` (hover-open delay, value TBD) plus Popup's
  motion tokens (`--lq-duration-*` / `--lq-easing-*`) driving the quiet fade;
  `prefers-reduced-motion` is handled by the engine idle mode.
- **Anchoring:** Popup's tokens (`--lq-popup-*`, including `--lq-popup-x` /
  `--lq-popup-y` panel offsets) drive collision-aware positioning.
- **Touch:** `--lq-hit-target-touch` (44pt) clamps the **trigger** hit target on
  coarse pointers.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the token
  cascade — every colour token has an `-ic` sibling and the component does
  nothing; it never hand-names an `-ic` colour.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through Popup's `GlassPrimitive`; Tooltip never references glass tokens directly.
Any token gap (including the `value TBD` proposals above) is closed by adding a
semantic token to `@liquidify/tokens` and amending this section — never by
inlining a raw value.

## Platforms

§05 platform precedence — **macOS is the base render, iPadOS overrides**; there
is **no iOS phone tooltip** (hover does not exist on a phone; the focus-only path
is the fallback — Open questions §3). Per-platform HIG source pages:
macOS — `developer.apple.com/design/human-interface-guidelines/help-tags`
(the AppKit tooltip / help-tag guidance); iPadOS — the same help-tags guidance
governs `UIToolTipInteraction` (iPadOS 16+, pointer only). SwiftUI names the
surface via `.help(_:)`
(`developer.apple.com/documentation/swiftui/view/help(_:)`). The label inverts
per scheme via the engine's `light-dark()` tokens, tracking system appearance
rather than a fixed tone (Colour / material is an inference — no sim frame).

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop. The label renders anchored to
its trigger inside each viewport. `ios` is included for the matrix (the
focus-only path renders there) but hover-open is a no-op on a coarse-pointer
phone (Open questions §3).

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage shows the basic tooltip (label, light + dark)
via the focus path (deterministic, pointer-independent) on Chromium across the
five viewport widths; device-emulated `ios` / `ipados` projects and the
placement × material matrix are a v0.1 follow-up, consistent with Popover and
Toggle.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the shown tooltip (label,
   light + dark) is captured on Chromium across the 5 viewport widths via
   the focus path; e2e triggers are disambiguated by scoped queries, not label
   text.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:` trailer
   present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `controlled_props`, `material_presentational_only`,
   `size_sized_controls_only`, `restricted_colors`, `no_raw_css_units`,
   `token_refs_exist`, `css_namespaced`, `padding_symmetry`, `tsdoc_presence`,
   and `mutation_probe` are all green (Tooltip extends
   `PresentationalProps<HTMLDivElement>`, declares no `tint` / `size`, and
   forwards `ref` as `Ref<HTMLDivElement>` to the `role="tooltip"` panel).
6. The panel renders `role="tooltip"`, the trigger carries `aria-describedby`
   (and **not** `aria-haspopup` / `aria-expanded` / `aria-controls`) while shown,
   `open` is controlled iff `open !== undefined`, and no inherited prop is
   silently discarded (audit §8).
7. WCAG 1.4.13 is satisfied: `Escape` dismisses without moving focus (trigger
   keeps focus), the pointer can travel from trigger onto the label without it
   hiding (hoverable), and there is no auto-timeout (persistent) — each has a
   covering test.

## Out of scope

- **Shipping decision / platform basis** — whether `@liquidify/react` ships a
  Tooltip at all, and on which basis (there is no iOS primitive and no sim
  fidelity oracle), is the **human checkpoint** (Open questions §1), not settled
  by this draft.
- **`size` axis** — excluded; the label sizes to content with a max-width ceiling
  (PresentationalProps, ADR-0023). No `sm` / `md` / `lg`.
- **`tint` axis** — Tooltip is tint-free; the label is a neutral frosted surface
  and the text owns its own (inherited label) colour.
- **Interactive / focusable content** — a Tooltip carries text only; a surface
  with buttons, links, or a focus trap is a `Popover` (`role="dialog"`) or a
  future `Dialog`, not a Tooltip (APG).
- **Auto-timeout dismissal** — the `UIToolTipInteraction` timeout is deliberately
  dropped; the web tooltip is persistent until pointer/focus leaves or `Escape`
  (WCAG 1.4.13). No timed auto-hide.
- **Long-press / touch gesture** — coarse-pointer behaviour beyond the focus-only
  fallback (e.g. long-press to reveal) is deferred pending Open questions §3.
- **Compound `Tooltip.Trigger` / `Tooltip.Content` API** — v1 proposes the single
  `label` + `trigger` prop shape (mirroring `.help(text)`); a compound
  subcomponent API (mirroring Popover) is deferred (Open questions §8).
- **A dedicated "tooltip" glass material** — v1 defaults to `frosted`; a distinct
  lighter/vibrant material echoing the historical macOS tooltip is deferred
  pending a design call (Open questions §6).
- **GPU shader passes** — CSS/SVG only (ADR-0011); the fade is the engine's
  custom-property motion, no shader.

---

**Spec status:** DRAFT (unlocked) — awaiting human sign-off · LQ-audit-phase-5

### Trigger composition contract correction (P2 O-14)

`trigger` must be one interactive/focusable React element. Native controls and
Liquidify Button/Link are supported. A custom component must forward injected
props and its DOM ref. Text, null, arrays, and Fragments are not supported. The
`ReactElement` compiler type cannot prove DOM/ref forwarding or reject Fragments;
the single-element Slot runtime guard remains authoritative for untyped callers.
This narrows previously compiling calls that already failed at runtime; body and
label slots retain their existing ReactNode contracts.


### Invalid delay values

Hover delay accepts finite milliseconds from0 through2147483647, including
fractional milliseconds. Negative, nonfinite or larger values use the existing
500ms default. Keyboard focus still opens immediately; normalization introduces
no warning layer and does not alter focus/hover visibility ownership.
