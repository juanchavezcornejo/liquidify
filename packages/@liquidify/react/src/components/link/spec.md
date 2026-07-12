# Link

A navigation/action surface of @liquidify/react, and the shared base
`ShareLink` composes. Its `variant` selects the surface — a Text-like inline
link (default) or the composed Button's Liquid Glass capsule — and its root
element follows semantics: an `<a>` when it navigates, a native `<button>` when
it acts. SwiftUI-grade fidelity across iOS 26, iPadOS 26, macOS 26.

## Purpose

A control that opens a URL — the SwiftUI `Link<Label>`. `Link` is a `Button`
under the hood whose action opens `destination` via the environment `openURL`
action, so it inherits the full `buttonStyle` surface; Link's React port mirrors
that inheritance structurally by **composing** {@link Button} for its glass
variants rather than re-implementing the glass rendering.

Link's `variant` selects the *surface* (exactly as SwiftUI's `buttonStyle`
does); its *root element* follows semantics — an `<a>` when it navigates, a
native `<button>` when it acts:

- `"inline"` (**default**) — the plain SwiftUI `Link` in a text context: an
  accent-coloured `<a>` with no glass, no capsule, and no size, that inherits
  the surrounding typography so it drops cleanly into the middle of a `<Text>`
  run.
- the glass variants (`bordered`, `borderedProminent`, `glass`, … — the full
  {@link ButtonVariant} set) — the composed Button's four-layer Liquid Glass
  surface, carrying `size`, the `leadingIcon` / `trailingIcon` slots, and press
  motion. **With an `href`** it navigates (surface merged onto an `<a>` via
  `asChild`); **without an `href`** it is an action (a native `<button>` — the
  shape ShareLink composes for its share).

Authentic reference: `~/Projects/demo-app` `LinkDemo.swift` on the iOS-26
simulator (read-only, ADR-0027). The Apple API surface is folded in from
`developer.apple.com/documentation/swiftui/link.json` (HIG remains the
design-intent authority, ADR-0005).

## Anatomy

DOM root follows semantics — an `<a>` when Link navigates (inline, or a glass
variant with an `href`), a native `<button>` when it acts (a glass variant with
no `href`). What fills and wraps it depends on `variant`:

- **Inline surface** (`variant="inline"`, the default): a bare `<a class="lq-link">`
  whose only content is `children` (+ the optional external-link suffix). It sets
  no font of its own — the accent colour is the sole visual, so the link inherits
  the ambient text size/weight and flows inline. No `PressableSurface`, no glass
  layer, no content row.
- **Glass navigation surface** (any other variant, **with** an `href`): Link
  renders `<Button asChild variant={…} size={…} tint={…}>` around the `<a href>`
  (D4 Slot composition, per Button's own spec: *"with `asChild` it merges its
  glass surface onto the single element child… e.g. an `<a>`"*) — so the anchor
  IS the merged root, carrying Button's glass class, `data-*` attributes, and
  handlers directly. Because that Slot seam does not render Button's content row,
  Link assembles its own `PressableContent` (`lq-button-content` host class)
  inside the anchor to carry the `leadingIcon` / `trailingIcon` slots + gap.
- **Glass action surface** (any other variant, **no** `href`): a share/command
  with no destination is an ACTION, so Link renders a plain (non-`asChild`)
  `<Button>` — a native `<button>` — which supplies the glass surface, content
  row, icon slots, icon-only stamping, and native `disabled` directly.

Link never calls `useGlass` directly (that call lives inside the composed
Button). The only tokens Link owns are the inline `.lq-link` surface.

## Variants

`variant` is the SwiftUI `buttonStyle`, surfacing the full union `"inline" |
ButtonVariant`. `"inline"` is the Text-like default; the rest render the composed
Button's surface (forwarded verbatim).

| `variant` | Surface | Label colour |
|---|---|---|
| `inline` (**default**) | None — accent inline text, inherits ambient typography | Accent (tint-tracked) |
| `plain` | None (chromeless) — flat text, no glass | Accent blue |
| `automatic` | Context default — text-only, no capsule | System blue |
| `bordered` | Frosted Liquid-Glass capsule (refracts bg) | Accent blue |
| `borderedProminent` | Solid accent-blue fill | White |
| `borderless` | Text-only, no capsule | System blue |
| `glass` | Live Liquid-Glass capsule refracting the backdrop | Blue |
| `glassProminent` | Solid tint fill with prominent specular edge | White |
| `translucent` | Tint-accent fill mixed toward transparent | Accent |

Default is `"inline"` — the plain SwiftUI `Link` in a text run.

`tint` (restricted `LiquidColor`, `TintableControlProps`) recolours the accent:
on the inline surface it is the link's text colour (via the shared `[data-tint]`
map → `--lq-tint-current`); on the glass variants it washes the capsule + label,
forwarded to the composed Button.

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `destination: URL` | `href` | The URL to open — the anchor's native `href`. Optional: an action-only glass trigger (e.g. ShareLink) may omit it and drive the control via `onClick` / `onPress` — Link then renders a native `<button>` instead of an `<a>`. |
| `Link(_ title:, destination:)` / `Link(_ titleKey:, destination:)` | `children` (string) | Title-as-text form (demo: `plain`, `bordered`, `Visit`). |
| `Link(destination:) { Label(...) }` | `children` (node) + `leadingIcon` / `trailingIcon` | Slot form — the label node, plus explicit glyph slots (glass variants only). |
| `.buttonStyle(_:)` | `variant` | `"inline" \| ButtonVariant`. `"inline"` (default) = text link; the rest = glass surface. |
| `.controlSize(_:)` | `size` | `small \| regular \| large`, forwarded to Button. **Glass variants only** — the inline surface inherits the ambient text size. |
| `.disabled(_:)` | `disabled` | A native anchor has no `disabled`; Link marks the `<a>` `aria-disabled` and prevents its default navigation + handlers. |
| `.tint(color)` | `tint` | Restricted `LiquidColor` (13 system colours) — recolours the inline text / the glass capsule wash. |
| *(web-only, no SwiftUI analogue)* | `target` | New-tab (`"_blank"`) vs same-tab (default). |
| *(web-only, derived — not a prop)* | `rel` | Auto-computed `"noopener noreferrer"` whenever `target="_blank"`; never settable directly (security-critical, ADR-0017). |
| `openURL` side-effect | `onClick` / `onPress` | Optional passthrough. In navigation mode does **not** call `preventDefault()`; both fire, in order, when supplied. |

**Controlled-triad splits:** none (ADR-0015). Link has no `value` / `checked` /
`selected` and no `onChange` — see Interaction.

## States

Full transition matrix. The inline surface has only text states; the glass
variants add Button's motion.

| State | Behaviour |
|---|---|
| `default` | Resting surface — accent, **underlined** text (inline), flat text (`plain`), or resting glass (capsule variants); pointer cursor. The inline underline is persistent (the classic text-link affordance); the glass variants never underline. |
| `hover` | Inline: no visual change — the underline is already persistent (accent unchanged). Glass: subtle scale-up (`--lq-motion-hover-scale`) on the capsule variants. ≤120ms ease. |
| `pressed` | Glass: Button's "clear fade" — fill + label ease toward transparent (`--lq-motion-press-clarity`). Inline: no capsule to fade; the browser's active state applies. Release fires navigation (href) or the action handler (no href). |
| `focused` | `:focus-visible` ring — the inline surface's own `.lq-link` outline, or Button's glass-rendered ring on the capsule variants; keyboard-only, present on every surface. |
| `disabled` | Action mode (`<button>`): the native `disabled` attribute (dropped from tab order, all interaction suppressed). Navigation mode (`<a>`): `aria-disabled="true"` (a native anchor has no `disabled`) — the inline surface dims (`--lq-opacity-disabled`) and drops pointer events, the glass anchor dims via Button; Link's click handler `preventDefault()`s and suppresses `onClick`/`onPress`. |

## Sizes

**Sizable — glass variants only.** `LinkProps extends SizedControlProps,
TintableControlProps` (ADR-0023, amended). The `size` axis is the `small ·
regular · large` subset (`Extract<Size, "small" | "regular" | "large">`),
forwarded verbatim to the composed {@link Button} and resolved via Button's
`data-size` selectors.

| `size` | Min-height | Padding-x | Label |
|---|---|---|---|
| `small` | `--lq-space-32` | `--lq-space-12` | `--lq-font-size-footnote` |
| `regular` (**default**) | `--lq-space-40` | `--lq-space-16` | `--lq-font-size-body` |
| `large` | `--lq-space-52` | `--lq-space-20` | `--lq-font-size-headline` |

The `"inline"` surface has **no** size axis — it inherits the surrounding text
size, so `size` is ignored there. The exact glass geometry is Button's own (Link
mints no size tokens). On coarse pointers the glass root's hit target clamps up
to `--lq-hit-target-touch` (44pt) via Button's touch clamp.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). Link has no `defaultValue`, no
  `onChange`, and no internal state to reconcile.
- **Pointer:** with an `href`, click/tap navigates via the native anchor's
  default action (`href`, optionally with `target`). Without an `href` (a glass
  action trigger), click/tap fires `onClick` then `onPress`.
- **Keyboard:** a navigating `<a href>` is native — `Tab` focuses, `Enter`
  activates; anchors do not respond to `Space`. An action trigger (no `href`) is
  a native `<button>` — `Tab` focuses, `Enter` **and** `Space` activate — all
  native, no custom key handler.
- **Disabled:** action mode uses the native `<button disabled>`; navigation mode
  sets `aria-disabled="true"` and Link's click handler `preventDefault()`s and
  suppresses `onClick`/`onPress`.
- **`target` / `rel`:** `target="_blank"` opens a new browsing context; Link
  auto-derives `rel="noopener noreferrer"` — `rel` is never a settable prop.
- **`onClick` / `onPress` passthrough:** optional; in navigation mode fires
  alongside navigation and does **not** call `preventDefault()` on the
  consumer's behalf. Both fire, in order, when supplied.
- **Motion:** CSS-driven; glass motion is inherited from the composed Button;
  the inline surface's only motion is the focus-ring + colour transition (its
  underline is persistent, not a hover reveal). `prefers-reduced-motion: reduce`
  collapses them to instant.

## Accessibility

- **Role:** `link` whenever an `href` is present (inline or glass) — the native
  `<a href>`. A glass action trigger with **no** `href` is a native `<button>`
  (implicit role `button`) — semantic HTML first, no `role`/`tabindex` patching
  (ADR-0017).
- **Accessible name:** the string-title form names itself from `children`. For
  the glass icon+text slot form, the visible text supplies the name; a
  decorative glyph is `aria-hidden`. An **icon-only** glass trigger (no text
  `children`) requires an explicit `aria-label` (WCAG 2.1 SC 1.1.1).
- **Disabled:** action mode uses the native `<button disabled>`; navigation mode
  uses `aria-disabled="true"` on the `<a>` (a native anchor has no `disabled`
  attribute), with navigation + handlers prevented in code.
- **External-link semantics:** when `target="_blank"`, Link (a) emits
  `rel="noopener noreferrer"` and (b) appends a visually-hidden suffix
  (`.lq-link-visually-hidden`) reading `" (opens in new tab)"` inside the anchor
  so it folds into the computed accessible name (the WAI-ARIA APG convention).
- **Focus:** keyboard-only `:focus-visible` ring on every surface — the inline
  `.lq-link` outline (`--lq-focus-ring-color` + `--lq-space-2` offset) or
  Button's glass ring. Identical geometry on both surfaces (`--lq-space-2` solid,
  `--lq-space-2` offset); the inline surface sources `--lq-focus-ring-color` from
  its own `--lq-tint-current`, so the ring colour tracks the tint exactly as
  Button's `--lq-button-ring` does. Meets WCAG 2.2 SC 2.4.13.
- **Colour-only a11y (ADR-0019):** `prefers-contrast: more` remaps colour tokens
  to their `-ic` siblings only; the glass material is never demoted. Per ADR-0005
  the e2e axe `color-contrast` check is a warning for tint pairings that fall
  short at body size.

## Tokens

The **inline** surface (`.lq-link`) is the only CSS Link owns:

- **Colour:** `--lq-tint-current` (the shared `[data-tint]` map) with
  `--lq-color-accent` fallback — the inline link's text colour.
- **Focus:** `--lq-focus-ring-color` — sourced on `.lq-link` from
  `--lq-tint-current` (+ `--lq-color-accent` fallback) so the ring colour is
  dynamic (tracks the tint), matching the glass Button ring; `--lq-space-2`
  (outline width + offset), `--lq-radius`-adjacent `--lq-space-2` (outline corner).
- **Underline:** `text-decoration: underline` — persistent on the inline surface
  (dropped only on `[aria-disabled="true"]`); the glass surfaces reset it in
  `.lq-button`.
- **Disabled:** `--lq-opacity-disabled`.
- **Motion:** `--lq-duration-fast`, `--lq-easing-standard` (the hover-colour
  transition).

The **glass** surface owns no tokens of its own — every `var(--lq-…)` (geometry
`--lq-radius-pill` / `--lq-space-{32,40,52}` / `--lq-space-{12,16,20}` /
`--lq-hit-target-{min,touch}`, typography `--lq-font-size-{footnote,body,headline}`,
colour `--lq-color-accent` / `--lq-glass-fill-0` / `--lq-color-action-primary` /
`--lq-tint-current`, motion `--lq-motion-*`) is read through the composed Button's
`styles.css` rules. The `.lq-link-visually-hidden` suffix reuses `--lq-space-2`.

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
4. DOM root follows semantics: `variant="inline"` (default) renders a bare
   `.lq-link` anchor; a glass `variant` **with** an `href` renders the composed
   Button's surface merged onto an `<a>` (`lq-button` + `data-variant`); a glass
   `variant` **without** an `href` renders a native `<button>` — all unit-tested.
5. `target="_blank"` always co-occurs with `rel="noopener noreferrer"` and the
   visually-hidden "(opens in new tab)" suffix — unit-tested.
6. `size` and `leadingIcon` / `trailingIcon` apply on the glass variants
   (`data-size`, content row) and are absent from the inline surface —
   unit-tested; an icon-only glass trigger without `aria-label` fails an axe
   assertion (WCAG 2.1 SC 1.1.1).
7. A glass trigger with no `href` is a native `<button>` that activates on click
   and carries the native `disabled` when disabled — unit-tested.
8. `disabled` sets `aria-disabled` and prevents navigation + handlers on any
   surface — unit-tested.
9. `onClick` / `onPress` fire without calling `preventDefault()` internally in
   navigation mode — unit-tested.
10. The mutation probe was confirmed red before removal; `Mutation-Probe:`
    trailer present on the test commit.
11. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
    `viewport_matrix.py`, `shared_props_base.py`, `no_default_export.py`,
    `no_raw_css_units.py`, `tsdoc_presence.py`, `tsdoc_syntax.py`, and
    `mutation_probe.py` all green.

## Out of scope

- `:visited` styling — the UA default `:visited` colour is left to the
  consumer's global stylesheet.
- Arbitrary (non-`LiquidColor`) tint colours — `tint` is restricted to the
  13-value system palette (ADR-0024).
- A `loading` state — Link fires one synchronous navigation / action, not an
  awaited async spinner.
- Client-side-routing integration (a framework `<Link>` adapter) — `asChild`/Slot
  composition already lets a consumer merge Link's glass surface onto their own
  router anchor; a first-party adapter is a v0.1+ follow-up.

**Superseded:** the earlier restricted-variant / non-sizable / href-required
stance is lifted — Link now carries the full Button variant set (behind
`"inline"`), the `small · regular · large` size axis on its glass variants, and
an optional `href`. This is what lets `ShareLink` compose a glass `Link` verbatim
(ADR-0023 amended, LQ-721).

---

**Spec sign-off:** Juan Chavez · 2026-07-11 · LQ-721
