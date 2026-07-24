# Page Control — behaviour brief

Authoritative synthesis for `/plan-spec`. Sources: the authentic iOS-26 simulator
render (`refs/sim/page-control/{light,dark}/…`), the demo-app Swift source
(`~/Projects/demo-app/Sources/Screens/Controls/PageControlDemo.swift`), Apple HIG
(design intent, ADR-0005), the SwiftUI `TabView`/`.page` surface + the underlying
`UIPageControl`, and the WAI-ARIA APG Tabs pattern. Render/motion claims cite a
frame; HIG is the design-intent authority. Nothing here re-dumps raw refs.

The React analogue: a **PageControl** — the standalone row of page-indicator dots
(one dot per page, the current page emphasised) that reports and drives the active
page index. In SwiftUI this is not a discrete view; it is the index overlay that
`TabView { … }.tabViewStyle(.page)` synthesises, backed by `UIPageControl`. Per
open question 2 (below), the React component ships as the **bare indicator**; the
paged content is the caller's concern, not a first-class prop.

## SwiftUI surface

`PageControlDemo` builds three `TabView`s over `RoundedRectangle` "page cards"
(demo scaffolding — the tinted slides, `cornerRadius: 20`, `height: 220`, "Page N"
label — are NOT part of the control's own vocabulary; excluded from the spec). The
control surface is entirely the modifier stack on `TabView`:

| Demo section | Modifier stack | Pages | What it exercises |
|---|---|---|---|
| Dots with backing | `.tabViewStyle(.page(indexDisplayMode: .always))` + `.indexViewStyle(.page(backgroundDisplayMode: .always))` | 4 | dots + persistent capsule backing |
| Plain dots | `.tabViewStyle(.page)` (no `indexViewStyle` → `.automatic`) | 3 | bare dots, no backing |
| Interactive backing | `.tabViewStyle(.page(indexDisplayMode: .always))` + `.indexViewStyle(.page(backgroundDisplayMode: .interactive))` | 4 | backing appears only during direct dot interaction |

**States** (per dot / per control):
- *inactive dot* — small, dimmed grey circle (`light/dots-with-backing--page3.png`:
  dots 1, 2, 4 are small grey).
- *active dot* — enlarged, near-white/solid, tracks the current index
  (`light/dots-with-backing--page3.png`: dot 3 enlarged + white while on page 3).
- *backing present / absent* — capsule plate behind the dot row, gated by
  `backgroundDisplayMode` (see Colour/material).
- *disabled* — not exercised by the demo; inferred from `UIPageControl` (open q. 6).
- *single page* — not exercised; `UIPageControl.hidesForSinglePage` implies the
  control should be able to hide itself at one page (inferred, open q. 7).

**Variants** (two orthogonal presentation axes, both enums):
- **index display** — whether the dots show at all: `.always` / `.automatic` /
  `.never` (`IndexDisplayMode`).
- **background display** — whether/when the capsule backing shows: `.always` /
  `.interactive` / `.automatic` (renders as none here) — `.never` also exists in
  the enum (`BackgroundDisplayMode`). Maps to `UIPageControl.backgroundStyle`
  (`.automatic` / `.prominent` / `.minimal`).

**Sizes**: none. No `SizeSweep`/`TintSweep`/`Stateful` wrapper appears anywhere in
`PageControlDemo.swift` (confirmed against `VariantGrid.swift`). `UIPageControl`
exposes no size property and dots are a fixed system metric. **PageControl is
not sizable** — the `## Sizes` spec section takes the "not sizable" boilerplate
(no `size` prop, no `SIZE_SCALE` mapping). There is likewise **no tint axis** for
the control itself: the red/orange/yellow/green in the frames is demo card
content, not an indicator prop (`light/overview--page1.png`).

## API map (SwiftUI → React prop)

`.page(indexDisplayMode:)` / `.page(backgroundDisplayMode:)` are style modifiers;
the underlying model is `UIPageControl` (`numberOfPages`, `currentPage`, …). The
React `PageControl` is the bare indicator, so it re-exposes the `UIPageControl`
model directly plus the two SwiftUI display enums.

| SwiftUI / UIPageControl symbol | React prop | Notes |
|---|---|---|
| `UIPageControl.numberOfPages` | `count` (number, required) | total dots |
| `UIPageControl.currentPage` | `page` / `defaultPage` (0-based) | controlled triad — see Controlled |
| (page change via tap/scrub) | `onPageChange(index: number)` | fires the new index |
| `PageTabViewStyle.IndexDisplayMode` `.always`/`.automatic`/`.never` | `indexDisplay: "always" \| "automatic" \| "never"` | whether dots render; default `"automatic"` |
| `PageIndexViewStyle.BackgroundDisplayMode` `.always`/`.interactive`/`.automatic`/`.never` ≈ `backgroundStyle` `.prominent`/`.automatic`/`.minimal` | `backgroundDisplay: "always" \| "interactive" \| "automatic" \| "never"` (or `backing`) | capsule plate visibility; default `"automatic"` (= none here) |
| `UIPageControl.hidesForSinglePage` | `hidesForSinglePage?: boolean` | inferred; hide when `count === 1` |
| `UIPageControl.allowsContinuousInteraction` | `allowsContinuousInteraction?: boolean` | inferred; scrub across dots |
| `UIPageControl.direction` | (LTR/RTL — follow CSS `dir`, no prop) | inferred |
| `isEnabled` (env) | `disabled?: boolean` | standard control prop |
| `currentPageIndicatorTintColor` / `pageIndicatorTintColor` | (no prop — fixed tokens) | Apple keeps neutral glass; no tint axis |

Controlled-triad split: the numeric index is the single controlled value —
`page` (controlled) / `defaultPage` (uncontrolled) / `onPageChange` (ADR-0017).
`count`, `indexDisplay`, `backgroundDisplay` are plain presentational props, not
part of the triad.

## Colour / material

Indicator dots and the capsule backing are the only theme-reactive surface; card
content is theme-invariant (`light/overview--page1.png` vs `dark/overview--page1.png`).

- **Dots** — neutral, no accent. Inactive = dimmed grey
  (`--lq-color-fill-*` / label-tertiary family); active = near-white solid in
  light (`light/dots-with-backing--page3.png`) and bright white in dark
  (`dark/overview--page1.png`, dot 1 white). No `currentPageIndicatorTintColor`
  is set by the demo — dots stay the system neutral. Map to label/fill neutral
  tokens, not to a tint. Selection is read by **size + brightness**, never colour
  alone (ADR-0019): the active dot is larger and brighter than its neighbours.
- **Backing capsule** (`backgroundDisplay: always`) — a translucent pill behind
  the dot row, just below the card. Light: pale grey-white capsule
  (`light/overview--page1.png`). Dark: a darker translucent charcoal capsule,
  clearly above the background yet see-through, but the diagonal stripes do NOT
  read through it — a near-opaque **frosted** fill at this small scale rather than
  a light-refracting clear glass (`dark/overview--page1.png`). Proposed material:
  **frosted** for the backing plate (glass vocabulary: frosted · regular · clear).
  HIG frames the page-control background as a subtle contrast platform for the
  dots against busy content — consistent with a frosted plate (design intent,
  ADR-0005).
- **Plain dots** (`automatic`/none) — dots render directly on the backdrop with
  no plate (`light/plain-dots--page2.png`; compare the plated row above it in
  `light/overview--page1.png`).

Never invent pixel radii/sizes for dots or capsule — none are given by source or
safely measurable; leave concrete metrics to implementation/token calibration.

## Interaction + motion

- **Page paging** — horizontal `TabView` swipe pages between cards; the active
  dot resizes/brightens in lockstep with the settled index (`light/overview--page1.png`,
  dot 1 active → `light/dots-with-backing--page3.png`, dot 3 active). Only settled
  end-states were captured; no mid-swipe frame — the transition reads as the
  standard iOS page slide but is not separately frame-verified (motion inference).
- **Dot tap / scrub** — `UIPageControl` is interactive: tapping the leading/trailing
  half advances one page; `allowsContinuousInteraction` lets a drag scrub across
  dots. Not captured (driver has no coordinate dot-tap; open q. 1).
- **Interactive backing** (`backgroundDisplay: interactive`) — at rest the capsule
  is absent (`light/interactive-backing--page1.png` matches Plain dots); the plate
  is meant to surface only on/just-after direct dot interaction, then fade. Because
  the capture used a card swipe (not a dot touch), the plate never appeared — the
  reveal itself is **unverified** and must be validated in implementation
  (open q. 1). Design intent (HIG / `UIPageControl` interaction state): backing
  appears while the user interacts with the indicator and recedes afterward.
- **Reduced motion** — not exercised (no OS toggle via the driver). Inferred
  contract (HIG, ADR-0005): honour `prefers-reduced-motion` by cross-fading the
  active-dot emphasis and any backing reveal instead of animating size/slide;
  flagged unconfirmed (open q. 5). Do not invent durations.

## Accessibility

`UIPageControl` carries the `.pageIndicator` accessibility trait (per Apple docs).
The web analogue with the closest interactive semantics is the **APG Tabs
pattern** — an interactive row of single-select indicators.

- **Role** — container `role="tablist"` with a required accessible name
  (`aria-label` / `aria-labelledby`; it renders no visible label of its own).
  Each dot is `role="tab"` with `aria-selected` (`true` on the current page,
  `false` otherwise) — APG Tabs. Each tab's `aria-controls` references its page
  panel *when the caller wires content*; because PageControl ships as the bare
  indicator, `aria-controls` is caller-supplied/optional (open q. 2). Dots carry a
  per-page accessible name ("Page N of M" — inferred wording).
- **Alternative** — if the human decides the dots are display-only (nav is by
  swipe, not by dot activation), the fallback is a non-interactive live indicator
  (`aria-hidden` dots + an SR-only "Page N of M" status). Interactive tablist is
  the recommended default given `UIPageControl` is tappable (open q. 3).
- **aria-orientation** — `horizontal` (default); dots are a horizontal row.
- **Keyboard map** (APG Tabs, horizontal):
  - `Tab` — moves focus into the tablist, landing on the selected tab; `Tab`
    again leaves the group (roving tabindex, one stop).
  - `Left`/`Right` Arrow — previous/next dot; wraps (Left from first → last,
    Right from last → first).
  - `Home`/`End` — first/last dot (optional in APG; include for completeness).
  - `Space`/`Enter` — activate the focused dot if not auto-activated.
  - Activation mode: **automatic** recommended (moving focus changes the page)
    when the page swap has no noticeable latency; otherwise manual. Spec should
    pick automatic to mirror the tap-to-page immediacy of `UIPageControl`.
- **Focus order** — the tablist is a single tab-stop; arrows move within. Focus
  ring on the focused dot (neutral, no tint — no accent colour to choose).

## Controlled / uncontrolled

Single controlled value = the current page index (ADR-0017):

- `page?: number` — controlled 0-based index.
- `defaultPage?: number` — uncontrolled initial index (default `0`).
- `onPageChange?: (index: number) => void` — fires on dot activation / scrub /
  keyboard move with the new index.

`count: number` is required (drives dot count); `indexDisplay` and
`backgroundDisplay` default to `"automatic"`. Passing `page` without
`onPageChange` is a controlled-but-frozen control (standard dev-mode warning per
the existing components' convention). Out-of-range `page`/`defaultPage` (>= `count`)
is a dev-mode error (inferred, mirror collection components).

## Open questions for the human

1. **Interactive-backing reveal never captured.** `backgroundDisplay: interactive`
   only surfaces the capsule on a direct dot touch/scrub, not a card swipe, and the
   driver has no coordinate dot-tap (dots aren't a11y-labelled elements). Confirm
   whether we validate this by coordinate-tapping the dot row during implement, or
   accept the HIG-inferred "appears during interaction, recedes after" contract.
2. **Bare indicator vs. paged container.** Confirm PageControl ships as only the
   dot row (caller owns the paged content and any `aria-controls` wiring), excluding
   all demo card scaffolding (`cornerRadius: 20`, tint gradients, "Page N" label,
   `height: 220`).
3. **Interactive tablist vs. display-only indicator.** `UIPageControl` is tappable,
   so the default is an interactive `role="tablist"` with keyboard nav. Confirm we
   want interactive semantics rather than a display-only `aria-hidden` dots + SR
   status. Also confirm automatic vs. manual tab activation.
4. **`backgroundDisplay` default.** Source "Plain dots" uses the implicit
   `.automatic` (no backing). Confirm the React default is `"automatic"` (no plate)
   vs. requiring an explicit `backgroundDisplay`/`backing` value.
5. **Reduced-motion contract** for active-dot emphasis, page slide, and backing
   reveal is inferred (HIG) — not observable via the driver. Confirm the cross-fade
   fallback before implementation locks it.
6. **Disabled state** is not exercised by the demo; confirm `disabled` styling
   (dimmed, non-interactive) follows the shared control convention.
7. **`hidesForSinglePage`** — confirm whether the React control auto-hides at
   `count === 1` (as `UIPageControl` does) and whether that's a prop or always-on.
8. **StorySection names** — sim-brief proposed `Backing` + `Interactive states`,
   but noted `STORY_SECTION_VOCAB` has no single authoritative file located.
   Confirm canonical section names (e.g. `States` vs `Interactive states`).
