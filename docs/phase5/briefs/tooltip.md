# Tooltip — behaviour brief

Authoritative synthesis for `/plan-spec`. **Design-driven, no simulator
reference** — Tooltip has no iOS primitive, so HIG is the design-intent authority
(ADR-0005) and the SwiftUI/UIKit API is the naming surface. Precedent for a
design-driven build without a sim capture: DatePicker (LQ-738). Inferences are
marked; no pixel or duration values are invented. **The "should we ship this at
all / on which platform" question is a human checkpoint — see Open questions §1.**

Tooltip is a **transient, non-interactive descriptive overlay** — a short glass
label that floats next to a trigger while the pointer hovers it or the trigger
holds keyboard focus. It is the web analogue of SwiftUI's `.help(_:)` modifier
(macOS / iPadOS-with-pointer) and UIKit's `UIToolTipInteraction` (iPadOS 16+).
Unlike Popover (a `role="dialog"` surface carrying arbitrary, focusable
`children`), a Tooltip carries **text only**, is **never focusable**, and appears
**on hover/focus** rather than on click.

Structurally it should compose the shared `Popup` primitive
(`src/shared/popup.tsx`, LQ-726) for portal-out-of-`overflow`, collision-aware
positioning, the caret nub, viewport-padding, and the `color-scheme` re-stamp —
**but its trigger↔surface ARIA linkage diverges from Popup's default**
(`aria-describedby` for a tooltip, not the `haspopup`/`expanded`/`controls`
disclosure triad). That divergence is the single biggest structural decision — see
Open questions §2.

## SwiftUI / UIKit surface

There is **no iOS UIKit tooltip control and no SwiftUI Tooltip view**. The
platform expresses "help text on an element" three ways, all pointer/hover- or
accessibility-driven, none value-bearing:

| Platform expression | Form | Behaviour |
|---|---|---|
| SwiftUI `.help(_:)` | view modifier | Attaches short help text to any view. On **macOS** and **iPadOS with a pointer** it renders as a hover tooltip; everywhere it also feeds the accessibility help/hint. Text-only, no anchoring/caret API, no open state. |
| UIKit `UIToolTipInteraction` | `UIInteraction` added to a `UIView` | **iPadOS 16.0+** (pointer-only). `init(defaultToolTip:)` or `init(delegate:)` with a `UIToolTipInteractionDelegate` returning a `UIToolTipConfiguration`. Shows on pointer hover, auto-dismisses on pointer-out/timeout. |
| AppKit `NSView.toolTip` | `String?` property | The historical macOS tooltip — hover-delayed yellow/vibrant label. Ancestor of the visual design. |

*Signatures confirmed against the standard Apple declarations; the
`developer.apple.com` pages did not render server-side (same limitation the
Popover brief recorded). No source excerpt was invented.*

- **States:** binary `hidden` / `shown`, driven by pointer-enter/leave and
  focus-in/out on the trigger — **not** by a click/press. No size, tint, or value
  sweep exists in any platform expression.
- **Sizes:** none — help text sizes to its own single-line/short content. → **Not
  sizable** (see Sizes).
- **Key modifiers/props (SwiftUI/UIKit):** the help **text** (`LocalizedStringKey`
  / `Text` / `StringProtocol` on `.help`; `UIToolTipConfiguration` on the
  interaction); everything else (delay, placement, dismissal) is
  system-owned, not a public parameter.

## API map — SwiftUI → React prop

Standard `.help(_:)` overloads (the naming surface; the pages did not render
server-side, signatures are the documented SwiftUI declarations):

```
func help(_ textKey: LocalizedStringKey) -> some View
func help(_ text: Text) -> some View
func help<S>(_ string: S) -> some View where S : StringProtocol
```

| SwiftUI / UIKit | React `<Tooltip>` | Notes |
|---|---|---|
| `.help(_ textKey: LocalizedStringKey)` / `.help(_ text: Text)` / `UIToolTipConfiguration.title` | `label: ReactNode` (or `content`) | the tooltip's text body. Mirrors `.help`'s single text argument; **text/inline only**, no focusable descendants (APG). Naming — `label` vs `content` is Open Q §8. |
| (the modified view) | `trigger: ReactNode` | the anchored element, merged via `Popup.Trigger asChild`; receives `aria-describedby` pointing at the panel. |
| (system-owned placement) | `placement?: "top" \| "bottom" \| "left" \| "right"` | forwarded to `Popup`; caret enabled. Same `arrowEdge↔placement` note as Popover: `placement` names the trigger side the panel sits on, with collision auto-flip. Apple gives no placement API → default is an inference (Open Q §4). |
| (system-owned show delay) | `delay?: number` (ms) | hover-open delay. Apple exposes no public value; a token-backed default is proposed, value TBD (Open Q §7). *Inference.* |
| (presentation chrome) | `material?` / `perf?` | `PresentationalProps` (ADR-0023) — the label's glass surface (default `frosted`, an inference — no sim; Open Q §6). Materials: frosted · regular · clear. |
| `UIToolTipInteraction` open/close (system) | `open` / `defaultOpen` / `onOpenChange` | presentation triad (ADR-0015/0017) — **optional**; the primary driver is hover/focus, not a controlled click. Whether to expose the triad at all is Open Q §5. |
| (no analogue) | `ref?: Ref<HTMLDivElement>` | forwarded to the portalled panel (Popover precedent). |

## Colour / material

- **No sim reference exists** — the following is HIG/AppKit-informed inference,
  not a frame claim. The label should be Apple Liquid Glass: a small rounded-rect
  frosted card that tracks system appearance (near-white frosted in light,
  charcoal/graphite frosted in dark), consistent with Popover/Alert.
- Default material `frosted` (matching the anchored-surface family). `material` /
  `perf` are the inherited `PresentationalProps` axes. This default is an
  **inference pending a design decision** — the historical macOS tooltip used a
  distinct lighter/vibrant material, so a dedicated tooltip material is possible
  (Open Q §6).
- Glass lives on the panel only, via `Popup`'s `GlassPrimitive`; the trigger and
  caret carry no glass (Popup's moving-element rule). Tooltip never references
  glass tokens directly (ADR-0025).
- **Text colour:** platform label colour (black on light, white on dark) →
  `--lq-color-label-primary-*`; the label text inherits colour (ADR-0028
  `color="inherit"`). The `-ic` increased-contrast palette is automatic via the
  token cascade.

## Interaction + motion

*All motion below is HIG/precedent inference — no sim frames were captured for
Tooltip.*

- **Show:** pointer-enter on the trigger after a short **hover delay**, or
  keyboard focus-in on the trigger (immediate, per APG). No click/press opens it.
- **Hide:** pointer-leave (of *both* trigger and panel — see WCAG hoverable
  below), focus-out, `Escape`, or scroll/anchor-loss. Auto-dismiss on
  pointer-out mirrors `UIToolTipInteraction`.
- **Motion:** a quiet **fade** (± a small settle), not Popover's directional
  `bloom` — a tooltip is an unobtrusive hint, so a plain opacity fade reads more
  faithfully than a scale bloom (inference from HIG "tooltips are subtle,
  transient"; confirm against Popup's available transitions in `/plan-spec`).
- **Reduced motion:** `prefers-reduced-motion: reduce` collapses the fade to an
  instant show/hide (Popup contract).
- **Touch / coarse pointer:** there is **no hover on touch**, and Apple's tooltip
  expressions are pointer-only. Behaviour on a touch device is undecided — suppress
  entirely, or map to long-press? (Open Q §3).

## Sizes

**Not sizable.** `TooltipProps extends PresentationalProps<HTMLDivElement>`
(ADR-0023, ADR-0018) — no `size` / `data-size` axis; the label sizes to its short
text content. Never propose `sm`/`md`/`lg` — the scale is
`mini · small · regular · large · xlarge` and Tooltip uses none of it. A
max-width token (so long help text wraps to a few lines rather than a very wide
strip) is proposed, value TBD.

## Accessibility

- **WAI-ARIA:** the **Tooltip pattern** (WAI-ARIA APG "Tooltip"). The panel takes
  `role="tooltip"`; the trigger references it with **`aria-describedby`** (the
  tooltip *describes* the trigger). This is the load-bearing divergence from
  Popup's default disclosure linkage — a tooltip **must not** advertise
  `aria-haspopup` / `aria-expanded` / `aria-controls`. See Open Q §2.
- **Not focusable:** the tooltip panel never receives focus and is not in the tab
  order (APG). Focus stays on the trigger the whole time.
- **No interactive content:** the tooltip must not contain focusable/interactive
  descendants — if a consumer needs that, they want a Popover (`role="dialog"`),
  not a Tooltip (APG). Enforcement of text-only content is Open Q §8.
- **Keyboard:** the tooltip shows when the trigger receives focus and hides on
  blur; **`Escape` dismisses** it while the trigger keeps focus (APG; WCAG 1.4.13
  dismissable).
- **WCAG 1.4.13 "Content on Hover or Focus":** dismissable (`Escape`), **hoverable**
  (moving the pointer from trigger onto the tooltip must keep it shown — so the
  hide path keys off leaving *both* trigger and panel), and **persistent** (stays
  until dismissed/blur, no auto-timeout that fights the user). This is stricter
  than `UIToolTipInteraction`'s timeout auto-dismiss and should win on web.
- **Colour-only:** no state conveyed by colour alone (ADR-0019). Contrast per HIG
  system-colour pairings; the e2e axe gate downgrades `color-contrast` to a
  warning (ADR-0005).

## Controlled / uncontrolled

Tooltip is a **presentation surface**, not a value-bearing control — no
`value`/`checked` axis. Its primary driver is **hover/focus**, so the default mode
is fully uncontrolled and event-driven. If the presentation triad is exposed
(Open Q §5) it follows ADR-0015/0017:

- `open?: boolean` — controlled shown state.
- `defaultOpen?: boolean` — uncontrolled seed, default `false`.
- `onOpenChange?: (next: boolean) => void` — fires on every show/hide path
  (hover-in/out, focus-in/out, `Escape`, anchor-loss).

Resolved through the shared `useControllableState` machine and forwarded to
`Popup` as controlled (Popover precedent). A controlled consumer owns the shown
state and only receives the `onOpenChange` notification.

## Open questions for the human

1. **Ship it at all / on which basis? (checkpoint).** Tooltip has **no iOS
   primitive** — it exists only as macOS `.help`/`NSView.toolTip` and
   iPadOS-16 `UIToolTipInteraction`, both pointer-only. Confirm (a) that
   `@liquidify/react` should ship a Tooltip, and (b) that a design-driven build
   from HIG + the macOS/iPadOS expression (DatePicker LQ-738 precedent) is the
   sanctioned basis, given there will be no sim fidelity oracle.
2. **ARIA linkage divergence from Popup.** A tooltip needs `role="tooltip"` +
   trigger `aria-describedby`, **not** Popup's default `haspopup`/`expanded`/
   `controls`. Does `Popup` gain a "describedby / tooltip" ARIA mode, or does
   Tooltip bypass Popup's ARIA wiring and set its own? This gates the "compose
   Popup" decision.
3. **Touch / coarse pointer behaviour.** Hover doesn't exist on touch. Suppress
   the tooltip entirely on coarse pointers, surface it on long-press, or rely on
   focus-only? Apple's expressions are all pointer-only, so there is no precedent
   to copy.
4. **Default placement / auto-flip.** Apple exposes no placement API. Is the React
   default `placement` fixed (e.g. `"top"`) or fully collision-auto-flipping like
   Popup? Confirm the default edge.
5. **Expose the open triad, or hover/focus-only?** Should Tooltip expose
   `open`/`defaultOpen`/`onOpenChange` for programmatic control, or stay purely
   event-driven and uncontrolled? Most web tooltip libraries offer the triad; the
   Apple expression has no open API.
6. **Material default.** No sim reference. Default to `frosted` (matching the
   anchored-surface family), or a dedicated lighter "tooltip" material echoing the
   historical macOS vibrant tooltip? Needs a design call.
7. **Show/hide delay + max-width tokens.** Apple publishes no delay or width
   values. What are the token-backed defaults for hover-open delay (ms) and label
   max-width? No pixel/ms values are invented here.
8. **API shape + text-only enforcement.** (a) Single `label`/`content` text prop
   (mirroring `.help(text)`) vs a compound `Tooltip.Trigger`/`Tooltip.Content`
   (mirroring Popover)? (b) How strictly do we enforce "no focusable descendants"
   — type-level `ReactNode` text, a runtime dev warning, or convention only?
9. **StorySection vocabulary.** No enumerated `STORY_SECTION_VOCAB` was found for
   Tooltip; proposed sections (Placement / Delay / Focus vs Hover) follow
   precedent style only — confirm the authoritative vocab before `/plan-spec`.
