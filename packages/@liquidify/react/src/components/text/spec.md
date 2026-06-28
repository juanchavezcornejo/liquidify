# Text

The typography primitive of `@liquidify/react`. The web analogue of SwiftUI
`Text` styled with `.font(_:)`, `.fontWeight(_:)`, and `.foregroundStyle(_:)`:
a polymorphic element that renders content on Apple's Dynamic Type ramp,
resolved entirely through `var(--lq-*)` tokens. Unlike every other component in
the catalog it carries **no glass material** — text sits *on* glass surfaces, it
is not made *of* glass — so it is the library's first plain presentational
primitive under `components/`.

## Purpose

Render styled body, heading, caption, and label text with SwiftUI-grade
typographic fidelity. The primary axis is `variant`, the eleven Apple
`Font.TextStyle` ramps (`largeTitle … caption2`), each mapping 1:1 to a
`--lq-font-size-* / --lq-line-height-* / --lq-letter-spacing-*` token trio.
Orthogonal axes refine the render: `weight` (the nine `Font.Weight` steps),
`color` (the `primary` / `secondary` label roles), `tint` (a system hue), and
`italic`. The rendered element is chosen with `as`, so Text carries the right
HTML semantics (`<p>`, `<strong>`, `<code>`, …) while keeping one styling
surface.

## Anatomy

DOM root is a single polymorphic element — `<span>` by default, overridable via
`as` to `div · p · b · strong · i · em · pre · code · sup · sub`. It carries the
`lq-text` class and the resolved `data-variant` / `data-weight` / `data-color` /
`data-tint` / `data-italic` styling hooks, and renders `children` directly. There
are no internal elements and no glass surface: Text calls the glass engine seam
(`useGlass`, so the component participates in the engine lifecycle and satisfies
the obligatory-glass contract, D3) but deliberately does **not** apply the
`lq-glass` surface class, so no `backdrop-filter` ever renders behind type.

Storybook page (`Presentational/Text`) — the locked **StorySections**, each
rendered light + dark:

| StorySection  | Shows                                                            |
|---------------|------------------------------------------------------------------|
| Styles        | the eleven `variant` ramps; the nine `weight` steps; italic; text case. |
| Palette       | the four label colours (`primary` … `quaternary`).              |
| Tint palette  | body text across the thirteen system-colour `tint` hues.         |
| Leading       | the `lineHeight` scale (tight … loose).                          |
| Tracking      | the `tracking` scale (tight / standard / wide).                  |
| Content       | `wrap` behaviours and polymorphic `as` elements.                |

## Variants

The primary axis is **`variant`** — the SwiftUI `Font.TextStyle` ramp, default
`body`. Each value resolves a size / line-height / letter-spacing token trio via
the `data-variant` selector (identity-mapped except the two numbered iOS tokens,
`title → title1` and `caption → caption1`):

| SwiftUI `Font.TextStyle` | React `variant` | Token suffix    |
|--------------------------|-----------------|-----------------|
| `.largeTitle`            | `largeTitle`    | `large-title`   |
| `.title`                 | `title`         | `title1`        |
| `.title2`                | `title2`        | `title2`        |
| `.title3`                | `title3`        | `title3`        |
| `.headline`              | `headline`      | `headline` (semibold) |
| `.subheadline`           | `subheadline`   | `subheadline`   |
| `.body` (default)        | `body`          | `body`          |
| `.callout`               | `callout`       | `callout`       |
| `.footnote`              | `footnote`      | `footnote`      |
| `.caption`               | `caption`       | `caption1`      |
| `.caption2`              | `caption2`      | `caption2`      |

Several orthogonal axes refine — not branch — the variant (each = a SwiftUI modifier):

| Axis        | SwiftUI analogue                  | React prop   | Values |
|-------------|-----------------------------------|--------------|--------|
| Weight      | `.fontWeight(_:)`                 | `weight`     | `ultraLight · thin · light · regular · medium · semibold · bold · heavy · black` → `--lq-font-weight-*`. Omitted ⇒ the variant's baked weight applies. |
| Italic      | `.italic()`                       | `italic`     | boolean → `font-style: italic` via `data-italic`. |
| Line height | `.lineSpacing(_:)`                | `lineHeight` | `tight · standard · relaxed · loose` → `--lq-line-height-*` via `data-leading`. Omitted ⇒ the variant's baked leading. |
| Tracking    | `.tracking(_:)`                   | `tracking`   | `tight · standard · wide` → `--lq-letter-spacing-*` via `data-tracking`. Omitted ⇒ the variant's baked tracking. |
| Case        | `.textCase(_:)`                   | `transform`  | `uppercase · lowercase · capitalize` → `text-transform` via `data-transform`. |
| Wrap        | `.lineLimit` / `.truncationMode`  | `wrap`       | `nowrap · balance · pretty · breakWord` → `white-space` / `text-wrap` / `overflow-wrap` via `data-wrap`. |
| Element     | (web semantics)                   | `as`         | `span` (default) `· div · p · b · strong · i · em · pre · code · sup · sub`. |

Colour (`color` / `tint`) is the **States** axis below, not a variant.

## States

Text is non-interactive, so it has no runtime states; its "states" are the
mutually-exclusive colour renders, each driven by a `data-*` styling hook:

| State       | Behaviour                                                        |
|-------------|-----------------------------------------------------------------|
| `default`    | Primary label colour — `data-color="primary"` → `--lq-color-label-primary-*`. The resting render. |
| `secondary`  | De-emphasised text — `color="secondary"` → `data-color="secondary"` → `--lq-color-label-secondary-*`. |
| `tertiary`   | Further de-emphasised — `color="tertiary"` → `data-color="tertiary"` → `--lq-color-label-tertiary-*`. |
| `quaternary` | The faintest label — `color="quaternary"` → `data-color="quaternary"` → `--lq-color-label-quaternary-*`. |
| `inherit`    | Takes the surrounding host's colour — `color="inherit"` → `data-color="inherit"` → `color: inherit`. The seam for a Text nested inside a colour-bearing host (an accent picker trigger, a state-recoloured toggle-button label) so the type inherits rather than forcing a label role (ADR-0028). |
| `tinted`     | A system hue — `tint` → `data-tint` → the shared `--lq-tint-current`, overriding the label colour (`data-color` is then omitted). |

The `-ic` increased-contrast palette is automatic via the token cascade
(`data-glass-contrast`); the component references only base colour tokens
(ADR-0019). Colour is never the sole carrier of meaning — semantics come from the
`as` element and the content itself.

## Sizes

Text is **not sizable**: `TextProps extends ControlProps`, not
`SizedControlProps`, and it exposes **no** `size` prop. The typographic scale is
the `variant` axis (the SwiftUI `Font.TextStyle` ramp), resolved via
`data-variant`, never the `mini · small · regular · large · xlarge` geometry
scale (ADR-0018). A geometry size axis would be meaningless for type — the eleven
ramps already span caption2 (11pt) to largeTitle (34pt).

## Interaction

- **controlled: n/a.** Text is a non-interactive presentational primitive: no
  pointer, keyboard, drag, or focus handlers; no controlled/uncontrolled value
  API; nothing to flip or commit. It renders its `children` with the resolved
  typography and otherwise behaves as inert content. Native interaction (text
  selection, links inside `children`) is whatever the host element and content
  provide.

## Accessibility

- **Semantics via `as`:** the default `<span>` is presentational; a consumer
  chooses a meaningful element (`<p>` for a paragraph, `<strong>`/`<em>` for
  emphasis, `<code>` for code) so assistive tech conveys the right role. Text
  forwards `children` verbatim — the accessible name is the content.
- **Colour-only** (ADR-0019): `primary` / `secondary` / a `tint` change *emphasis*,
  never sole meaning; the content and element carry the semantics.
- **Increased contrast:** the `-ic` token siblings apply automatically through the
  `data-glass-contrast` cascade; the component sets no contrast-specific rule.
- **Contrast** of the shipped HIG system colours follows Apple HIG pairings; per
  ADR-0005 the axe gate (`runAxeWithHigPolicy` / `runAxeUnit`) downgrades
  `color-contrast` to a warning, never a failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
units or colour literals (ADR-0003/0025). Resolution is via `data-*` attribute
selectors in `styles.css`, never inline `style`.

- **Family:** `--lq-font-family-sans` (the base `.lq-text` family).
- **Variant trio** (per `data-variant`): `--lq-font-size-{large-title, title1,
  title2, title3, headline, subheadline, body, callout, footnote, caption1,
  caption2}` with the matching `--lq-line-height-*` and `--lq-letter-spacing-*`.
- **Weight** (per `data-weight`): `--lq-font-weight-{ultra-light, thin, light,
  regular, medium, semibold, bold, heavy, black}`. `headline` bakes
  `--lq-font-weight-semibold`; the base is `--lq-font-weight-regular`.
- **Colour** (per `data-color`): the label hierarchy `--lq-color-label-{primary,
  secondary,tertiary,quaternary}-{light,dark}` via `light-dark()` (each with an
  `-ic` increased-contrast sibling). `data-color="inherit"` carries no token — it
  is bare `color: inherit`, the host-colour seam (ADR-0028).
- **Tint** (per `data-tint`): the shared `--lq-tint-current` map (LQ-733), an
  attribute-only source of truth; `gray` falls back to the secondary label.
- **Leading** (per `data-leading`): `--lq-line-height-{tight,standard,relaxed,loose}`
  — overrides the variant's baked line-height.
- **Tracking** (per `data-tracking`): `--lq-letter-spacing-{tight,standard,wide}`
  — overrides the variant's baked tracking.
- **Case / Wrap** (per `data-transform` / `data-wrap`): CSS keywords only
  (`text-transform`; `white-space` / `text-wrap` / `overflow-wrap`) — no tokens.

The glass `--lq-glass-*` surface tokens are owned by the engine; Text never
applies the surface, so it references none. Any token gap is closed by adding a
semantic token to `@liquidify/tokens` — never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the iOS type
ramp differs at the small end; both light and dark schemes are required). The
column headers below are **viewport breakpoints** (the canonical labels
`viewport_matrix.py` requires), NOT a `size` prop (Text has none). The matrix
asserts every (platform, viewport) cell is visited by the e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the Default story (the ramp + colour +
tint showcase, light + dark) across the five viewports on Chromium per scheme;
device-emulated `ios`/`ipados` projects are a follow-up (LQ-tbd), consistent
with the rest of the catalog.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the Default
   story (light + dark) is captured on Chromium across the 5 viewport widths as
   full-viewport screenshots, with `maxDiffPixelRatio` ≤ 0.005.
4. The mutation probe inserted with the failing tests was confirmed red before
   being removed; `Mutation-Probe:` trailer present on the test commit.
5. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `shared_props_base.py`, `glass_required.py`,
   `size_sized_controls_only.py`, `restricted_colors.py`, `no_default_export.py`,
   `no_raw_css_units.py`, `css_namespaced.py`, `theme_aware_color.py`,
   `tsdoc_presence.py`, and `tsdoc_syntax.py` all green.

## Out of scope

- **`size` prop / geometry scale** — typography scale is the `variant` ramp;
  Text is not a `SizedControlProps` control (ADR-0018).
- **`align` (multiline text alignment)** — a layout/container concern (SwiftUI
  `.multilineTextAlignment`), deferrable as a `data-align` follow-up.
- **Brand / status / inverse colours** — beyond the four-step label hierarchy and
  the system-hue `tint`; status colour is reachable via `tint`.
- **Glass material** — Text is plain type; it never renders a glass surface
  (`material` / `perf` belong to `PresentationalProps`, not Text).
- **`asChild` / Slot composition** — `as` already covers element polymorphism;
  merging onto an arbitrary child is not meaningful for a leaf type primitive
  (ADR-0016).

---

**Spec sign-off:** Juan Chavez · 2026-06-28 · LQ-728
