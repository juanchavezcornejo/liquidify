# Toggle

A binary on/off switch rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Toggle(isOn:)` with
`.toggleStyle(.switch)`.

## Purpose

A user-flippable control for a single boolean setting — the canonical
glass switch. Off reads as a neutral translucent pill with the thumb left;
on reads as an accent-flooded pill (iOS system green by default) with the
thumb right. The signature behaviour is the liquid-lens thumb: on flip the
white knob floods into a circular glass lens that slides to the far side
trailing the accent fill, then contracts back opaque — the colour follows
the thumb rather than crossfading the whole track.

Toggle is the first @liquidify/react control to implement the `data-tint`
CSS axis declared by `LiquidComponentProps`; it establishes the
attribute-driven tint pattern siblings reuse.

## Anatomy

DOM root is a native `<button type="button" role="switch">` carrying
`aria-checked`; this button *is* the track. It contains exactly one
`GlassPrimitive material="clear"` thumb, which wraps one `aria-hidden`
opaque white "coat" knob whose opacity is `calc(1 - var(--lq-lens-progress))`
so the knob reads solid at rest and reveals the glass lens mid-flip. No
nested interactive elements; no separate fill bar (the accent is the
track's own background, lens-coupled).

Storybook page (the existing good `Controls/Toggle` page is the visual
base) — these are the locked **StorySections**, each rendered light + dark:

| StorySection      | Shows                                                       |
|-------------------|------------------------------------------------------------|
| States            | off, on, and disabled samples side by side.                |
| Interactive flip  | a live switch demonstrating the flood/slide/contract spring.|
| Sizes             | `small` and `regular`, each on + off, to verify geometry.  |
| Tint palette      | on-track across the system-colour `tint` set.              |
| Labelled row      | a switch in a settings-style labelled row (alignment + hit target). |
| Button style      | `.toggleStyle(.button)` — checked/unchecked/disabled across the default and one alternate tint. |

`children` (`variant="button"` only) carries the **label** role: the visible
button-variant capsule text (icon, string, or icon+text), routed through the
`TextLabel` guard. Ignored — documented, not silent — under the default
`"switch"` variant, which renders no text of its own.

## Variants

Toggle exposes a **`variant`** axis with two values:

| Variant | SwiftUI analogue | Description |
|---------|-----------------|-------------|
| `"switch"` (default) | `.toggleStyle(.switch)` | The sliding-thumb glass pill — the canonical binary switch. Thumb travels left (off) → right (on); track floods with the tint accent when on. |
| `"button"` | `.toggleStyle(.button)` | A pill-shaped on/off button used in formatting toolbars. No sliding thumb — appearance is state-driven, mirroring Button's looks: **unchecked** = borderless (transparent body, tint/primary-coloured label, engine glass stripped), **checked** = translucent tint fill (~40% alpha) with a tint-coloured label, **disabled** = gray text (scheme-adaptive `secondaryLabel`) in both states, a disabled+checked capsule keeping its tint fill (dimmed). The `tint` prop is the accent (checked fill + unchecked label) and follows the full palette (default systemBlue). Renders `children` as the visible label (icon, text, or icon+text). |

The on/off appearance within each variant is *state*, not a further variant
axis (see States). The accent colour is the orthogonal `tint` axis (see
Tokens), not a variant. The shared `material` axis (`frosted · regular · clear`)
is inherited from `LiquidComponentProps` and resolved by the engine; the
`"switch"` thumb is fixed to `material="clear"` so its glass lens reads
through the coat.

A string/number `"button"`-variant label renders through the `Text` primitive
(`variant="body"`, `color="inherit"`) so it keeps the button's state colour
(accent unchecked, on-fill checked, grey disabled) which `.lq-toggle-btn-label`
inherits; an icon or icon+text element label passes through the `TextLabel`
guard unwrapped (ADR-0028). A per-instance `labelProps` (`Pick<TextProps, …>`,
token-backed axes only) forwards to that `Text`, spread last so an explicit
value wins; it applies only to string/number children.

### SwiftUI → React prop map

| SwiftUI `Toggle` | React `<Toggle>` | Notes |
|------------------|-------------------|-------|
| `isOn: Binding<Bool>` | `checked` (controlled) / `defaultChecked` (uncontrolled seed) + `onChange(next: boolean)` | The controlled-value triad (ADR-0015); a `Binding` splits into the controlled `checked` + `onChange`, or the uncontrolled `defaultChecked`. `onChange` fires at most once per effective flip, in both modes — cancelled gestures, same-side settles, repeated same-value requests, and disabled interaction emit nothing (see `## Interaction`). |
| `.toggleStyle(.switch)` / `.toggleStyle(.button)` | `variant: "switch" \| "button"` | The style-protocol name is the value (charter §6); `"switch"` is the default sliding-thumb pill, `"button"` the pill capsule. |
| `.tint(_:)` | `tint` | Restricted `LiquidColor` palette; default `"green"` (HIG switch-on divergence from the base `tint="accent"` default — documented in `## Tokens`). |
| `.controlSize(_:)` | `size: ToggleSize` (`Extract<Size, "small" \| "regular">`) | `mini`/`large`/`xlarge` excluded — Apple ships no large switch. `data-size` is stamped unconditionally on the root (Button pattern); default `"regular"`. |
| `.disabled(_:)` | `disabled` | Shape N: native `disabled` + `data-disabled`; no `aria-disabled` (full-suppression semantics, charter §3). |
| `Toggle(_:isOn:) { label }` closure | `children` | Visible label for `variant="button"` only (icon, text, or icon+text); ignored — documented, not silent — under `"switch"` (charter §8 `children` role: label). |
| label-view modifiers (`.bold()`, …) | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography override forwarded to the internal `Text` (ADR-0028); token-backed axes only, applies only to string/number `children`. |
| `.accessibilityLabel(_:)` / `.labelsHidden()` (nameless switch) | `aria-label` / `aria-labelledby` | Required accessible-name source under `variant="switch"` — the control renders no text of its own. |
| — (web-only) | `className` | Overridable glass-surface class (`LiquidBaseProps`, inherited). |
| — (web-only) | `ref: Ref<HTMLButtonElement>` | Forwarded to the native `<button role="switch">` track — the charter-truthful ref target (charter §4). |
| — (web-only) | `onClick?: MouseEventHandler<HTMLButtonElement>` | Documented native escape hatch (charter §1): fires before the internal flip on every click event (pointer tap, Space); `event.preventDefault()` suppresses the flip and `onChange`. Toggle has no `onPress` — its activation IS the value change (charter §1 rule 4). |

## States

| State        | Behaviour                                                      |
|--------------|---------------------------------------------------------------|
| `off`        | Neutral translucent track, thumb left. `data-state="off"`, `aria-checked="false"`. |
| `on`         | Accent-flooded track (default green), thumb right. `data-state="on"`, `aria-checked="true"`. |
| `pressed`    | Thumb floods to the circular glass lens (`grab`); coat fades.  |
| `focused`    | `:focus-visible` ring; visible only on keyboard.              |
| `disabled`   | Track + thumb dimmed; `pointer-events: none`; `data-disabled`; removed from tab order. |

State is derived from the resolved `checked` value (controlled or
internal), from the `disabled` prop (`data-disabled` + native `disabled`),
and from runtime (`:focus-visible`, the in-flight lens). The position cue
(thumb left vs. right) — not colour — distinguishes off from on (ADR-0019).

## Sizes

Toggle extends `SizedControlProps` with `size` narrowed to
`export type ToggleSize = Extract<Size, "small" | "regular">`, default
`regular`. The root stamps `data-size` **unconditionally** (the Button
pattern, not the `data-variant`-style omit-on-default) so both values are
always addressable in CSS/tests. Geometry resolves via `data-size` attribute
selectors in CSS off the shared `--lq-space-*` / `--lq-radius-*` scale —
never inline px.

| Size      | Track            | Thumb (rest)     | Notes                       |
|-----------|------------------|------------------|-----------------------------|
| `small`   | compact          | ~22pt            | Toolbars / dense list rows. |
| `regular` | elongated capsule (≈72×32, 44-wide thumb) | 28pt | Default; the long glass switch. |

`mini` / `large` / `xlarge` are intentionally excluded — Apple ships no
large switch. On coarse pointers the rendered hit target clamps up to
`--lq-hit-target-touch` (44pt) via `(pointer: coarse) and (hover: none)`,
so `small` never falls below the touch floor.

## Interaction

- **controlled: yes.** Controlled triad (ADR-0015): `checked` (controlled),
  `defaultChecked` (uncontrolled seed, default `false`),
  `onChange(next: boolean)`. Passing `checked` switches to controlled;
  otherwise `defaultChecked` seeds internal state. `onChange` fires at most
  once per effective flip, in both modes; cancelled gestures, same-side
  drag releases, repeated same-value requests, and disabled interaction
  emit nothing (the shared no-op policy, `useControllableState`). Switching
  between controlled and uncontrolled mode across renders is unsupported
  and warns in dev (naming `Toggle.checked`).
- **Pointer tap** (anywhere on the track) → `flip(!checked)`: thumb floods
  to a ~42px circular glass lens in place (`grab`), then after ~130ms
  slides to the far side (`moveTo`) and contracts back opaque (`release`).
  The accent fill floods/drains coupled to the thumb position.
- **Drag** → `onPointerDown` captures the pointer + `grab()`; past a ~4px
  deadzone `onPointerMove` calls `moveTo(center, { follow: true })` so the
  lens tracks the finger; `onPointerUp` settles past `CENTER_MID` (threshold
  crossing) synchronously, or — for a non-move (a plain tap) — commits
  nothing itself and defers to the trailing click event (see the `onClick`
  escape hatch below).
- **Keyboard:** `Space` / `Enter` flip via the same sequence; `Tab`
  focuses; arrows do nothing.
- **Touch:** 44pt minimum hit target; tap flips.
- **Disabled:** not focusable; `pointer-events: none`.
- **Ref (charter §4 ref/native):** the public `ref` targets `HTMLButtonElement`
  — the native `<button role="switch">` track itself, not a wrapper. Truthful
  at both the type level and runtime: there is no wrapper element to diverge
  from the documented type.
- **`onClick` escape hatch (charter §1 rules 2–3):** a documented native
  passthrough — `onClick?: MouseEventHandler<HTMLButtonElement>` fires before
  the internal flip on every click event dispatched to the root (a pointer
  tap's trailing click, the browser's Space-key click synthesis, and the
  programmatic click Toggle dispatches on Enter);
  `event.preventDefault()` suppresses that click's flip **and** the resulting
  `onChange`. A plain pointer tap (no drag) defers its commit to this click
  event rather than committing in the pointer handlers, and Enter routes
  through a single dispatched click (its `keydown` handler suppresses the
  browser's own Enter→click synthesis, then calls `click()`), so cancellation
  is **uniform** across the pointer and keyboard (Space / Enter) paths. A
  drag settle (past the midpoint) is the one exception: it commits
  synchronously in `onPointerUp`, so its trailing click is swallowed rather
  than re-evaluated — documented as NOT click-cancellable. Either way
  `onClick` still fires exactly once per interaction (the synthesised-click
  swallow is preserved for drags). A cancelled tap (a `preventDefault()`ed
  trailing click) still settles the grabbed lens back onto the current side,
  so the thumb never stays flooded.
- **Motion:** reuse the lab `useLiquidLens` flood/slide/contract +
  drag-threshold behaviour verbatim (lens bound to the thumb; `--lq-lens-x`
  carries the thumb *centre*). ~260ms spring flip (response ≈ 0.30,
  damping ≈ 0.7). No JS layout animation — geometry is pure CSS off
  `--lq-lens-progress` / `--lq-lens-x`. `prefers-reduced-motion: reduce`
  is honoured by the engine idle mode (snap, no slide); no component work.

## Accessibility

- **WAI-ARIA switch pattern:** native `<button role="switch">` with
  `aria-checked` reflecting the resolved state (ADR-0017). This is the
  canonical accessible switch root.
- **Keyboard** matches the APG switch pattern: `Space` and `Enter` both
  toggle; `Tab` moves focus.
- **Accessible name** is required — supply `aria-label` or
  `aria-labelledby` (or associate a `<label>`). Under the default
  `"switch"` variant the control renders no text of its own; the `"button"`
  variant additionally renders `children` as a *visible* label, but an
  explicit `aria-label` / `aria-labelledby` is still required (the visible
  content may be an icon without a text label — see `## Variants`).
- **Disabled** uses native `disabled` (removed from tab order, not
  focusable) plus a `data-disabled` styling hook.
- **Color-only** (ADR-0019): on/off is conveyed by thumb *position*
  (left/right), not colour alone. The `-ic` increased-contrast palette is
  automatic via the token cascade (`data-glass-contrast`); the component
  references only base tokens.
- **Focus ring** meets WCAG 2.2 SC 2.4.13 on `:focus-visible` as a CSS
  `outline` + 2px `outline-offset` ring (mirroring Button): a 2px transparent
  gap then a 2px ring, 4px total outside the control. `outline` is independent
  of `box-shadow`, so it never collides with the on-state inset glass border.
  The ring colour follows an explicit `tint` via `--lq-toggle-ring`, defaulting
  to `--lq-color-accent` (system blue) for the default-green switch.
- **Contrast** (default green on-track vs. content) follows Apple HIG
  system-colour pairings; per ADR-0005 the e2e axe gate
  (`runAxeWithHigPolicy`) downgrades `color-contrast` to a warning, never a
  failure.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no
raw px or colour literals (the lab source's `56px`/`#34c759`/`rgba(...)`
are tokenised). Resolution is via `data-*` attribute selectors in the
component CSS, not inline `style`.

- **On track (accent):** default = iOS system green,
  `light-dark(var(--lq-color-system-green-default-light),
  var(--lq-color-system-green-default-dark))` (`#34C759` / `#30D158`). This
  is the **default tint = green**, diverging from the `LiquidComponentProps`
  default of `tint="accent"` (systemBlue), per Apple HIG (switch on is
  green). The `tint` prop overrides the on-accent across the system palette
  via the **new `data-tint` CSS** — Toggle is the first component to
  implement `data-tint` (`[data-tint="blue"]` → system-blue, etc.).
- **Off track:** neutral systemFill — `--lq-color-action-secondary`
  (translucent grey).
- **Thumb glass:** `GlassPrimitive material="clear"`; the rest knob is the
  white coat = `--lq-color-bg-primary` + ambient shadow
  (`--lq-shadow-ambient-*`).
- **Track radius:** `--lq-radius-pill`.
- **Geometry:** `--lq-space-*` (track/thumb dimensions, keyed by
  `data-size`), `--lq-hit-target-touch` (44pt clamp).
- **Motion:** the lens custom props (`--lq-lens-progress`, `--lq-lens-x`)
  are owned/written by the glass engine (`useLiquidLens`); the track tint
  cross-fade uses `--lq-duration-*` / `--lq-easing-*`.
- **`-ic` increased contrast** (ADR-0019) is colour-only and handled by the
  token cascade — every colour token has an `-ic` sibling
  (`system-green-ic-*`, `separator-ic`, …) and the component does nothing.

The four-layer glass surface (`--lq-glass-*`) is owned by the engine and
applied through `useGlass()`; Toggle never references glass tokens
directly. Any token gap is closed by adding a semantic token to
`@liquidify/tokens` and amending this section — never by inlining a raw
value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the
iOS-default green and 44pt touch clamp are the iOS overrides; both light
and dark schemes are required).

The column headers below are **viewport breakpoints** (Tailwind names — the
canonical labels `viewport_matrix.py` requires), NOT the `Sizes` prop. The
component renders at its `data-size` geometry inside each viewport; the
matrix asserts every (platform, viewport) cell is visited by the e2e
screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default-regular switch (on + off)
across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and size×tint parametrisation are a v0.1 follow-up
(LQ-tbd), consistent with Button.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%,
   branch coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the
   default-regular switch (on + off, light + dark) is captured on Chromium
   across the 5 viewport widths as full-viewport screenshots, with
   `maxDiffPixelRatio` ≤ 0.005. The size axis (`small` + `regular`, on + off)
   is additionally captured in the Sizes story-section baseline, each pairing
   a functional `data-size` + `aria-checked` assertion BEFORE the screenshot
   so a wrong render can never become the canonical baseline (audit §9). Full
   (platform × size × tint) matrix coverage is the v0.1 follow-up (LQ-tbd),
   not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on
   the diff returns no Major+ findings, or each is annotated `won't-fix`
   with an ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `no_default_export.py`, `no_raw_css_units.py`, `tsdoc_presence.py`,
   `tsdoc_syntax.py`, `mutation_probe.py`, `component_sizes.py`, and
   `story_sections.py` all green.

## Out of scope

- **Checkbox / radio** — separate boolean/choice controls with their own
  semantics; not switch-styled.
- **SegmentedButton** — multi-option selection; sibling spec.
- **`mini` / `large` / `xlarge` sizes** — excluded from `ToggleSize`
  (ADR-0018); Apple ships no large switch.
- **`asChild` / Slot composition** — omitted: the switch is two fixed
  internal elements with engine-driven motion, so merging onto an arbitrary
  child is not meaningful (ADR-0016 applies `asChild` "where meaningful").
- **GPU shader passes** — CSS/SVG only (ADR-0011); the lens flood is the
  engine's custom-property motion, no shader.

---

**Spec sign-off:** Juan Chavez · 2026-06-14 · LQ-tbd
