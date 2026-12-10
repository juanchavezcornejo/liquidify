# Popover

A presentational anchored surface rendering Apple's Liquid Glass material via
the glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI
`.popover(isPresented:attachmentAnchor:arrowEdge:content:)`.

## Purpose

A floating glass bubble, anchored to the trigger that opened it, that presents
**free-form content** (`children`) beside the anchor — the web analogue of SwiftUI
`.popover(isPresented:attachmentAnchor:arrowEdge:content:)`. It is a
presentation surface, not a value-bearing control: there is no
`value` / `checked` axis, only the open-state presentation triad.

Popover is the **free-form sibling of `ActionSheet`**. Both compose the
shared `Popup` primitive (`src/shared/popup.tsx`, LQ-726) for portal, anchoring,
dismissal, and ARIA linkage; the surviving structural difference is that Popover
carries **arbitrary `children`** with `role="dialog"` — a non-modal disclosure —
rather than ActionSheet's role-coded `actions[]` list with `role="menu"`. The
panel is dismissed by outside tap, `Escape`, or focus leaving the panel — the sim shows
outside-tap dismissal with no scrim, so it is non-modal (no focus trap).

The bubble is Apple Liquid Glass — a rounded-rect frosted card tracking system
appearance (bright near-white frosted in light, charcoal/graphite frosted in
dark), engine-owned through Popup's `GlassPrimitive`; Popover never references
glass tokens directly (ADR-0025). It is a **presentational surface**
(`PopoverProps extends PresentationalProps`, ADR-0023): the consumer may choose
the panel's glass `material` (inherits `Material.default`, falling back to `regular`).

## Anatomy

Composes `<Popup>` (the shared anchored-popover primitive, LQ-726) — Popover
never opens a bespoke portal (audit §8: overlay-ish components compose the
shared `Popup`/`Overlay` primitives). Top to bottom:

- `<Popup.Trigger asChild>` wraps the consumer's `trigger` element (e.g. a
  `<Button>`), wiring `aria-haspopup="dialog"` / `aria-expanded` /
  `aria-controls`. `asChild` merges the Popup trigger seam onto the consumer's
  own element rather than adding a wrapper (ADR-0016).
- `<Popup.Content role="dialog">` is the portalled glass bubble
  (`.lq-popover`), positioned by Popup against the anchor edge (Popup owns the
  offset and any collision shift). The panel carries
  the frosted card look: a symmetric `--lq-popover-pad` inset feeding both axes
  (ADR-0026), `--lq-radius-22` corner, and `--lq-popover-min-width` content
  floor (the SwiftUI `.frame(minWidth: 220)` analogue) so a short body still
  reads as a bubble. Inside it, the consumer's `children` render free-form,
  routed through the shared content colour contract (`color="inherit"`,
  ADR-0028) so icon + text pick up the platform label colour
  (`--lq-color-label-primary-*`: black on light, white on dark).

Glass lives on the bubble panel only (Popup's moving-element rule); the trigger
is glass-free.

The public `ref` is `Ref<HTMLDivElement>` and targets the **semantic root** —
the portalled `role="dialog"` glass panel (`.lq-popover`); it is attached while
the popover is mounted (open) and `null` while closed. There are no secondary
refs (audit §8: ref forwarded to a documented semantic root).

Storybook page (`Presentational/Popover` — orchestrator resolution 2026-07-16:
the sanctioned `story_sections` categories are `Controls/` and `Presentational/`
only, so the spec's original `Overlays/Popover` label is corrected to match the
enforced convention, consistent with the sibling `Presentational/ActionSheet` /
`Presentational/Alert` pages) — these are the locked **StorySections**
(each rendered light + dark, per ADR-0020 / `no_story_styling`; the dark scheme
is the Storybook global toggle, never an in-story provider wrapper). Because the
demo reuses the identical `"Show popover"` trigger label three times, every
story and e2e assertion disambiguates triggers by **scoped queries** (a
per-section container / `within`), never by label text.

| StorySection | Owner axis | Shows |
|--------------|------------|-------|
| States & Content | States | `closed` (trigger only) and `open` (bubble, free-form body) side by side. |
| Placement | Placement | the bubble anchored on each `placement` edge of the trigger (`top` / `bottom` / `left` / `right`), the panel staying anchored to the trigger on each edge. (Orchestrator resolution 2026-07-16: titled `Placement`, not `Anchoring` — the `story_sections` vocabulary is closed and does not include `Anchoring`; `Placement` is both sanctioned and the section's own `Owner axis` name.) |
| Styles | Material | the bubble across the `frosted` / `regular` (provider-free fallback) / `clear` glass materials (glass-v2 charter). (Orchestrator resolution 2026-07-16: titled `Styles`, not `Materials` — off-vocabulary; `Styles` is the closest sanctioned title.) |
| Controlled | States | a live, controlled bubble — `open` + `onOpenChange` round-trip through parent `useState`, caption mirrors the presentation state. |

## Variants

Popover has **no visual `variant`**; its shape is driven by **content** (the
free-form `children`) plus two orthogonal axes: the `placement` (which trigger
edge the bubble sits on, forwarded to Popup) and the
inherited glass `material`. The `align` axis positions the panel on the
cross-axis (the `attachmentAnchor: .point(.center)` analogue). None of these is
a `data-variant`.

### SwiftUI → React prop map

| SwiftUI `.popover` | React `<Popover>` | Notes |
|--------------------|-------------------|-------|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015); controlled iff `open !== undefined` (audit §8); forwarded to `Popup` as controlled |
| (the modified view) | `trigger: ReactElement` | the anchor element, merged via `Popup.Trigger asChild` (ADR-0016) |
| `content: () -> View` | `children: ReactNode` | free-form body rendered inside `Popup.Content` (contrast ActionSheet, which takes structured `actions[]`, not `children`); `color="inherit"` (ADR-0028) |
| `arrowEdge: Edge` (default `.top`) | `placement?: "top" \| "bottom" \| "left" \| "right"` | forwarded to `Popup`. The arrow/caret nub itself is **not rendered on web** (intentional — Popup has no caret), so `arrowEdge`'s only surviving meaning is which trigger side the panel sits on, expressed via `placement`. **Inversion (load-bearing):** SwiftUI `arrowEdge` names the *bubble* edge that faces the anchor; Popup `placement` names the *trigger* side the panel sits on, so SwiftUI `arrowEdge: .top` (bubble's top edge against the anchor, i.e. bubble below it) → React `placement: "bottom"`. `placement` stays Popup-native, not a copy of SwiftUI's edge naming. Default `"bottom"` with Popup collision auto-flip (see open questions). |
| `attachmentAnchor: .point(.center)` | `align?: "start" \| "center" \| "end"` (`"center"` default) | Popup's cross-axis alignment; `.point(.center)` maps to centred alignment and `.rect(.bounds)` (SwiftUI default) ≈ Popup's default rect anchoring. A distinct point-vs-bounds `attachmentAnchor` prop is **not** introduced for v1 (open question). |
| `presentationCompactAdaptation(.popover)` | (no prop — always anchored on web) | v1 renders Popover as an always-anchored popover; there is no compact/regular size-class swap on the web, so the "adapts to sheet" default is dropped. A responsive `<Sheet>` swap is deferred (Out of scope; open question). |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` (ADR-0023) — the bubble's glass surface (inherits `Material.default`, falling back to `regular`); the base is tint-free (no `tint` axis). |
| `label` on the modified view | `aria-label` / `aria-labelledby` | accessible name of the dialog panel; the demo body has no heading, so a name must be supplied (consumer-supplied name). |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | `PopoverProps extends PresentationalProps<HTMLDivElement>` — forwarded to the semantic root, the portalled `role="dialog"` glass panel; attached while mounted, `null` while closed. |

Any inherited prop the consumer passes and Popover does not model is forwarded
to the semantic root — never silently discarded (audit §8).

## States

| State | Behaviour |
|-------|-----------|
| `closed` | Only the trigger is rendered; `Popup.Content` returns `null`. Trigger `aria-expanded="false"`. `data-state="closed"`. |
| `open` | The anchored glass bubble is portalled beside the trigger on the resolved `placement` edge; `aria-expanded="true"`, `aria-controls` links the panel; the panel's `ref` is attached. `data-state="open"`. |
| `dismissed` | An outside tap, `Escape`, **or focus leaving the panel** (Tab-out / programmatic blur to an outside node) closes it (Popup + focus-loss handler), firing `onOpenChange(false)`; focus returns to the trigger on `Escape`; focus-loss preserves the reached outside target. Transitional → resolves to `closed`. |

Transition matrix (the FULL set of edges):

| From | Event | To | Side effect |
|------|-------|----|-------------|
| `closed` | trigger click / tap | `open` | `onOpenChange(true)` |
| `closed` | `open` prop → `true` (controlled) | `open` | (consumer-owned; no echo) |
| `open` | trigger click / tap (toggle) | `closed` | `onOpenChange(false)` |
| `open` | outside tap | `closed` | `onOpenChange(false)` |
| `open` | `Escape` | `closed` | `onOpenChange(false)`, focus → trigger |
| `open` | focus leaves panel (Tab-out / blur to outside node) | `closed` | `onOpenChange(false)`, outside target retains focus |
| `open` | `open` prop → `false` (controlled) | `closed` | (consumer-owned; no echo) |

State is derived from the resolved `open` value (controlled iff `open !==
undefined`, else the `defaultOpen` seed) through the shared
`useControllableState` machine, forwarded to Popup as controlled. Every
dismissal path fires `onOpenChange(false)`; a controlled consumer owns the mount
and only receives the notification. There is no `disabled` state — a
presentation surface is not itself focusable; disabling the trigger is the
consumer's concern.

## Sizes

**Not sizable.** `PopoverProps extends PresentationalProps<HTMLDivElement>`
(ADR-0023, charter §7) and must **not** extend `SizedControlProps` — there is no
`size` / `data-size` axis; the bubble sizes to its content with a
`--lq-popover-min-width` floor (the SwiftUI `.frame(minWidth: 220)` analogue) so
short bodies still read as a bubble. The scale `mini · small · regular · large ·
xlarge` is unused — never propose `sm` / `md` / `lg`. On coarse pointers the
**trigger** hit target clamps up to `--lq-hit-target-touch` (44pt) via
`(pointer: coarse) and (hover: none)`.

The panel keeps its natural content width, bounded by Popup's measured available
viewport space; there is no fixed preferred maximum or public width/size axis.
The existing 14rem (224px at a 16px root) minimum yields when less space is
available. Body text inherits `overflow-wrap: break-word` for long strings;
explicit preformatted/nowrap content and child controls retain their layout
contracts. Applications may apply a narrower instance cap through `className`.

When the inner body's scroll height exceeds its bounded client height by more
than one pixel, it becomes a vertical scroll viewport and receives `tabindex=0`
for keyboard access, including read-only content. Fitting content retains
visible overflow and no extra Tab stop, preserving its glass edge appearance.
Observation starts with the mounted panel ref (including late portal attachment
after default-open hydration), tracks resize/content/style/font changes, and
stops on close/detach. Animated exits retain the measured scroll styling until
unmount; reopening the held panel starts fresh measurement. This keyboard
scroll treatment is a Liquidify accessibility adaptation, not an assertion that
all React libraries enable it by default.

## Interaction

- **Controlled: no** value axis — Popover is a presentation surface, not a
  value-bearing control. It exposes the open-state **presentation triad**
  (ADR-0015 / ADR-0017): `open?: boolean` (controlled — active iff `open !==
  undefined`, audit §8), `defaultOpen?: boolean` (uncontrolled seed, default
  `false`), `onOpenChange?: (next: boolean) => void`. Resolved through the
  shared `useControllableState` machine and forwarded to Popup as controlled.
  `onOpenChange` always fires with the next boolean on every open/close path
  (trigger click, outside tap, `Escape`, focus-loss).
- **Trigger** click / tap opens (and, when already open, toggles closed) the
  popover (Popup).
- **Pointer:** a tap outside the bubble dismisses; a tap inside does not.
- **Keyboard** (via Popup): `Escape` dismisses and returns focus to the
  trigger after composition has ended. During IME composition, Escape (including
  the `keyCode=229` fallback) is left to the input method without cancellation or
  dismissal. `Tab` moves through focusable children within the panel; focus
  leaving the panel (Tab-out / programmatic blur to an outside node) closes it
  and preserves the reached outside focus — the non-modal disclosure path (there is
  **no** focus trap; contrast a modal dialog).
- **Editable drafts:** closing eventually unmounts the body after any exit
  animation; uncontrolled values and child-local state reset on remount. Keep
  draft state above Popover to retain work across outside taps, focus-loss and
  Escape dismissal. Presentation changes do not themselves save or discard a
  caller-owned draft. The separate `EditableDraft` story demonstrates Save
  committing the draft and explicit Cancel restoring the saved value.
- **Motion:** the bubble blooms out of the trigger — a single-axis scale + fade
  along the `placement` direction (Popup's `lq-popup-bloom-in`), and retracts
  the same way on close (`lq-popup-bloom-out`, the panel held mounted through
  the exit animation). `prefers-reduced-motion: reduce` collapses both to an
  instant show/hide (Popup's engine idle mode — no component work). No distinct
  Popover-specific motion is claimed: the sim recorded static open captures
  only, so this follows the established Popup contract (brief §Interaction), not
  a frame observation.

## Accessibility


### Consumer-owned text contract
The dialog panel requires consumer aria-label or aria-labelledby. There is no default name.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **WAI-ARIA dialog / disclosure** (via Popup, ADR-0019): the trigger
  advertises `aria-haspopup="dialog"` + `aria-expanded` + `aria-controls`; the
  panel is `role="dialog"` for free-form content (contrast ActionSheet's
  `role="menu"`). It is a **non-modal** disclosure — outside-tap dismiss, no
  scrim, **no focus trap** (the sim shows no scrim); focus-loss closes it.
- **Accessible name** of the panel is a required consumer `aria-label` or `aria-labelledby`; the demo body has no heading, so a name
  must be supplied. The panel naming props `aria-label` and `aria-labelledby`
  are forwarded to the panel root; Popover does not expose arbitrary panel
  ARIA attributes. The consumer owns semantic attributes on body content.
- **Focus order:** trigger → (open) → first eligible focusable in keyboard order
  → … → on
  Escape focus returns to the trigger. Focus-loss closes the panel while
  preserving the reached outside target; it does not reverse Tab progression.
  Entry skips hidden, inert and disabled content, preserves focus already
  chosen inside the panel, and falls back to the panel if no candidate accepts
  focus.
- **Children:** free-form; the consumer owns their semantics and stable `id`s.
  Popover renders no role-coded rows of its own (contrast ActionSheet's
  `actions[]`, each keyed by a consumer-supplied stable `id`).
- **Color-only** (ADR-0019): no role or state is conveyed by colour alone — the
  open/closed state is structural (mount + `aria-expanded`), not colour. The
  `-ic` increased-contrast palette is automatic via the token cascade; the
  component references only base tokens.
- **Contrast** follows Apple HIG system-colour pairings; per ADR-0005 the e2e
  axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning,
  never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, and no absolute unit (`px`/`pt`/`em`/`cm`/`mm`/`pc`/`in`)
anywhere in component source (ADR-0003 / ADR-0025); resolution is via `data-*`
attribute selectors in the shared component CSS, not inline `style` (only the
engine's Popup geometry custom props are written inline by the primitive).

- **Bubble panel:** glass surface via Popup's `GlassPrimitive` (engine-owned
  `--lq-glass-*`); `--lq-popover-min-width` (the `.frame(minWidth: 220)` content
  floor), the symmetric `--lq-popover-pad` inset feeding **both** block and
  inline axes (one token, `padding_symmetry`-ready, ADR-0026), and
  `--lq-radius-22` (frosted card corner, matching Alert / ActionSheet).
- **Content colour:** children inherit the platform label colour —
  `--lq-color-label-primary-*` (black on light, white on dark) — via the
  `color="inherit"` content contract (ADR-0028); Popover applies no accent.
- **Anchoring + motion:** Popup's tokens (`--lq-popup-*`, including
  `--lq-popup-x` / `--lq-popup-y` panel offsets, `--lq-duration-*`,
  `--lq-easing-*`); the per-placement `--lq-popup-bloom-scale` drives the
  single-axis bloom.
- **Touch:** `--lq-hit-target-touch` (44pt) clamps the trigger hit target on
  coarse pointers.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling and the component
  does nothing; it never hand-names an `-ic` colour.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and applied
through Popup's `GlassPrimitive`; Popover never references glass tokens directly.
Any token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp on the trigger is the iOS override; both light and dark schemes are
required). The bubble inverts per scheme via the engine's `light-dark()` tokens,
tracking system appearance rather than a fixed tone (brief §Colour / material).

Per-platform HIG source pages: iOS/iPadOS —
`developer.apple.com/design/human-interface-guidelines/popovers`; macOS shares
the same HIG popovers page (§05 precedence: macOS is the base render, iOS/iPadOS
override). The compact-width "adapts to sheet" behaviour (iPhone) is **not**
adopted on the web (see Out of scope / open questions).

The column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `Sizes` prop. The bubble renders anchored
to its trigger inside each viewport.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage opens the basic popover (bubble, light +
dark) on Chromium across the five viewport widths; device-emulated `ios` /
`ipados` projects and the placement × material matrix are a v0.1 follow-up,
consistent with Toggle and ActionSheet.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green; the open popover (bubble,
   light + dark) is captured on Chromium across the 5 viewport widths;
   e2e triggers are disambiguated by scoped queries, not the repeated
   `"Show popover"` label.
4. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
5. `spec_validate`, `spec_lock`, `component_files`, `shared_props_base`,
   `controlled_props`, `material_presentational_only`,
   `size_sized_controls_only`, `restricted_colors`, `no_raw_css_units`,
   `token_refs_exist`, `css_namespaced`, `padding_symmetry`, `tsdoc_presence`,
   and `mutation_probe` are all green (Popover extends
   `PresentationalProps<HTMLDivElement>`, declares no `tint` / `size`, and
   forwards `ref` as `Ref<HTMLDivElement>` to the `role="dialog"` panel).
6. The panel renders `role="dialog"`, `open` is controlled iff
   `open !== undefined`, and no inherited prop is silently discarded (audit §8).

## Out of scope

- **`presentationCompactAdaptation` / "adapts to sheet"** — v1 is always an
  anchored popover; the compact-width swap to a full-height `<Sheet>` on iPhone
  is deferred (the `Sheet` spec does not model a compact-width adaptation).
  Whether to add a responsive `<Sheet>` swap or an `adaptation` prop is an open
  question for human sign-off.
- **`size` axis** — excluded; the bubble sizes to content with a min-width floor
  (PresentationalProps, ADR-0023). Apple ships a single popover geometry.
- **`tint` axis** — Popover is tint-free; the bubble is a neutral frosted
  surface and children own their own colour.
- **Modal focus trap** — Popover is a non-modal disclosure (no scrim, focus-loss
  closes); a true modal dialog with a focus trap and scrim is `Alert` / a future
  `Dialog`.
- **Distinct `attachmentAnchor` (point vs bounds) prop** — v1 uses Popup's
  `align`; a dedicated point-vs-rect anchor prop is deferred (open question).
- **Structured `actions[]`** — Popover takes free-form `children`; a role-coded
  action list is `ActionSheet`.
- **GPU shader passes** — CSS/SVG only (ADR-0011); the bloom is the engine's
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
