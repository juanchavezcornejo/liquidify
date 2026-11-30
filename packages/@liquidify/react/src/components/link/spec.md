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
  renders `<Button asChild variant={…} size={…} tint={…} disabled={…}>` around
  the `<a href>` (D4 Slot composition, per Button's own spec: *"with `asChild`
  it merges its glass surface onto the single element child… e.g. an `<a>`"*)
  — so the anchor IS the merged root, carrying Button's glass class, `data-*`
  attributes, and handlers directly. `disabled` is forwarded to Button so its
  own asChild handling (P0.B4) stamps `data-disabled` on the merged anchor and
  hard-suppresses hover/press motion — Link's own `aria-disabled` is the
  explicit, redundant-safe source of truth for assistive tech (Slot's "explicit
  child prop wins" merge rule makes the two agree). In asChild composition
  Button owns the disabled state; Slot repair (P0.B4) silences the child's own
  handlers and the default action. Because that Slot seam does not render
  Button's content row, Link assembles its own `PressableContent`
  (`lq-button-content` host class) inside the anchor to carry the `leadingIcon`
  / `trailingIcon` slots + gap. When the anchor has no visible text and at
  least one icon slot, Link stamps `data-icon-only` on the `<a>` (mirroring
  Button's own icon-only stamping) so Button's square icon-only geometry
  selectors apply.
- **Glass action surface** (any other variant, **no** `href`): a share/command
  with no destination is an ACTION. Link owns a native `<button>` and merges
  Button through `asChild`, keeping native ARIA roles separate from Button's
  purpose-role axis. Shared PressableContent supplies the icon/label row. The
  native button retains `disabled`, including inherited ControlGroup disabling.

**Ref target + polymorphism:** the public ref target is the semantic root,
which is also the interactive element — `HTMLAnchorElement` when Link
navigates (inline, or glass + `href`), `HTMLButtonElement` when it acts (glass,
no `href`). `LinkProps` is a discriminated union on `href`
({@link LinkNavigationProps} \| {@link LinkActionProps}); `ref`, the `onClick`
event type, and anchor-only attributes (`target`) follow the discriminant. No
secondary refs.

**children role:** `label` (token parity — Link's text renders through Button;
no `labelProps` seam, per ADR-0028 rule 3 / charter §2 rule 5).

Link never calls `useGlass` directly (that call lives inside the composed
Button). The only tokens Link owns are the inline `.lq-link` surface.

### Explicit native elements

`as="a"` requires `href`; `as="button"` forbids it. Omitting `as` preserves inference from `href`. Both inline and glass surfaces support these roots with native attributes and element-specific refs/events. Inline actions render a real button with native disabled and keyboard behavior. Navigation retains automatic external-link security attributes and accessible new-tab text.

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

`LinkVariant` is exported from the package root barrel (`src/index.ts`), not
just the component's deep path — the canonical surface-style vocabulary
(charter §6) must be publicly nameable.

`tint` (restricted `LiquidColor`, `TintableControlProps`) recolours the accent:
on the inline surface it is the link's text colour (via the shared `[data-tint]`
map → `--lq-tint-current`); on the glass variants it washes the capsule + label,
forwarded to the composed Button.

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `destination: URL` | `href` | The URL to open — the anchor's native `href`. Optional: an action-only glass trigger (e.g. ShareLink) may omit it and drive the control via `onClick` — Link then renders a native `<button>` instead of an `<a>`. |
| `Link(_ title:, destination:)` / `Link(_ titleKey:, destination:)` | `children` (string) | Title-as-text form (demo: `plain`, `bordered`, `Visit`). |
| `Link(destination:) { Label(...) }` | `children` (node) + `leadingIcon` / `trailingIcon` | Slot form — the label node, plus explicit glyph slots (glass variants only). |
| `.buttonStyle(_:)` | `variant` | `"inline" \| ButtonVariant`. `"inline"` (default) = text link; the rest = glass surface. |
| `.controlSize(_:)` | `size` | `small \| regular \| large`, forwarded to Button. **Glass variants only** — the inline surface inherits the ambient text size. |
| `.disabled(_:)` | `disabled` | A native anchor has no `disabled`; Link marks the `<a>` `aria-disabled` and prevents its default navigation + handlers. |
| `.tint(color)` | `tint` | Restricted `LiquidColor` (13 system colours) — recolours the inline text / the glass capsule wash. |
| *(web-only, no SwiftUI analogue)* | `target` | New-tab (`"_blank"`) vs same-tab (default). |
| *(web-only, derived — not a prop)* | `rel` | Auto-computed `"noopener noreferrer"` whenever `target="_blank"`; never settable directly (security-critical, ADR-0017). |
| *(web-only)* | `onClick?: (event) => void` | Runs once with the concrete anchor/button event; preventDefault cancels default effects. |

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
| `disabled` | Shape N (action `<button>`): native `disabled` + `data-disabled`, **no** `aria-disabled` (redundant with the native semantic). Shape A (any `<a>` mode — inline, or a glass variant with `href`): `aria-disabled="true"` + `data-disabled` + hard suppression — navigation prevented, `onClick` suppressed, hover/press motion suppressed (`[data-disabled] { pointer-events: none }`), the element **stays focusable**. Glass dimming keys on `[data-disabled]` with `--lq-opacity-disabled` (tokens-only) — the same hook Button's own asChild handling stamps, forwarded from Link's `disabled` prop. |

## Sizes

**Sizable — glass variants only.** `LinkProps = LinkNavigationProps |
LinkActionProps` (discriminated on `href`, ADR-0023 amended); each arm extends
`SizedControlProps<E>` and `TintableControlProps<E>` (`E` = `HTMLAnchorElement`
for navigation, `HTMLButtonElement` for action). The `size` axis is the
`small · regular · large` subset — the truthful `ButtonSize` re-export
(charter §7 rule 4: a composition wrapper may not mint its own `Extract`),
forwarded verbatim to the composed {@link Button} and resolved via Button's
`data-size` selectors.

| `size` | Min-height | Padding-x | Label |
|---|---|---|---|
| `small` | `--lq-space-32` | `--lq-space-12` | `--lq-font-size-callout` |
| `regular` (**default**) | `--lq-space-40` | `--lq-space-12` | `--lq-font-size-body` |
| `large` | `--lq-space-48` | `--lq-space-20` | `--lq-font-size-title3` |

The `"inline"` surface has **no** size axis — it inherits the surrounding text
size, so `size` is ignored there. The exact glass geometry is Button's own (Link
mints no size tokens). On coarse pointers the glass root's hit target clamps up
to `--lq-hit-target-touch` (44pt) via Button's touch clamp.

## Interaction

- **Controlled: no** (ADR-0015/0017 marker). Link has no `defaultValue`, no
  `onChange`, and no internal state to reconcile.
- **Pointer:** with an `href`, click/tap navigates via the native anchor's
  default action (`href`, optionally with `target`). Without an `href` (a glass
  action trigger), click/tap fires `onClick` once.
- **Keyboard:** a navigating `<a href>` is native — `Tab` focuses, `Enter`
  activates; anchors do not respond to `Space`. An action trigger (no `href`) is
  a native `<button>` — `Tab` focuses, `Enter` **and** `Space` activate — all
  native, no custom key handler.
- **Disabled:** action mode uses the native `<button disabled>`; navigation mode
  sets `aria-disabled="true"` and Link's click handler `preventDefault()`s and
  suppresses `onClick`. Disabled emits nothing (audit §8): no
  callback fires and no state changes on any disabled surface (inline, glass
  navigation, or glass action).
- **`target` / `rel`:** `target="_blank"` opens a new browsing context; Link
  auto-derives `rel="noopener noreferrer"` — `rel` is never a settable prop. A new-tab notice is added only when the caller supplies `newTabLabel`.
- **Click cancellation:** onClick receives the native event once. Calling
  event.preventDefault() cancels default navigation and the composed glass effect.
- **Motion:** CSS-driven; glass motion is inherited from the composed Button;
  the inline surface's only motion is the focus-ring + colour transition (its
  underline is persistent, not a hover reveal). `prefers-reduced-motion: reduce`
  collapses them to instant.

## Accessibility

### Consumer-owned text contract

The required consumer aria-label is checked for nonblank text in every build. Native aria-labelledby precedence is preserved.

### Required accessible names

Every public Link requires `aria-label: string` for navigation and action roots, including visible-text links. Include the visible action or destination text. `aria-labelledby` retains native naming precedence. Forward the same explicit label through composed Button surfaces.

- **Role:** `link` whenever an `href` is present (inline or glass) — the native
  `<a href>`. A glass action trigger with **no** `href` is a native `<button>`
  (implicit role `button`) — semantic HTML first, no `role`/`tabindex` patching
  (ADR-0017).
- **Accessible name:** every action/navigation form requires `aria-label`,
  including visible-text and icon-only controls. Include the visible label in
  the accessible name; decorative glyphs remain `aria-hidden`. Native
  `aria-labelledby` naming precedence is preserved.
- **Disabled:** action mode uses the native `<button disabled>`; navigation mode
  uses `aria-disabled="true"` on the `<a>` (a native anchor has no `disabled`
  attribute), with navigation + handlers prevented in code.
- **External-link semantics:** `target="_blank"` emits
  `rel="noopener noreferrer"`. A nonempty caller-localized `newTabLabel` adds
  its text to the explicit accessible name or a visually hidden content suffix.
  Without that prop no announcement is invented.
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
  (dropped only on `[data-disabled]`); the glass surfaces reset it in
  `.lq-button`.
- **Disabled:** `--lq-opacity-disabled`, keyed on `[data-disabled]` (tokens-only)
  — the single CSS hook shared with every other shape's `disabled` (§3).
- **Motion:** `--lq-duration-fast`, `--lq-easing-standard` (the hover-colour
  transition).

The **glass** surface owns no tokens of its own — every `var(--lq-…)` (geometry
`--lq-radius-pill` / `--lq-space-{32,40,52}` / `--lq-space-{12,16,20}` /
`--lq-hit-target-{min,touch}`, typography `--lq-font-size-{footnote,body,headline}`,
colour `--lq-color-accent` / `--lq-glass-fill-0` / `--lq-color-action-primary` /
`--lq-tint-current`, motion `--lq-motion-*`) is read through the composed Button's
`styles.css` rules. The `.lq-link-visually-hidden` suffix reuses `--lq-space-2`.
Disabled dimming on the glass-navigation anchor is the same
`.lq-button[data-disabled] { opacity: var(--lq-opacity-disabled); pointer-events: none; }`
rule Button owns — Link forwards `disabled` into the composed Button so it
applies (audit §6.10 fix); Link mints no separate glass-disabled token.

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
5. `target="_blank"` always co-occurs with `rel="noopener noreferrer"`; a supplied
   `newTabLabel` adds the caller-localized announcement — unit-tested.
6. `size` and `leadingIcon` / `trailingIcon` apply on the glass variants
   (`data-size`, content row) and are absent from the inline surface —
   unit-tested; an icon-only glass trigger without `aria-label` fails an axe
   assertion (WCAG 2.1 SC 1.1.1).
7. A glass trigger with no `href` is a native `<button>` that activates on click
   and carries the native `disabled` when disabled — unit-tested.
8. `disabled` stamps `data-disabled` and dims + hard-suppresses hover/press
   motion on the glass-navigation surface specifically (Button now receives
   `disabled` in asChild mode); stays focusable; sets `aria-disabled` and
   prevents navigation + handlers on every `<a>` surface (Shape A) — unit- and
   e2e-tested.
9. onClick receives the concrete native event once; preventDefault cancels
   navigation and default effects — unit-tested.
10. The mutation probe was confirmed red before removal; `Mutation-Probe:`
    trailer present on the test commit.
11. The e2e disabled baseline (`link-disabled.png`) is paired with functional
    assertions (`aria-disabled`, `data-disabled`, click does not navigate)
    BEFORE the screenshot, not a screenshot alone (audit §9).
12. `LinkVariant` is exported from the package root barrel (`src/index.ts`).
13. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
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
`href` present-vs-absent as the navigation/action discriminant. This is what
lets `ShareLink` compose a glass `Link` verbatim (ADR-0023 amended, LQ-721).


---

**Spec sign-off:** Juan Chavez · 2026-07-13 · LQ-747 (Phase 3 migration of LQ-721)

### Explicit new-tab names (P3 O-09)

The P3 automatic English announcement is superseded by the caller-owned
`newTabLabel` contract below. Explicit-name deduplication and native
`aria-labelledby` precedence remain supported; secure rel pairing is unchanged.


### Caller-owned new-tab notices (2026-11-28)

`newTabLabel?: string` is navigation-only and defaults to `undefined`. For
`target="_blank"`, a nonempty trimmed value is appended once to a nonempty
`aria-label`. Empty required names are rejected. The caller owns
translation and punctuation. `aria-labelledby` retains native naming precedence.
An omitted, empty or whitespace-only value adds no notice. Same-tab targets
ignore this prop. Secure `rel="noopener noreferrer"` remains automatic.

**Behavior migration:** the previous automatic English `(opens in new tab)`
notice is removed. Applications retaining it must pass
`newTabLabel="(opens in new tab)"`; applications may instead provide a translated
notice or a complete external `aria-labelledby` name. The required `aria-label`
contract is unchanged.

Glass action Links now preserve native ARIA `role` directly on their button;
they do not interpret it as Button's visual-purpose role. Native form attributes,
ControlGroup disabling, cancellation and concrete refs are preserved. Empty
children (`false`, `null`, `undefined`, or `""`) share one icon-only predicate;
`0` remains a visible label.
