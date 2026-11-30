# Page Control

A standalone page-indicator: the horizontal window of dots (one per visible page, the
current page emphasised) that reports and drives the active page index. It
renders no paged content of its own — the caller owns the pages. Fidelity is
authored against the single iOS 26 baseline engine (ADR-0014); iPadOS 26 and
macOS 26 are framed as overrides of that one engine. The web analogue of the
index overlay SwiftUI synthesises for `TabView { … }.tabViewStyle(.page)`,
backed by `UIPageControl`.

## Purpose

`<PageControl>` is the bare dot indicator for a paged collection — the row of
neutral dots that shows how many pages exist, which one is current, and lets the
user jump between them. In SwiftUI this is not a discrete view: it is the index
overlay `.tabViewStyle(.page)` composes over a `TabView`, whose model is
`UIPageControl` (`numberOfPages`, `currentPage`). The React component re-exposes
that model directly as a controlled index (`value` / `defaultValue` /
`onChange`, ADR-0015/ADR-0017 — the value-bearing naming convention, not a
domain-specific `page`/`onPageChange` pair) plus a required `count`, and
mirrors SwiftUI's two presentational display enums (`indexDisplay`,
`backgroundDisplay`).

The signature reading is neutral, not chromatic: the current page is conveyed by
dot **size + brightness** (a larger, brighter dot), never by colour alone
(ADR-0019). There is **no tint axis** — the red/orange/yellow/green in the
reference frames is demo card content, not an indicator prop; the dots stay the
system neutral. The paged content, and any `aria-controls` wiring to it, is the
caller's concern (see Out of scope).

## Anatomy

The DOM root is a focus-managing `<div role="tablist">` carrying an
`aria-orientation="horizontal"`, `data-size`, `data-index-display`,
`data-background-display`, (during a live scrub) `data-interacting`, and (when
disabled) `data-disabled`. It renders no visible label of its own and
draws no glass material itself — it is the container + roving-focus host.

The public `ref` is `Ref<HTMLDivElement>` and targets this `role="tablist"`
root — the single documented semantic node and the only forwarded ref; there are
no secondary refs. Inherited `LiquidBaseProps` (`className`, `ref`) resolve onto this root.
PageControl does not opt into `SlottableProps`: `asChild` is not supported.

Inside the root, two layered children:

1. **Backing plate (the glass surface)** — a single frosted capsule
   (`GlassPrimitive material="frosted"`) seated behind the dot row, gated by
   `backgroundDisplay`. At small scale it reads as a near-opaque frosted plate
   (in dark, the diagonal background stripes do **not** pass through it), i.e. a
   subtle contrast platform for the dots against busy content (HIG, ADR-0005).
   It is `aria-hidden` and purely presentational; it is the **only** glass in the
   component. When `backgroundDisplay` resolves to none, this element is not
   rendered.
2. **Dot row** — a flex row of up to seven visible dots, each a `<button role="tab">` (the
   moving/emphasised element). The current dot carries `aria-selected="true"`,
   is enlarged and brightened; the rest carry `aria-selected="false"` and read
   small + dimmed. Each dot's empty visible-circle span is presentational; the accessible
   name ("Page N of M") lives on the `role="tab"` button.

Each `role="tab"` receives a **stable, deterministic id** derived from the
consumer-supplied `id` prop (`${id}-tab-${i}`); when no `id` is given a stable
per-instance id is generated once (via `useId`) and reused across renders, so
`aria-controls`/`aria-labelledby` references never churn (audit §8, §16). Dots
are homogeneous positional items with no per-item data, so the React child
`key` is the page index — the collection identity is the stable tab `id`, not
the array position.

### StorySections

The Storybook page (`Controls/PageControl`) uses only titles from the sanctioned
`STORY_SECTION_VOCAB` (resolves open question 8): **Styles** (the
`indexDisplay` × `backgroundDisplay` presentation matrix — dots-with-backing,
plain dots, interactive backing), **Sizes** (`regular` × `large`, each plain and
with a persistent backing plate), **States** (rest, focused, disabled, and
the single-page/hidden case), and **Controlled** (a live, controlled dot row —
`value` + `onChange` round-trip through parent `useState`, caption mirrors the
committed page index). No off-vocabulary "Backing" / "Interactive states"
titles. Every section is rendered light + dark; no in-story provider wrappers
(dark is the Storybook global toggle, ADR-0020 / `no_story_styling`).

## Variants

Two **orthogonal presentational enums**, each mapping one SwiftUI display
modifier to one React prop. Both resolve via `data-*` attribute selectors in the
shared component CSS (never inline style). Neither is a `variant` in the
init-form sense; there is no `variant` prop and no `tint` axis.

- **`indexDisplay?: "always" | "automatic" | "never"`** (default `"automatic"`)
  — whether the dots render at all. Maps SwiftUI
  `PageTabViewStyle.IndexDisplayMode`. `"always"` always shows the row;
  `"never"` never renders it (the control is present but the row is hidden);
  `"automatic"` shows the row whenever there is more than one page (and is thus
  the natural home for the `hidesForSinglePage` behaviour — see States).
- **`backgroundDisplay?: "always" | "interacting" | "automatic" | "never"`**
  (default `"automatic"`) — whether/when the frosted backing plate shows. Maps
  SwiftUI `PageIndexViewStyle.BackgroundDisplayMode` (≈ `UIPageControl.backgroundStyle`).
  The React value `"interacting"` is a deliberately different spelling from
  SwiftUI's `.interactive` case — `material_scale.py` (D6, ADR-0010) bans the
  quoted string `"interactive"` from React source as the removed `GlassMaterial`
  tier, an unrelated axis this presentational enum must not collide with.
  `"always"` = persistent plate (`.prominent`); `"interacting"` = the plate
  mounts while the user is scrubbing (a held pointer that has travelled, never
  a plain tap) and unmounts on release or cancel (`UIPageControl` interaction
  state — see Interaction; the reveal is HIG-inferred, resolves open question 1);
  `"automatic"` and `"never"` = no plate in this reference (`.automatic` /
  `.minimal`). Default `"automatic"` renders **no plate**, matching the source
  "Plain dots" section (resolves open question 4).

### SwiftUI → React prop map

| SwiftUI / `UIPageControl` symbol | React `<PageControl>` | Notes |
|---|---|---|
| `UIPageControl.numberOfPages` | `count: number` (required) | Total pages; the visible window contains at most seven indicators. |
| `UIPageControl.currentPage` | `value` / `defaultValue` (0-based) | Controlled triad (ADR-0015/ADR-0017 — the library-wide value-bearing naming convention, chosen over a domain-specific `page`/`defaultPage` pair so `controlled_props` recognises the triad); `value` controlled, `defaultValue` uncontrolled seed (default `0`). |
| page change (tap / scrub / keyboard) | `onChange?: (index: number) => void` | Fires the new 0-based index on activation. |
| `PageTabViewStyle.IndexDisplayMode` `.always`/`.automatic`/`.never` | `indexDisplay?: "always" \| "automatic" \| "never"` | Whether the dot row renders; default `"automatic"`. |
| `PageIndexViewStyle.BackgroundDisplayMode` `.always`/`.interactive`/`.automatic`/`.never` (≈ `backgroundStyle` `.prominent`/`.automatic`/`.minimal`) | `backgroundDisplay?: "always" \| "interacting" \| "automatic" \| "never"` | Frosted plate visibility; default `"automatic"` (= no plate here). React spells the SwiftUI `.interactive` case `"interacting"` — `material_scale.py` bans the former as the removed `GlassMaterial` tier. |
| `UIPageControl.hidesForSinglePage` | `hidesForSinglePage?: boolean` (default `true`) | Hide the row when `count === 1`. **Deliberate divergence:** UIKit applies it unconditionally, React folds it into `indexDisplay="automatic"` only — `"always"` shows a lone dot, `"never"` hides regardless (resolves open question 7). |
| `UIPageControl.allowsContinuousInteraction` | `allowsContinuousInteraction?: boolean` (default `true`) | Press-drag scrubs the row dot-to-dot, committing each dot the pointer settles over (resolves open question 1). `false` leaves the discrete dot tap + keyboard, and makes `backgroundDisplay="interacting"` inert (no scrub to reveal the plate for). |
| `UIPageControl.direction` `.natural`/`.leftToRight`/`.rightToLeft` | (follow CSS `dir`; no prop) | LTR/RTL from the effective document direction; the pointer→index mapping measures the painted dot rects, so it mirrors for free. |
| `UIPageControl.direction` `.topToBottom`/`.bottomToTop` | (none) | Vertical page controls are out of scope for v1; the root is `aria-orientation="horizontal"` (see Out of scope). |
| `UIPageControl.preferredIndicatorImage` / `setIndicatorImage(_:forPage:)` | (none) | Per-page symbol indicators are out of scope; every dot is the same neutral circle (see Out of scope). |
| (no Apple equivalent) | `size?: PageControlSize` (`"regular" \| "large"`, default `"regular"`) | A web-only geometry axis (ADR-0018): `UIPageControl` ships one dot metric, but a full-bleed web pager needs a legible step up. Not a `.controlSize(_:)` mapping — see Sizes. |
| `UIPageControl.progress` (`UIPageControlProgress` / `UIPageControlTimerProgress`) | (none) | The progress/timer page-control styles are out of scope (see Out of scope). |
| `label: () -> Label` (accessible name) | `aria-label` / `aria-labelledby` (required) | The tablist renders no visible label of its own. |
| `isEnabled` (env) | `disabled?: boolean` | Standard control convention; dims + removes from tab order. |
| `currentPageIndicatorTintColor` / `pageIndicatorTintColor` | (no prop — fixed neutral tokens) | Apple keeps the dots neutral glass; no tint axis (ADR-0019). |

The single controlled value is the numeric page index; `count`,
`indexDisplay`, `backgroundDisplay`, `hidesForSinglePage`, and
`allowsContinuousInteraction` are plain presentational/behavioural props, not
part of the triad.

## States

State is derived from the resolved `value` (the page index, controlled or internal), the `count`,
the `disabled` prop, the `indexDisplay`/`backgroundDisplay` enums, and runtime
focus/pointer (`:focus-visible`, an in-flight dot interaction). Per-dot,
selection is conveyed by size + brightness, not colour (ADR-0019).

Per-dot states:

| Dot state | Behaviour |
|---|---|
| `inactive` | Small, dimmed neutral circle; `aria-selected="false"`; `tabIndex={-1}`. `data-state="inactive"`. |
| `active` | Enlarged, brightened near-solid circle at the current index; `aria-selected="true"`; the single roving `tabIndex={0}`. `data-state="active"`. |
| `focused` | `:focus-visible` ring on the focused dot (neutral, no tint); visible on keyboard only. |
| `disabled` | Whole control dimmed + non-interactive; `pointer-events: none`; each dot `tabIndex={-1}`; root `aria-disabled`. |

Control-level states:

| Control state | Behaviour |
|---|---|
| `visible` | Dot row rendered (`indexDisplay="always"`, or `"automatic"` with `count > 1`). |
| `hidden` | Row not rendered (`indexDisplay="never"`, or `"automatic"` with `count === 1` and `hidesForSinglePage`). The root remains in the DOM. |
| `plate-absent` | Backing not rendered (`backgroundDisplay` `"automatic"`/`"never"`, or `"interacting"` at rest). |
| `plate-present` | Frosted backing rendered (`backgroundDisplay="always"`, or `"interacting"` while interacting). |

### Transition matrix

| From \ Event | activate dot _j_ (tap/Enter) | Arrow key (prev/next) | `Home`/`End` | interaction begin | interaction end | `value` prop → _k_ | `disabled`→true | `disabled`→false | `count`/`indexDisplay` change |
|---|---|---|---|---|---|---|---|---|---|
| `active` @ _i_ (enabled) | → `active` @ _j_; `onChange(j)` | → `active` @ _i±1_ (wraps); `onChange` | → `active` @ `0`/`count−1`; `onChange` | plate: `interacting`→`plate-present` | plate: `interacting`→`plate-absent` | → `active` @ clamped _k_ (no `onChange`) | → `disabled` (blur if focused) | — | re-clamp `value` into `[0,count−1]`; re-eval `visible`/`hidden` |
| `focused` @ _i_ | as above + retains ring | as above, ring follows focus | as above | as above | as above | ring stays; selection → _k_ | → `disabled` (blur) | — | as above |
| `disabled` | ignored | ignored | ignored | ignored | ignored | stored, applied on re-enable | — | → `active`/`focused` restored | re-clamp stored `value` |
| `hidden` | n/a (no dots) | n/a | n/a | n/a | n/a | index stored | → `disabled` | — | may become `visible` when `count > 1` |

Automatic activation: moving focus with an Arrow/Home/End key **changes the
page** (mirrors the tap-to-page immediacy of `UIPageControl`); there is no
separate manual `Enter` step required (open question 3 — automatic chosen).
Out-of-range `value`/`defaultValue` (`< 0` or `>= count`) clamps into
`[0, count−1]` and emits a dev-mode warning, mirroring the collection components.

## Sizes

PageControl extends `SizedControlProps` with `size` narrowed to
`export type PageControlSize = Extract<Size, "regular" | "large">`, default
`regular`. The root stamps `data-size` **unconditionally** (the Button/Toggle
pattern, not the omit-on-default style) so both values are always addressable in
CSS and tests. The `<HTMLDivElement>` type argument narrows the forwarded `ref`
to the concrete `role="tablist"` root.

| Size      | Dot (inactive) | Dot (active) | Gap / pad | Notes                                              |
|-----------|----------------|--------------|-----------|----------------------------------------------------|
| `regular` | `--lq-space-8` | `--lq-space-12` | `8` / `4` | Default; the standard iOS dot row under paged content. |
| `large`   | `--lq-space-12` | `--lq-space-16` | `12` / `8` | Prominent, full-bleed pagers (onboarding, a media pager) where the dots must read at arm's length. |

Geometry is one step of the shared `--lq-space-*` scale apart — the large
inactive dot is the regular *active* dot — so the row keeps its proportions and
`large` is a pure custom-property re-point: `[data-size="large"]` overrides the
four component-local knobs (`--lq-page-control-pad`, `-dot`, `-dot-active`,
`-dot-gap`) and every geometry rule inherits them. No per-size rule duplication,
no inline px (ADR-0003/0025).

`mini` / `small` / `xlarge` are intentionally excluded: below `regular` the dots
stop resolving as distinct marks at a glance, and `xlarge` has no reference in
the demo-app. `UIPageControl` itself exposes no size property — the `large` step
is a web affordance for contexts iOS handles with a bespoke indicator, not a
mapped Apple axis (see the SwiftUI → React map).

On coarse pointers each dot's hit target clamps up to `--lq-hit-target-touch`
(44pt) via `(pointer: coarse) and (hover: none)` at **both** sizes, so `regular`
never falls below the touch floor while the visible circle keeps its metric.

## Interaction

- **controlled: yes.** Single controlled value = the current page index
  (ADR-0015/ADR-0017 — named per the library-wide value-bearing convention,
  not the domain-specific `page`/`onPageChange` pair). `value?: number`
  (controlled 0-based index), `defaultValue?: number` (uncontrolled seed,
  default `0`), `onChange?: (index: number) => void`.
  **Controlled mode is entered iff `value !== undefined`** (audit §8); otherwise
  `defaultValue ?? 0` seeds internal state. `onChange` fires the new index on
  every dot activation, keyboard move, or scrub commit; a controlled parent that
  ignores it leaves the control frozen (standard dev-mode warning when `value` is
  supplied without `onChange`).
- **Dot tap.** Pointer-down on a dot activates that page: `onChange(j)` and
  (uncontrolled) internal index → _j_. Following `UIPageControl`, a tap on the
  leading/trailing region can also be interpreted as prev/next by one; v1 treats
  a direct dot tap as jump-to-that-dot (the unambiguous mapping).
- **Continuous scrub.** With `allowsContinuousInteraction` (default `true`), a
  press-drag across the dot row scrubs the active index dot-to-dot: pointer-down
  jumps to the dot under the pointer, each `pointermove` with a button held
  commits the dot it settles over, and the last committed index stands on
  release. The root takes **pointer capture** on press so the scrub keeps
  tracking once the pointer leaves the row, and the row sets `touch-action:
  none` so the browser cannot claim the drag as a pan. With
  `allowsContinuousInteraction={false}` the drag is inert — only the discrete
  dot tap and the keyboard commit. Every commit goes through the same dedup as
  the keyboard, so a drag inside one dot's band fires `onChange` once, not per
  `pointermove`.
- **Interacting plate.** A live **scrub** sets `data-interacting="true"` on the
  root, which is what `backgroundDisplay="interacting"` mounts its frosted plate
  off; it unmounts on release, cancel, or a mid-gesture `disabled`. The press is
  promoted to a scrub only once the held pointer has travelled **3 CSS px** from
  its origin, and stays promoted for the rest of the gesture even if it returns
  to the origin. A plain dot tap therefore never reveals the plate — a press-gated
  reveal flashes the backing for the frame the click lasts, which reads as a
  flicker, and `.interactive` shows the backing while the user is *moving*
  through pages. It follows that `"interacting"` is inert under
  `allowsContinuousInteraction={false}`: with no scrub, there is nothing to
  reveal for (HIG-inferred, resolves open question 1).
- **Pointer-to-index mapping** picks the dot whose **measured centre** is
  nearest the pointer's `clientX`. Measuring the painted rects makes the mapping
  direction-agnostic: under `dir="rtl"` the flex row paints index `0` last and
  the rects carry that mirrored order, so the visually-leading dot resolves to
  index `0` without consulting `resolveDirection`. With no dot mounted
  (`indexDisplay` hiding the row) the mapping resolves to the current page and
  the request is dropped as a same-index commit.
- **Keyboard** (WAI-ARIA APG Tabs, horizontal, automatic activation):
  - `Tab` moves focus into the tablist landing on the **selected** dot (roving
    `tabIndex`, one stop); `Tab` again leaves the group.
  - `←`/`→` move to the previous/next dot and **change the page** (wraps: `←`
    from first → last, `→` from last → first).
  - `Home`/`End` move to the first/last dot and change the page.
  - `Space`/`Enter` activate the focused dot (redundant under automatic
    activation, but honoured).
  - Each handled key `preventDefault`s and commits the new index. A held
    Arrow at a boundary (with wrap) keeps advancing; a held key against a
    controlled parent that rejects the request fires `onChange` at most once
    per distinct index (cross-mode dedup), never on every key-repeat tick.
- **Disabled.** `disabled` removes every dot from the tab order
  (`tabIndex={-1}`), sets `pointer-events: none`, and hard-suppresses every
  pointer and key handler (charter §3 Shape-W — every handler, including the
  scrub `pointermove`). Toggling `disabled` **true** while a dot is focused
  **blurs** the root so focus leaves the control alongside its removal from the
  tab order (open question 6 — dimmed + non-interactive per the shared control
  convention).
- **Motion.** The active-dot size/brightness emphasis and the interactive-plate
  reveal are CSS transitions off `data-state` / a `data-interacting` hook; the
  page slide itself belongs to the caller's paged content (not this control).
  `prefers-reduced-motion: reduce` is honoured by **cross-fading** the active-dot
  emphasis and the plate reveal instead of animating size/scale (HIG-inferred,
  open question 5 — no invented durations; calibrated in implement).

## Accessibility


### Consumer-owned text contract
getPageLabel(index, count) is required. Each page name is supplied by that callback.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

- **Role.** The interactive analogue of `UIPageControl` (which carries the
  `.pageIndicator` trait and is tappable) is the WAI-ARIA APG **Tabs** pattern:
  the root is `role="tablist"` with `aria-orientation="horizontal"` and a
  **required accessible name** (`aria-label` / `aria-labelledby`; it renders no
  visible label). Each dot is `role="tab"` with `aria-selected` (`true` on the
  current page, `false` otherwise). Interactive tablist is the default over a
  display-only `aria-hidden` indicator because the dots are tappable (open
  question 3).
- **`aria-controls`.** Each `role="tab"` may reference its page panel via
  `aria-controls` **when the caller wires content**; because PageControl ships as
  the bare indicator, `aria-controls` is caller-supplied and optional (open
  question 2). Tab ids are stable/deterministic (`${id}-tab-${i}`) so a caller's
  `aria-controls`/panel `aria-labelledby` references never churn.
- **Accessible name per dot.** Each tab carries "Page N of M" (1-based N),
  keeping the announcement meaningful without a visible label. An optional
  `getPageLabel(index, count)` formatter receives the original zero-based page
  index and total count and returns the complete accessible name; its default
  must be supplied through getPageLabel. It must be pure and return a meaningful name.
- **Keyboard** matches the APG Tabs map above: `Tab` (single stop, roving
  `tabIndex`), `←`/`→` (wrap), `Home`/`End`, automatic activation.
- **Focus** is a single tab-stop landing on the selected dot; arrows move within.
  The focus ring is on the focused dot, neutral (no tint — no accent to choose),
  meeting WCAG 2.2 SC 2.4.13 on `:focus-visible`.
- **Colour-only** (ADR-0019): selection uses size + brightness. OS increased
  contrast selects existing `-ic` tokens. Forced colors retain a system-colored
  hollow/filled distinction and visible focus outline.
- **Disabled.** The root uses `aria-disabled` + `data-disabled` (no native
  `disabled` on a `<div>`); every dot leaves the tab order and every handler
  hard-returns; a focused disabled control is blurred.
- **RTL.** Dot order and pointer mapping follow the effective document
  direction; the keyboard arrows keep their physical meaning while selection
  order mirrors.

### Responsive indicator window

At most seven page buttons render. A ResizeObserver reduces that number when
fewer token-sized hit slots fit in the constrained root; it disconnects on
unmount. The selected page stays near the center except at the list endpoints.
Smaller edge circles signal additional pages outside the window. Each visible
dot keeps its original `${id}-tab-${index}` identity and original page/total
name; total count is never replaced with visible count. Server rendering uses
the same initial seven-page maximum, then measures after hydration.

Arrow keys traverse every original index and wrap at the actual collection
boundaries. Home/End reach the real first/last page. Accepted external updates,
count changes and resizing keep in-control focus on the selected page, even if
its previous button unmounts. Outside focus is not pulled into the control.
Rejected controlled requests do not shift the window. Pointer scrubbing measures
only rendered button centers; subsequent native pointer clicks do not override
the already-handled press/scrub. Keyboard, AT and programmatic clicks remain
available. Under RTL, Right Arrow moves physically right and Left Arrow left,
including nested LTR overrides.

`getPageLabel?: (index: number, count: number) => string` supports localization:

```tsx
<PageControl
  count={40}
  aria-label="Páginas"
  getPageLabel={(index, count) => `Página ${index + 1} de ${count}`}
/>
```

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw px
or colour literals, and no absolute unit anywhere in source (ADR-0003/0025).
Resolution is via `data-*` attribute selectors in the shared component CSS, not
inline `style` (only the engine's glass custom-prop carve-out via
`GlassPrimitive` is allowed inline).

- **Padding (both axes):** one `--lq-page-control-pad` token feeds the row's
  horizontal and vertical padding symmetrically (ADR-0026, `padding_symmetry`).
- **Dot geometry:** component-local custom props `--lq-page-control-dot`
  (inactive dot diameter), `--lq-page-control-dot-active` (active dot diameter),
  and `--lq-page-control-dot-gap` (inter-dot gap), composed from `--lq-space-*`.
  Dot radius is `--lq-radius-pill`. These four knobs — plus the pad above — are
  the ONLY thing the `size` axis moves: `[data-size="large"]` re-points them one
  step up the space scale and every geometry rule inherits the new values (see
  Sizes).
- **Dot colour (neutral, no tint):** inactive = a dimmed neutral fill from the
  label/fill family (`--lq-color-fill-tertiary` / `--lq-color-label-tertiary`);
  active = the bright neutral (`--lq-color-label-primary` resolving near-white in
  dark, near-solid in light). No `currentPageIndicatorTintColor` — the dots map
  to neutral label/fill tokens, never a system accent.
- **Backing plate (frosted glass):** `GlassPrimitive material="frosted"` owns its
  `--lq-glass-*` through the engine; the capsule radius is `--lq-radius-pill` and
  its inset from the dot row is `--lq-page-control-plate-pad`. PageControl does
  not reference glass surface tokens directly (the engine owns them).
- **Hit target:** `--lq-hit-target-touch` gives each button a distinct layout
  slot on coarse pointers. Its presentational circle retains the original dot
  geometry. No invisible overlapping hit overlays are used.
- **Motion:** active-dot emphasis and plate reveal read component transition
  tokens (`--lq-duration-*` / `--lq-ease-*`); concrete values are calibrated in
  implement against the reference (no invented durations here). Reduced motion
  swaps scale animation for a token cross-fade.
- **`-ic` increased contrast** is selected locally under OS `prefers-contrast:
  more`, using the existing primary/tertiary light/dark `-ic` tokens. The
  material engine is unchanged. Forced colors use token-backed `CanvasText`
  strokes (hollow inactive circles, filled selected circle) and a `Highlight`
  focus outline. This does not add app-provider contrast propagation.

Any token gap is closed by adding a semantic token to `@liquidify/tokens` and
amending this section — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS 26 is the base; iOS/iPadOS 26 override it (the
iOS 44pt touch-target clamp on the dots is the primary iOS override). Both light
and dark schemes are required; the dots + frosted plate are the only
theme-reactive surface (card content in the reference is theme-invariant).

Per-page HIG source pages (design intent, ADR-0005): iOS/iPadOS Page Controls
(`developer.apple.com/design/human-interface-guidelines/page-controls`) and the
`UIPageControl` / `TabView`-`.page` behaviour. macOS has no first-class page
control; the macOS render is the same neutral dot row at the base engine.

The column headers below are **viewport breakpoints** (the canonical Tailwind
labels `viewport_matrix.py` requires), distinct from the `regular` / `large`
size prop. The selected size resolves through tokens inside each viewport; the matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the dots-with-backing row at a mid index
(light + dark) across the five viewports on Chromium per scheme;
device-emulated `ios`/`ipados` projects and the full
`indexDisplay × backgroundDisplay × count` parametrisation are a v0.1 follow-up
(LQ-tbd), consistent with the other controls.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   dots-with-backing row at a mid index (light + dark) captured on Chromium
   across the 5 viewport widths, `maxDiffPixelRatio` ≤ 0.005. Full
   (platform × indexDisplay × backgroundDisplay × count) matrix coverage is the
   v0.1 follow-up (LQ-tbd), not required for this gate.
4. `PageControlProps extends SizedControlProps<HTMLDivElement>` — exposes
   `regular` / `large` size, no `material` / `perf` / `tint` / `asChild`; `ref`
   forwards as `Ref<HTMLDivElement>` to the `role="tablist"` root. The optional
   `getPageLabel(index, count)` formatter names original zero-based positions.
5. Controlled mode is entered iff `value !== undefined`; `onChange` fires the
   new 0-based index exactly once per distinct commit (cross-mode dedup);
   out-of-range `value`/`defaultValue` clamps into `[0, count−1]` with a dev-mode
   warning.
6. The root is `role="tablist"` with a required accessible name; each dot is a
   `role="tab"` with `aria-selected`, a stable deterministic id, and the
   "Page N of M" name; APG Tabs keyboard map (Arrows wrap, Home/End, automatic
   activation) works; selection is conveyed by size + brightness, not colour
   (ADR-0019); axe passes (`runAxeWithHigPolicy`, contrast downgraded per
   ADR-0005).
7. The only glass surface is the frosted backing plate (`GlassPrimitive
   material="frosted"`); the dots are token-neutral; every length is a
   `var(--lq-*)` token and one `--lq-page-control-pad` feeds both padding axes.
8. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `padding_symmetry.py`, `story_sections.py`, `tsdoc_presence.py`, and
   `mutation_probe.py` all green.
9. The mutation probe inserted in step 05 was confirmed red before removal;
   `Mutation-Probe:` trailer present on the test commit.
10. Cross-model adversarial review on the diff returns no Major+ findings, or
    each is annotated `won't-fix` with an ADR pointer.

## Out of scope

- **Paged content / container.** PageControl is the bare dot indicator only; the
  caller owns the pages, the swipe/scroll paging, and any `aria-controls`
  wiring. All demo card scaffolding (`cornerRadius: 20`, tint gradients,
  "Page N" label, `height: 220`) is excluded (open question 2).
- **Tint axis.** The dots stay neutral; there is no `tint` prop and no
  `currentPageIndicatorTintColor` / `pageIndicatorTintColor` equivalent
  (ADR-0019). Reference card colours are demo content, not indicator state.
- **Sizes below `regular` / above `large`.** The axis is the two-value
  `regular · large` subset; `mini` / `small` / `xlarge` are excluded (see Sizes).
- **Display-only indicator mode.** The `aria-hidden` dots + SR-only "Page N of M"
  status fallback is deferred; v1 ships the interactive `role="tablist"` (open
  question 3). Manual (non-automatic) tab activation is likewise deferred.
- **Leading/trailing-half tap = prev/next.** v1 maps a direct dot tap to
  jump-to-that-dot; the `UIPageControl` half-region prev/next affordance is
  deferred.
- **Per-page indicator images.** `UIPageControl.preferredIndicatorImage` and
  `setIndicatorImage(_:forPage:)` (per-page SF Symbols in place of dots) are
  deferred; every dot is the same neutral circle.
- **Progress / continuous style page controls.** The iOS
  `UIPageControl.ProgressStyle` / interaction-progress variants are deferred.
- **GPU shader passes.** CSS/SVG only (ADR-0011); the frosted plate is the
  engine's material, no shader.
- **Vertical orientation.** Horizontal-only for v1; the root emits
  `aria-orientation="horizontal"`. Vertical page controls are deferred.


### Invalid numeric inputs

count must be a finite nonnegative integer; invalid counts render no pages.
Nonfinite or fractional value/defaultValue resolves to index0 without rounding.
Valid finite integer indices retain the existing range clamp and diagnostic.
Normalization does not emit onChange by itself; normal keyboard/pointer requests
still use the existing controlled/uncontrolled ownership contract.
