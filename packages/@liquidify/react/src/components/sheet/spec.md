# Sheet

A modal bottom sheet rendering Apple's Liquid Glass material via the glass
engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. The
web analogue of SwiftUI `.sheet(isPresented:content:)`.

## Purpose

A modal surface presented from the bottom edge of the viewport that the consumer
fills with arbitrary content. It dims the screen with a scrim and slides a
full-width frosted glass card up from below to a resting height chosen by its
**detents**. It is the presentational counterpart to the `Overlay` scaffold it
composes — Overlay owns the scrim, the fixed bottom-anchored panel, the focus
trap, and dismissal; Sheet owns the card surface, the detent height, the drag
indicator, and the corner radius.

Sheet is a **presentational surface** (`SheetProps extends PresentationalProps`,
ADR-0023): the consumer may choose the card's glass `material`, unlike an
interactive control whose material is fixed.

## Anatomy

Composes `<Overlay>` (the shared presentation scaffold, LQ-721) with the
`lq-overlay-sheet` class, which re-lays Overlay's root so its panel is
`position: fixed`, full-width, and pinned to the viewport's bottom edge (not the
default centering grid). Inside the panel Sheet renders a single
`GlassPrimitive` card:

- `.lq-sheet` — the glass surface: `role="dialog"`, `aria-modal="true"`,
  `tabIndex={-1}`, an optional `aria-label` / `aria-labelledby` (the sheet has no
  built-in title, so it is a nameless surface the consumer names). Full viewport
  width; `block-size` is the active detent height (written to the
  `--lq-sheet-height` custom property); top corners round (`data-corner` →
  `--lq-sheet-corner`), bottom corners meet the edge square.
- The drag gesture is owned by a **dedicated top pan region** — the
  `.lq-sheet-handle` strip (`onPointerDown`, `cursor: grab`, `touch-action: none`),
  **always rendered** as the gesture owner. A pointer drag from the strip resizes
  the sheet and, past the smallest detent, dismisses it (gated by `dismissible`).
  Pointer-down on `.lq-sheet-content` does NOT resize, so inputs / buttons /
  scrollable content in the body work normally.
- `.lq-sheet-grabber` — the decorative grabber pill (`aria-hidden`, inside the
  handle strip), shown **only** when `dragIndicator="visible"`; when `hidden` the
  pan strip remains (the top edge is still draggable) but the pill is not rendered.
- `.lq-sheet-content` — wraps `children` (charter §8 slot role: **content**),
  fills the space below the grabber and centers them both axes by default.

Glass lives on the card only — never on the scrim (Overlay's rule).

## Variants

Sheet has no visual `variant` axis; its shape is driven by three orthogonal
presentation axes — **detents** (resting height), **dragIndicator** (grabber
visibility), and **cornerRadius** (top corner radius) — plus the inherited glass
`material`.

### SwiftUI → React prop map

| SwiftUI `.sheet` | React `<Sheet>` | Notes |
|------------------|-----------------|-------|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Overlay` via the shared `useControllableState` machine (§6.1) |
| `content: () -> View` | `children` | the sheet body (charter §8 slot role: content) |
| `.interactiveDismissDisabled(_)` | `dismissible` | inverse polarity (consistent with Overlay/Alert/ActionSheet) — gates Escape, scrim, **and** drag-dismiss |
| `.presentationDetents([.medium, .large])` | `detents: SheetDetent[]` | resting heights; opens at the first detent |
| `.fraction(0.6)` | `{ fraction: 0.6 }` detent | a fraction (0–1) of the viewport height |
| `.large` / a full sheet | `"full"` detent | 100 % of the viewport height |
| `.presentationDragIndicator(.hidden)` | `dragIndicator: "visible" \| "hidden"` | shows / hides the grabber |
| `.presentationCornerRadius(_)` | `cornerRadius: "10" \| "14" \| "22"` | `--lq-radius-*` token key (ADR-0003 forbids a raw length) |
| `.presentationBackground` (material) | `material?` / `perf?` | `PresentationalProps` — the card's glass surface; the base is tint-free (P0.B6 — no `tint` axis; a sheet has no accent to adopt) |
| (no SwiftUI analogue) | `ref?` | forwarded to the semantic root — the glass dialog card (`role="dialog"`); typed `Ref<HTMLDivElement>` (charter §4, narrowed to the concrete GlassPrimitive `<div>`); attached while the sheet is mounted, `null` while closed |
| (nameless surface) | `aria-label` / `aria-labelledby` | the accessible name for the dialog |

## States

| State       | Behaviour                                                                 |
|-------------|---------------------------------------------------------------------------|
| `closed`    | Nothing rendered (Overlay returns `null`). `open=false`.                   |
| `open`      | Scrim + card slid up to the active detent height; focus moves into the card; background inert. `open=true`. |
| `dismissed` | Escape, a scrim tap, or a drag past the smallest detent closes, firing `onOpenChange(false)`; focus returns to the invoker. |

Transition matrix: `closed → open` (consumer sets `open`); `open → closed` via
(a) Escape, (b) scrim tap, (c) a drag past the smallest detent — all three gated
by `dismissible` and each firing `onOpenChange(false)` exactly once, exiting at
the pre-close height. A non-dismissible sheet (`dismissible={false}`) treats all
three as no-ops (Escape/scrim inert, over-drag snaps back to the smallest detent
and stays open). State is derived from the resolved `open` value (controlled prop
or internal seed) via the shared `useControllableState` machine.

## Sizes

**Not sizable.** `SheetProps extends PresentationalProps` (ADR-0023) — Sheet
exposes no `size` prop; the `size` control axis (`mini · small · regular · large
· xlarge`, ADR-0018) does not apply to a presentational surface. The sheet's
height is a *presentation* concern set by `detents` (SwiftUI `.presentationDetents`),
not the control `size` axis: named detents (`medium` ≈ 50 %, `large` and `full`
= 100 %) or `{ fraction }` map to a viewport-height percentage written to
`--lq-sheet-height`. The card is always full viewport width.

## Interaction

- **Controlled: no** value axis — Sheet is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015): `open` (controlled), `defaultOpen` (uncontrolled seed, default
  `false`), `onOpenChange(next)`. Passing `open` switches to controlled mode;
  otherwise `defaultOpen` seeds internal state. `onOpenChange` always fires with
  the next boolean.
- **Detents** set the resting heights. The sheet opens at the **first** detent
  (SwiftUI-faithful). The drag originates on the **handle strip**
  (`.lq-sheet-handle`, the dedicated pan region) and the height tracks the pointer
  via pointer capture + `pointerId`; pointer-down on `.lq-sheet-content` is inert.
  On release it snaps to the nearest detent, and dragging past halfway below the
  smallest detent dismisses the sheet **only when `dismissible !== false`** —
  otherwise it snaps back to the smallest detent and stays open. On a
  drag-dismiss the release height is frozen so the exit slide continues from
  there rather than snapping back to full. Every close path (Escape, scrim,
  drag) exits at the pre-close height — the reset to the first detent happens
  on the next open, never mid-exit (audit 2026-07 §6.4).
- **Drag transient state** (charter §8 Effect): the move/up listeners live under
  pointer capture and are torn down on `pointerup` / `pointercancel` /
  `lostpointercapture` / window `blur` / close / unmount — no stale-closure
  listener leak, and an interrupted drag ends cleanly.
- **Drag indicator:** `dragIndicator="hidden"` drops the grabber pill; `"visible"`
  (default) renders it. Either way the handle strip (pan region) is present, so
  the top edge is always draggable.
- **Keyboard** (via Overlay): `Escape` dismisses (when `dismissible`); `Tab` /
  `Shift+Tab` are trapped within the card; focus returns to the invoking element
  on close.
- **Pointer:** a tap on the scrim dismisses; a tap inside the card does not.
- **Motion:** on open the panel slides up from fully below the fold to its bottom
  rest (transform-only, `--lq-duration-smooth` + `--lq-easing-decelerate`, with a
  `backwards` fill so the first paint is offscreen); on close it slides back down
  and Overlay unmounts on the panel's `animationend`. `prefers-reduced-motion:
  reduce` collapses both directions to an instant show/hide.

## Accessibility

- **WAI-ARIA dialog-modal** (via Overlay + the card): the card is `role="dialog"`
  with `aria-modal="true"` (ADR-0017); the rest of the page is marked `inert`
  while open.
- **Accessible name:** Sheet has no built-in title, so it is a nameless surface —
  the consumer supplies `aria-label` or `aria-labelledby`, forwarded to the
  dialog card.
- **Focus** moves into the sheet on open, is trapped while open, and returns to
  the invoking element on close (APG dialog).
- **Drag indicator** is decorative (`aria-hidden="true"`) — it conveys no state
  to assistive technology.
- **Color-scheme:** the card's `light-dark()` tokens resolve against the scheme
  Overlay stamps on the portalled root, so the glass matches the enclosing
  `<Theme>` even though the portal lives at `<body>`.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate downgrades `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals (ADR-0003/0025); resolution is via `data-*` attribute
selectors and imperative custom properties, never inline `style`.

- **Card:** glass surface via `GlassPrimitive` (engine-owned `--lq-glass-*`),
  `material` defaulting to `frosted`; `inline-size: 100%`; `block-size:
  var(--lq-sheet-height, 50dvh)` (the active detent height, set imperatively as a
  `dvh` percentage — the engine's inline-custom-property carve-out, ADR-0003);
  `padding: --lq-space-20`; column `gap: --lq-space-16`.
- **Corner radius:** top corners `var(--lq-sheet-corner, var(--lq-radius-22))`;
  `data-corner` selects the token (`10 → --lq-radius-10`, `14 → --lq-radius-14`,
  `22 → --lq-radius-22`). Bottom corners meet the viewport edge square.
- **Drag:** the `.lq-sheet-handle` pan region carries `cursor: grab` +
  `touch-action: none` (the pan strip is the drag target, always rendered — the
  card itself is not draggable). The grabber pill (`--lq-space-40` × `--lq-space-4`,
  `--lq-radius-pill`, colour `light-dark(--lq-color-label-tertiary-light, …-dark)`)
  sits in a `min-block-size: --lq-space-20` handle strip, shown only when
  `dragIndicator="visible"`.
- **Content:** `.lq-sheet-content` is a centered (`justify/align: center`,
  `text-align: center`) column filling the space below the grabber. The card's
  bottom corners are square (`border-end-*-radius: 0`), meeting the viewport edge.
- **Detent snap:** `block-size` transitions on `--lq-duration-standard` /
  `--lq-easing-standard`; the transition is suppressed (`data-dragging`) while a
  drag is in flight so the height tracks the pointer 1:1.
- **Motion:** the slide + scrim tokens are Overlay's (`--lq-duration-*` /
  `--lq-easing-*`).
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the token
  cascade — every colour token has an `-ic` sibling and the component does
  nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through `GlassPrimitive`; Sheet never references glass tokens directly. Any token
gap is closed by adding a semantic token to `@liquidify/tokens` and amending this
section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (both light and
dark schemes are required). The scrim inverts per scheme (near-black dim in
light, near-white in dark) via Overlay's `light-dark()` token.

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop. The sheet renders pinned to
the bottom edge, full width, inside each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the open sheet (the medium/large-detent
case, light + dark) on Chromium across the five viewport widths; device-emulated
`ios`/`ipados` projects are a v0.1 follow-up, consistent with Toggle and Alert.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the open sheet (light + dark) is
   captured on Chromium across the 5 viewport widths.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:` trailer
   present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `material_presentational_only`, `no_raw_css_units`, `token_refs_exist`,
   `css_namespaced`, `tsdoc_presence`, and `mutation_probe` are all green.

## Out of scope

- **Keyboard detent control** — resizing between detents is a pointer gesture;
  keyboard users dismiss with Escape but cannot change the detent from the
  keyboard yet (the handle is decorative for AT). A follow-up.
- **Velocity / rubber-band physics** — the snap picks the nearest detent by
  position only; momentum flings and over-drag resistance are a follow-up.
- **Freeform corner radius** — `cornerRadius` is a `--lq-radius-*` token key; an
  arbitrary CGFloat length would break ADR-0003.
- **Stacked / nested sheets** — a single modal sheet at a time; presenting a
  sheet from within a sheet is deferred.
- **Anchored / bottom action menu** — that is `ActionSheet` (LQ-729); Sheet is
  the general-purpose content sheet.
- **`size` axis on Sheet** — excluded (PresentationalProps, ADR-0023); height is
  a `detents` presentation concern, not the control `size` axis.

---

**Spec sign-off:** Juan Chavez · 2026-07-14 · LQ-721 (Phase-3 §6.4 migration)
