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
`as` to `h1–h6 · div · p · b · strong · i · em · pre · code · sup · sub · figcaption`. It carries the
`lq-text` class and the resolved `data-variant` / `data-weight` / `data-color` /
`data-tint` / `data-italic` styling hooks, and renders `children` directly. There
are no internal elements and no glass surface: Text calls the glass engine seam
(`useGlass`, so the component participates in the engine lifecycle and satisfies
the obligatory-glass contract, D3) but deliberately does **not** apply the
`lq-glass` surface class, so no `backdrop-filter` ever renders behind type.

The forwarded `ref` targets the rendered element, and its **type is
conditional on `as`** — `HTMLSpanElement` by default, `HTMLParagraphElement`
for `p`, `HTMLPreElement` for `pre`, `HTMLDivElement` for `div`, `HTMLElement`
for the remaining inline tags — never a bare `Ref<HTMLElement>` (charter §4).

children role: **content** — Text *is* the text; `children` render verbatim as
body content (no `TextLabel` routing, no `items` strictness).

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

### Semantic elements

`as` also accepts `h1` through `h6`. Headings render directly with `HTMLHeadingElement` refs; IDs, ARIA attributes, and native HTML attributes reach the root. Typography remains controlled by Liquidify tokens and variant props regardless of tag; fontDesign selects the default or monospaced family.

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
| Element     | (web semantics)                   | `as`         | `span` (default) `· div · p · b · strong · i · em · pre · code · sup · sub · figcaption`. |

Colour (`color` / `tint`) is the **States** axis below, not a variant.

### SwiftUI → React prop map

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| `Font.TextStyle` / `.font(_:)` | `variant` | Charter §6 canonical — the primary typographic axis; KEEP. |
| `Font.Weight` / `.fontWeight(_:)` | `weight` | KEEP. |
| `.foregroundStyle(.secondary)` (hierarchical) | `color` | Idiomatic; KEEP (Phase 3 fixes only the exported `TextColor` type to include `inherit`, already emitted at runtime). |
| `.foregroundStyle(Color.<hue>)` | `tint` | Catalog-consistent system-hue name; KEEP. |
| `.italic()` | `italic` | KEEP. |
| `.lineSpacing(_:)` | `lineHeight` | Kept as the idiomatic React/CSS name — SwiftUI `.lineSpacing` is additive point spacing, semantically distinct; `lineHeight` is more truthful to the CSS mechanic. KEEP. |
| `.tracking(_:)` | `tracking` | `tracking` IS Apple's term; KEEP. |
| `.textCase(_:)` | `transform` | Deliberately NOT renamed to `textCase`: the value set (`uppercase\|lowercase\|capitalize`) is broader than SwiftUI's two-value `.textCase`, so no clean 1:1 mapping exists; `transform` maps to the CSS `text-transform` mechanic it drives. KEEP. |
| `.lineLimit` / `.truncationMode` | `wrap` | No clean SwiftUI noun; kept as the CSS `text-wrap` idiom. KEEP. |
| `.fontDesign(_:)` / `Font.Design.monospaced` | `fontDesign` | `default` (default) or `monospaced` family; omitted preserves the existing family. The serif/rounded/system design family is not added by this helper extension. |
| *(no analogue — web-only)* | `responsiveStyle` | Optional title/section/subsection/hero/display token recipes; distinct from Font.TextStyle and semantic HTML heading level. |
| *(no analogue — web-only)* | `as` | Element polymorphism; idiomatic React. KEEP. |
| *(no analogue — web-only)* | `children` / `className` | KEEP. |

**No prop renames in this mapping repair.** The table distinguishes SwiftUI analogues from CSS/web adaptations; it does not claim a one-to-one match for every Text prop. The composed typography additions were reviewed 2026-11-07 against https://developer.apple.com/documentation/swiftui/text/fontdesign(_:) and https://developer.apple.com/documentation/swiftui/font/design . `variant="inherit"` is a CSS inheritance extension, not an additional Apple Font.TextStyle. Durable receipts: liquidify-page `content/research/reactify-api-research-2026-11-07.json`; ignored excerpts: `tmp/refs/text.md`.

### Composed typography extensions

`variant="inherit"` preserves the surrounding font size, weight, leading and tracking for inline semantics. `fontDesign="monospaced"` changes only the font family. `responsiveStyle` selects a web recipe (`title`, `section`, `subsection`, `hero`, `display`) independently of semantic `as`; CSS owns its responsive size. These are explicit web composition capabilities, not additional SwiftUI Font.TextStyle values. Existing variant defaults and axes remain unchanged. Text supports figcaption as a native semantic root.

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

Text is **not sizable**: `TextProps<As> extends ControlProps<HTMLElementFor<As>>`,
not `SizedControlProps`, and it exposes **no** `size` prop. The typographic scale is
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
  caption2}` with the matching `--lq-line-height-*` and `--lq-letter-spacing-*`
  — every variant, **including `caption` (→ caption1)**, applies the full
  size + line-height + letter-spacing trio; a single-leg caption rule is a
  fidelity regression (audit §6.10).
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
6. The caption variant's computed `line-height` and `letter-spacing` resolve to
   the `--lq-*-caption1` tokens in a real browser (e2e computed-style
   assertion), not the initial/inherited fallback. The Default-story caption
   baseline is re-captured after the CSS fix.
7. The forwarded `ref` attaches to the correct concrete element for every `as`
   value in a consumer fixture (charter §4 rule 4 truthfulness).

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
- **Removing the obligatory `useGlass` seam call** — audit §7 item 24 (dropping
  the discarded `useGlass` call for intentionally non-glass components —
  Text/GroupBox/EmptyState/Form — and the `glass_required.py` gate itself) is a
  shared-engine + gate + ADR decision spanning four components, not a
  Text-local reactify pass; deferred as a cross-component follow-up. The seam
  and `glass_required.py` stay green here.

---

**Spec sign-off:** Juan Chavez · 2026-06-28 · LQ-728

**Phase 3 migration (LQ-audit-phase-3-4):** Juan Chavez · 2026-07-15 —
reactify-and-harden pass: no prop renames (all names conform to charter §6/§8
and SwiftUI vocabulary); `ref` narrowed to conditional-on-`as`
(`TextProps<As>`, §4); `TextColor` gains `inherit`; caption trio restored
(§6.10); weight/element/inherit test + story coverage completed.
