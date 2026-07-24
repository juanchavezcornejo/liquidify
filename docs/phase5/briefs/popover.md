# Popover — behaviour brief

Authoritative synthesis for `/plan-spec`. Primary render truth: the live
demo-app on the iOS-26 simulator (`refs/sim/popover/{light,dark}/…`) plus its
Swift source (`~/Projects/demo-app/Sources/Screens/Presentation/PopoverDemo.swift`).
HIG is the design-intent authority (ADR-0005); the sim is the fidelity oracle
(ADR-0027). Inferences are marked; no pixel values are invented.

Popover is a **presentational anchored surface** — the web analogue of SwiftUI
`.popover(isPresented:attachmentAnchor:arrowEdge:content:)`. It is the caret-bearing
sibling of `ActionSheet`: both compose the shared `Popup` primitive
(`src/shared/popup.tsx`, LQ-726) for portal, anchoring, dismissal and ARIA
linkage. The one structural difference from ActionSheet is that **Popover renders
Popup's caret** (`<Popup.Content caret>`), and it carries **arbitrary
`children`** rather than a role-coded action list.

## SwiftUI surface

From `PopoverDemo.swift` — three independent `.popover(...)` modifier instances,
each driven by its own `@State private var` bool (`adapts`, `forced`, `edged`)
bound to `isPresented:`. The shared body (`popBody`) is a `VStack(spacing: 10)`
of `Image(systemName: "info.circle").font(.largeTitle)` + `Text("Popover
content").font(.headline)`, `.padding(24)`, `.frame(minWidth: 220)`.

| Demo section (verbatim) | Modifier form | Behaviour |
|---|---|---|
| `"Default (adapts to sheet)"` | `.popover(isPresented:)` | No adaptation override → on compact iPhone width SwiftUI swaps the anchored popover for a full-height **sheet** (grabber bar, rounded top, no caret, no anchoring — `default-adapts-to-sheet--open.png`). |
| `"Forced popover on iPhone"` | `.popover(isPresented:) { body.presentationCompactAdaptation(.popover) }` | Forces true anchored popover chrome even on compact width — rounded glass bubble + caret (`forced-popover-on-iphone--open.png`). |
| `"Explicit arrow edge (.top)"` | `.popover(isPresented:, attachmentAnchor: .point(.center), arrowEdge: .top) { body.presentationCompactAdaptation(.popover) }` | Forced popover anchored to the trigger's centre point, caret pinned to the bubble's `.top` edge → bubble sits **below** the anchor, caret points up (`explicit-arrow-edge-top--open.png`). |

- **States:** binary `closed` / `open`; no size, tint, or value sweep. Popover
  is absent from `VariantGrid.swift` (no `controlSizes`/`systemTints`/`Stateful`
  grids) — it is a presentation-only screen with fixed content (sim-brief).
- **Sizes:** none in the source. `.frame(minWidth: 220)` is a content floor, not
  a control-size axis. → **Not sizable** (see Sizes below).
- **Key modifiers:** `isPresented:` (presentation binding), `attachmentAnchor:`
  (`PopoverAttachmentAnchor`, default `.rect(.bounds)`), `arrowEdge:` (`Edge`,
  documented default `.top`), `presentationCompactAdaptation(.popover)`
  (suppresses the compact-width sheet swap).

## API map — SwiftUI → React prop

Fetched signature (developer.apple.com/documentation/swiftui/view/popover — the
live page did not render server-side; signature confirmed against the standard
SwiftUI declaration, which the source usages corroborate):

```
func popover(isPresented: Binding<Bool>,
             attachmentAnchor: PopoverAttachmentAnchor = .rect(.bounds),
             arrowEdge: Edge = .top,
             content: () -> Content)
```

| SwiftUI `.popover` | React `<Popover>` | Notes |
|---|---|---|
| `isPresented: Binding<Bool>` | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015), forwarded to `Popup` as controlled |
| (the modified view) | `trigger: ReactNode` | the anchor element, merged via `Popup.Trigger asChild` |
| `content: () -> View` | `children: ReactNode` | free-form body rendered inside `Popup.Content` (contrast ActionSheet, which takes structured `actions[]`, not `children`) |
| `arrowEdge: Edge` | `placement?: "top" \| "bottom" \| "left" \| "right"` | forwarded to `Popup`; **the caret is enabled** (`caret` prop). See the inversion note below — SwiftUI's `arrowEdge` names the bubble edge the caret sits on; Popup's `placement` names the trigger side the panel sits on. |
| `attachmentAnchor: .point(.center)` | `align?: PopupAlign` (`"center"` default) | Popup anchors to the trigger rect; `.point(.center)` maps to centred alignment. `.rect(.bounds)` (SwiftUI default) ≈ Popup's default rect anchoring. *Inference — needs confirmation whether a distinct `attachmentAnchor` prop is warranted or `align` suffices.* |
| `presentationCompactAdaptation(.popover)` | (open question — see below) | no committed web analogue; on the web there is no compact/regular size-class swap. |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` (ADR-0023) — the bubble's glass surface (default `frosted`, matching the near-white/charcoal frosted render). |
| (no SwiftUI analogue) | `ref?: Ref<HTMLDivElement>` | forwarded to the portalled `Popup.Content` panel, per ActionSheet precedent. |

### arrowEdge ↔ placement inversion (load-bearing)

SwiftUI `arrowEdge: .top` renders the bubble **below** the anchor with the caret
on the bubble's top edge pointing **up** (`explicit-arrow-edge-top--open.png`).
The complementary frame (`forced-popover-on-iphone--open.png`, no explicit edge)
renders the bubble **above** the anchor with the caret pointing **down**. So
SwiftUI `arrowEdge` = the edge of the *bubble* the caret attaches to, whereas
Popup `placement` = the *trigger* side the panel sits on. The mapping is
therefore **inverted**: SwiftUI `arrowEdge: .top` → Popup `placement: "bottom"`
(panel below the trigger, caret on its top edge). The spec's prop map must state
this inversion explicitly so `placement` semantics stay Popup-native rather than
copying SwiftUI's edge naming.

## Colour / material

- The bubble is Apple Liquid Glass — a rounded-rect frosted card. In light mode a
  bright near-white frosted surface, in dark a charcoal/graphite frosted surface;
  the material tracks system appearance rather than a fixed tone
  (`light/forced-popover-on-iphone--open.png` vs `dark/forced-popover-on-iphone--open.png`).
- Blur-through is visible: the diagonal background stripes behind the card are
  softened through the material, distinct from the crisp stripes outside it
  (clearest in `light/forced-popover-on-iphone--open.png`). This is the frosted
  `--lq-glass-*` surface, engine-owned, applied through `Popup`'s
  `GlassPrimitive` — Popover never references glass tokens directly (ADR-0025).
- Default material `frosted` (matching Alert/ActionSheet); `material`/`perf` are
  the inherited `PresentationalProps` axes. Materials: frosted · regular · clear
  (glass-v2 charter).
- Content colour: icon + text render in the platform label colour (black on
  light, white on dark) — no accent styling in the demo (`popBody` uses default
  foreground). → `--lq-color-label-primary-*`; children inherit colour (ADR-0028
  `color="inherit"`).
- **Caret** carries no glass (Popup's moving-element rule — trigger and caret are
  glass-free); it is a solid nub tinted to the bubble surface colour.

## Interaction + motion

- **Open:** trigger click/tap opens the popover (Popup).
- **Dismiss:** outside-tap dismisses the anchored popover — confirmed via
  before/after describe on `dark/forced-popover-on-iphone--open.png` returning to
  the base list (sim-brief §Motion). Also `Escape` and focus-loss (Popup
  machinery, ActionSheet precedent). Each fires `onOpenChange(false)`.
- **Motion:** the bubble blooms out of the trigger — a single-axis scale + fade
  along the `placement` direction (`Popup`'s `lq-popup-bloom-in`), retracting the
  same way on close (`lq-popup-bloom-out`, held mounted through the exit). This is
  the established Popup transition (ActionSheet spec §Interaction); *no distinct
  Popover-specific motion was observed — the sim capture did not record the
  open/close transition frames (static open captures only).* (inference from
  precedent, not a frame claim.)
- **Reduced motion:** `prefers-reduced-motion: reduce` collapses bloom to an
  instant show/hide (Popup). No reduced-motion variant was toggled in the sim
  session (sim-brief §Motion) — this follows the Popup contract, not a frame.
- **Body content:** static (icon + text) in the demo; no swipe/drag states inside
  the body (sim-brief §Motion).

## Sizes

**Not sizable.** `PopoverProps extends PresentationalProps<HTMLDivElement>`
(ADR-0023, ADR-0018) — no `size` / `data-size` axis; the bubble sizes to its
content with a min-width floor (SwiftUI `.frame(minWidth: 220)` → a
`--lq-popover-min-width` token so short bodies still read as a bubble). On coarse
pointers the trigger hit target clamps to `--lq-hit-target-touch` (44pt). Never
propose `sm`/`md`/`lg` — the scale is `mini · small · regular · large · xlarge`
and Popover uses none of it.

## Accessibility

- **WAI-ARIA:** dialog-style anchored disclosure. The trigger advertises
  `aria-haspopup` + `aria-expanded` + `aria-controls` (Popup); the panel takes
  `role="dialog"` for free-form content (contrast ActionSheet's `role="menu"`).
  *Inference — `dialog` is the APG-correct role for a popover holding arbitrary
  content rather than a menu of actions (WAI-ARIA APG "Dialog (Modal)" /
  non-modal disclosure pattern). Confirm role in the spec.*
- **Accessible name:** the panel's `aria-label`/`aria-labelledby` from consumer
  content or an explicit `aria-label` prop (default e.g. "Popover"); the demo
  body has no heading, so a name must be supplied.
- **Keyboard:** `Escape` dismisses and returns focus to the trigger (Popup's
  restore). `Tab` moves through focusable children within the panel; focus
  leaving the panel (Tab-out / programmatic blur to an outside node) closes it and
  restores focus to the trigger — the ActionSheet/Popup focus-loss path.
- **Focus order:** trigger → (open) → first focusable in the panel → … → on close
  focus returns to the trigger.
- **Colour-only:** no role/state is conveyed by colour alone (ADR-0019); the
  `-ic` increased-contrast palette is automatic via the token cascade.
- **Contrast:** Apple HIG system-colour pairings; the e2e axe gate downgrades
  `color-contrast` to a warning (ADR-0005).

## Controlled / uncontrolled

Popover is a **presentation surface**, not a value-bearing control — there is no
`value`/`checked` axis. It exposes the open-state **presentation triad**
(ADR-0015 / ADR-0017):

- `open?: boolean` — controlled open state.
- `defaultOpen?: boolean` — uncontrolled seed, default `false`.
- `onOpenChange?: (next: boolean) => void` — fires with the next boolean on every
  open/close path (trigger click, outside-tap, `Escape`, focus-loss).

Resolved through the shared `useControllableState` machine and forwarded to
`Popup` as controlled (ActionSheet precedent). A controlled consumer owns the
mount and only receives the `onOpenChange` notification.

## Open questions for the human

1. **`presentationCompactAdaptation` / "adapts to sheet".** The default demo
   example swaps the anchored popover for a full-height Sheet on compact iPhone
   width. There is no committed web analogue (the `Sheet` spec does not model a
   compact-width adaptation). Do we (a) always render Popover as an anchored
   popover on web and drop the adaptation entirely, (b) add a responsive
   breakpoint that swaps to `<Sheet>` below some width, or (c) expose an
   `adaptation?: "automatic" | "popover" | "sheet"` prop mirroring SwiftUI? This
   is the biggest scope decision and should be settled before `/plan-spec`.
2. **Role: `dialog` vs `menu`.** Popover holds free-form `children`, so
   `role="dialog"` is proposed (vs ActionSheet's `menu`). Confirm this is the
   intended ARIA contract, and whether a non-modal popover should be `dialog`
   (with focus trap) or a lighter disclosure (no trap, focus-loss closes). The
   sim shows outside-tap dismissal and no scrim → leans non-modal.
3. **`attachmentAnchor` surface.** Does the React API need a distinct
   `attachmentAnchor` prop (point vs bounds), or is Popup's `align` sufficient?
   The demo only exercises `.point(.center)` and the implicit `.rect(.bounds)`
   default.
4. **Default anchor edge / auto-placement.** Example 2 (no explicit `arrowEdge`)
   rendered *above* the anchor (caret down), while SwiftUI's documented default
   is `.top` (which would render *below*). The observed placement suggests
   available-space auto-flip, not a fixed default edge. Confirm whether the React
   default `placement` is fixed (`"bottom"`) or auto-flipping like Popup's
   collision handling (sim-brief Open Q3).
5. **StorySection vocabulary.** No enumerated `STORY_SECTION_VOCAB` source was
   found in the repo; proposed sections (Adaptation / Anchoring / Arrow Edge)
   follow precedent style only (sim-brief Open Q1). Confirm the authoritative
   vocab before `/plan-spec`.
6. **Repeated trigger label.** The demo uses the identical `"Show popover"` label
   3× — stories/e2e must distinguish triggers by scoped queries, not label text
   (sim-brief Open Q4).
