# Link

A navigation/action surface of @liquidify/react, and the shared base
`ShareLink` composes. Renders Apple's Liquid Glass material on its capsule
variants — via Button's four-layer glass engine — with SwiftUI-grade fidelity
across iOS 26, iPadOS 26, and macOS 26.

## Purpose

A control that opens a URL — the SwiftUI `Link<Label>`. `Link` is a `Button`
under the hood whose action opens `destination` via the environment `openURL`
action, so it inherits the full `buttonStyle` surface; Link's React port
mirrors that inheritance structurally by **composing** {@link Button} rather
than re-implementing its glass rendering.

Link is **polymorphic over its root**. Given an `href` it is a navigation
trigger — a native `<a href>` (activating it leaves the page). Given **no**
`href` it is an action trigger — a native `<button>` (the shape `ShareLink`
composes for its share action, which has a payload but no destination). That
single semantic axis (navigation vs action) is why the root element varies;
everything else (variant taxonomy, size, tint, icon slots, press motion) is
Button's surface, reused, not re-derived.

Authentic reference: `~/Projects/demo-app` `LinkDemo.swift` on the iOS-26
simulator (read-only, ADR-0027) — `refs/sim/link/{light,dark}/{styles,tint-palette}.png`.
The Apple API surface is folded in from
`developer.apple.com/documentation/swiftui/link.json` (HIG remains the
design-intent authority, ADR-0005).

## Anatomy

DOM root is polymorphic: a single native `<a href="…">` in **navigation mode**
(an `href` is supplied), or a native `<button>` in **action mode** (no `href`).
Either way Link achieves its Liquid Glass surface by composing {@link Button}:

- **Navigation mode** renders `<Button asChild variant={…} tint={…}>` around a
  native `<a>` (D4 Slot composition, per Button's own spec: *"with `asChild` it
  merges its glass surface onto the single element child… e.g. an `<a>`"*) — so
  the anchor IS the merged root, carrying Button's glass class, `data-*`
  attributes, and handlers directly. Because that Slot seam does not render
  Button's own content row, Link assembles its own `PressableContent`
  (`lq-button-content` host class, matching Button's content geometry) inside
  the anchor to carry the `leadingIcon` / `trailingIcon` slots + gap.
- **Action mode** renders a plain `<Button variant={…} …>{children}</Button>`
  (a native `<button>`), which supplies the glass surface, content row, icon
  slots, icon-only stamping, and native `disabled` directly.

Link introduces no intermediate wrapper element and no glass surface of its own;
it never calls `useGlass` directly (that call lives inside the composed Button).

Composed anatomy (Button's):

- Glass surface — Button's four-layer engine — present on the capsule variants
  (`bordered` / `borderedProminent` / `glass` / `glassProminent`). `plain` /
  `automatic` / `borderless` render as flat text with no glass layer.
- Content slot — `children`: a string title (`Link(_ title:, destination:)`)
  or an arbitrary node (`Link(destination:) { Label }`), optionally flanked by
  the `leadingIcon` / `trailingIcon` glyph slots.
- Focus ring — Button's CSS `outline`, rendered on the merged root via the same
  `--lq-focus-ring-color` token chain.

## Variants

`variant` is the SwiftUI `buttonStyle` Link inherits from `Link`'s `Button`
ancestry, forwarded verbatim to the composed Button. Because Link is now the
shared base `ShareLink` composes, its `variant` union is the **full**
`ButtonVariant` set — `automatic`, `plain`, `bordered`, `borderedProminent`,
`borderless`, `glass`, `glassProminent`, `translucent` — not the earlier
restricted subset (superseded; see Out of scope).

| `variant` (SwiftUI buttonStyle) | Surface | Label colour |
|---|---|---|
| `plain` (**default**) | None (chromeless) — flat text, no glass | Accent blue, theme-stable |
| `automatic` | Context default — text-only, no capsule | System blue |
| `bordered` | Frosted Liquid-Glass capsule (refracts bg) | Accent blue |
| `borderedProminent` | Solid accent-blue fill | White |
| `borderless` | Text-only, no capsule | System blue |
| `glass` | Live Liquid-Glass capsule refracting the backdrop | Blue |
| `glassProminent` | Solid tint fill with prominent specular edge | White |
| `translucent` | Tint-accent fill mixed toward transparent | Accent |

Default is `plain` — the demo's bare `Link("Apple Developer", destination:)`,
un-styled. This diverges deliberately from Button's default (`automatic`).

`tint` (restricted `LiquidColor`, `TintableControlProps`) recolours the label
and washes the glass capsule with the same hue, forwarded verbatim to the
composed Button's tint mechanism (`--lq-tint-current`, the `[data-tint]` CSS
map; `gray` pins to system-gray-1).

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `destination: URL` | `href` | The URL to open — rendered as the anchor's native `href`. **Optional**: omit for action mode (renders a `<button>`). |
| `Link(_ title:, destination:)` / `Link(_ titleKey:, destination:)` | `children` (string) | Title-as-text form (demo: `plain`, `bordered`, `prominent`, `Visit`). |
| `Link(destination:) { Label(...) }` | `children` (node) + `leadingIcon` / `trailingIcon` | Slot form — the label node, plus explicit leading/trailing glyph slots (demo: `label` row, `safari` glyph + "Documentation"). |
| `.buttonStyle(_:)` | `variant` | Full `ButtonVariant` set — names kept 1:1 with SwiftUI. Default `plain`. |
| `.controlSize(_:)` | `size` | `small \| regular \| large`, forwarded to Button. Default `regular`. |
| `.disabled(_:)` | `disabled` | Native on the `<button>` (action mode); `aria-disabled` + inert on the `<a>` (navigation mode). |
| `.tint(color)` | `tint` | Restricted `LiquidColor` (13 system colours) — recolours label + capsule wash. |
| *(web-only, no SwiftUI analogue)* | `target` | New-tab (`"_blank"`) vs same-tab (default). |
| *(web-only, derived — not a prop)* | `rel` | Auto-computed `"noopener noreferrer"` whenever `target="_blank"`; never settable directly (security-critical, ADR-0017). |
| `openURL` side-effect | `onClick` / `onPress` | Optional passthrough. In navigation mode does **not** call `preventDefault()`; both fire, in order, when supplied. |

**Controlled-triad splits:** none (ADR-0015). Link has no `value` / `checked`
/ `selected` and no `onChange` — see Interaction.

## States

Full transition matrix — the states Link inherits from the composed Button.

| State | Behaviour |
|---|---|
| `default` | Resting surface (flat text on `plain`; resting glass on the capsule variants); pointer cursor. |
| `hover` | Subtle scale-up (`--lq-motion-hover-scale`) on the capsule variants; `plain` dims slightly. ≤120ms ease. |
| `pressed` | Button's "clear fade" — fill + label ease toward transparent (`--lq-motion-press-clarity`) on the capsule variants; `plain` text dims briefly. Release fires navigation (nav mode) or the action handler (action mode). |
| `focused` | Glass-rendered `:focus-visible` ring (Button's), visible only on keyboard focus; present on all variants including `plain`. |
| `disabled` | In action mode the native `<button>` `disabled` state (removed from tab order, all interaction suppressed). In navigation mode the anchor is marked `aria-disabled="true"` and its default navigation + handlers are prevented (a native anchor has no `disabled` attribute). |

## Sizes

**Sizable.** `LinkProps extends SizedControlProps, TintableControlProps`
(ADR-0023, amended — Link is now the shared base `ShareLink` composes, so it
carries ShareLink's full surface). The `size` axis is the `small · regular ·
large` subset (`Extract<Size, "small" | "regular" | "large">`), forwarded
verbatim to the composed {@link Button} and resolved via Button's `data-size`
selectors.

| `size` | Min-height | Padding-x | Label |
|---|---|---|---|
| `small` | `--lq-space-32` | `--lq-space-12` | `--lq-font-size-footnote` |
| `regular` (**default**) | `--lq-space-40` | `--lq-space-16` | `--lq-font-size-body` |
| `large` | `--lq-space-52` | `--lq-space-20` | `--lq-font-size-headline` |

The exact geometry is Button's own (Link mints no size tokens). The `plain` /
`automatic` / `borderless` variants have no capsule chrome to size — they are
inline text at the resolved label ramp. On coarse pointers the composed root's
hit target clamps up to `--lq-hit-target-touch` (44pt) via Button's touch
clamp; `--lq-hit-target-min` (28pt) is the pointer floor.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). Link has no `defaultValue`, no
  `onChange`, and no internal state to reconcile — `href` (when present) is
  fully owned by the consumer, and activating the link is a fire-and-forget
  navigation, not a value change.
- **Pointer:** in navigation mode, click/tap navigates via the native anchor's
  default action (`href`, optionally with `target`). In action mode, click/tap
  fires `onClick` then `onPress` (no navigation). The composed Button's
  hover/pressed motion rides along because the root IS the merged Button.
- **Keyboard:** navigation mode is native anchor behaviour — `Tab` focuses,
  `Enter` activates and navigates; anchors do **not** activate on `Space`.
  Action mode is native button behaviour — `Enter` **and** `Space` activate.
- **Disabled:** action mode uses the native `<button disabled>` (no events
  emitted). Navigation mode marks the anchor `aria-disabled="true"` and Link's
  own click handler calls `preventDefault()` and suppresses `onClick`/`onPress`
  (a native anchor cannot be `disabled`).
- **Drag:** not applicable.
- **`target` / `rel`:** `target="_blank"` opens a new browsing context; Link
  auto-derives `rel="noopener noreferrer"` (opener isolation + referrer
  hygiene) — `rel` is never a settable prop. Default opens same-tab.
- **`onClick` / `onPress` passthrough:** optional; in navigation mode fires
  alongside navigation and does **not** call `preventDefault()` on the
  consumer's behalf. Both fire, in order, when supplied.
- **Motion:** CSS-driven, inherited from the composed Button (see States) —
  `prefers-reduced-motion: reduce` collapses hover scale, the press "clear
  fade", and the focus-ring transition to instant state changes.

## Accessibility

- **Role:** `link` in navigation mode (the native `<a href>` root), `button` in
  action mode (the native `<button>` root) — semantic HTML is the contract,
  ARIA is never a substitute (ADR-0017). The capsule is presentation only and
  carries no role of its own.
- **Accessible name:** the string-title form names itself from `children`. For
  the icon+text slot form, the visible text supplies the name; a decorative
  glyph is `aria-hidden="true"`. An **icon-only** trigger (no text `children`,
  only `leadingIcon` / `trailingIcon`) requires an explicit `aria-label` (WCAG
  2.1 SC 1.1.1) — do not ship one without it.
- **Disabled:** navigation mode exposes `aria-disabled="true"` on the anchor;
  action mode uses the native `disabled` attribute (which AT announces as
  dimmed/unavailable) — `aria-disabled` is NOT additionally set, per the
  WAI-ARIA button pattern.
- **External-link semantics:** when `target="_blank"`, Link (a) emits
  `rel="noopener noreferrer"` and (b) appends a visually-hidden suffix
  (`.lq-link-visually-hidden`, the standard clip technique) reading
  `" (opens in new tab)"` inside the anchor, after `children`, so it folds into
  the computed accessible name for assistive tech without a visible change (the
  WAI-ARIA APG external-link convention).
- **Keyboard:** navigation mode — `Tab` focuses, `Enter` activates (no `Space`,
  matching the `link` pattern). Action mode — `Tab` focuses, `Enter` + `Space`
  activate (the `button` pattern). No custom key handler in either mode.
- **Focus:** keyboard-only `:focus-visible` ring (Button's glass-rendered
  ring), present on all variants; focus order is document order. Meets WCAG 2.2
  SC 2.4.13 via Button's `outline` + `outline-offset` construction.
- **Colour-only a11y (ADR-0019):** the glass material is never demoted by an
  a11y preference; `prefers-contrast: more` remaps colour tokens to their `-ic`
  siblings only. Contrast follows Apple HIG system-colour pairings; per ADR-0005
  the e2e axe `color-contrast` check is a warning for tint pairings that fall
  short at body size.

## Tokens

Link renders no CSS of its own and owns no component-scoped tokens (other than
reusing the shared `.lq-link-visually-hidden` clip class) — its entire visual
surface is the composed {@link Button}, so every `var(--lq-…)` below is read
through Button's `styles.css` rules exactly as if Button had rendered its own
root. Listed for completeness because the merge paints these directly onto
Link's root:

- **Geometry:** `--lq-radius-pill` (capsule shape), `--lq-space-{32,40,52}`
  (small/regular/large min-heights), `--lq-space-{12,16,20}` (padding-x per
  size), `--lq-hit-target-{min,touch}` (touch clamp), `--lq-space-2` (the
  `.lq-link-visually-hidden` clip offset).
- **Typography:** `--lq-font-size-{footnote,body,headline}`,
  `--lq-line-height-body`, `--lq-font-weight-medium` (Button's per-size label
  ramp).
- **Colour:** `--lq-color-accent` (`plain` / `bordered` label), `--lq-glass-fill-0`
  (the `bordered` capsule fill), `--lq-color-action-primary` /
  `--lq-color-on-action-primary` (`borderedProminent` fill + white label),
  `--lq-tint-current` (the `[data-tint]` map), `--lq-color-system-gray-1-default-{light,dark}`
  (the `gray` tint pin), `--lq-button-fill` / `--lq-button-label` /
  `--lq-button-ring` (Button's internal plumbing custom props).
- **Motion:** `--lq-duration-fast` (hover/focus), `--lq-duration-snappy`
  (press), `--lq-easing-standard`, `--lq-motion-hover-scale`,
  `--lq-motion-press-clarity`, `--lq-motion-press-duration`,
  `--lq-motion-press-scale` (all Button's).

The four-layer glass surface (`--lq-glass-*`) is owned by the glass engine and
applied through Button's `useGlass()` call; Link never references glass tokens
directly.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override.

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT a component prop.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

No SwiftUI/HIG platform divergence is observable in the demo — `LinkDemo`
renders identically across the captured sim frames, and `Link`'s own
documentation carries no platform-conditional behaviour beyond what `Button`'s
`buttonStyle` surface already declares.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green at `refs/sim/link` parity.
4. DOM root is a native `<a href>` in navigation mode (an `href` is supplied)
   and a native `<button>` in action mode (no `href`) — unit-tested — and
   `target="_blank"` always co-occurs with `rel="noopener noreferrer"`.
5. The full `ButtonVariant` set and the `small · regular · large` size axis are
   forwarded to the composed Button (`data-variant` / `data-size` unit-tested).
6. `leadingIcon` / `trailingIcon` render in both modes; an icon-only trigger
   without `aria-label` fails an axe/unit assertion (WCAG 2.1 SC 1.1.1).
7. `disabled` sets the native attribute in action mode and `aria-disabled` +
   prevented navigation in navigation mode — unit-tested.
8. `onClick` / `onPress` fire without calling `preventDefault()` internally in
   navigation mode — unit-tested that navigation is not implicitly swallowed.
9. The mutation probe was confirmed red before removal; `Mutation-Probe:`
   trailer present on the test commit.
10. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
    `viewport_matrix.py`, `shared_props_base.py`, `no_default_export.py`,
    `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
    `mutation_probe.py` all green.

## Out of scope

- `:visited` styling — the demo shows no visited-state treatment; the UA
  default `:visited` colour is left to the consumer's global stylesheet.
- Arbitrary (non-`LiquidColor`) tint colours — `tint` is restricted to the
  13-value system palette (ADR-0024).
- A `loading` state — Link fires one synchronous navigation / action, not an
  awaited async spinner (contrast ShareLink, which composes Link but has no
  loading affordance of its own either).
- Client-side-routing integration (a framework `<Link>` adapter) —
  `asChild`/Slot composition already lets a consumer merge Link's glass surface
  onto their own router anchor; a first-party adapter is a v0.1+ follow-up.

**Superseded (was previously out of scope, now shipped):** the restricted
`plain | bordered | borderedProminent` variant subset and the non-sizable
stance are lifted — Link now carries the full Button variant set and the
`small · regular · large` size axis, and supports `disabled`. This widening is
what lets `ShareLink` compose `Link` verbatim (ADR-0023 amended, LQ-721).

---

**Spec sign-off:** Juan Chavez · 2026-07-11 · LQ-721
