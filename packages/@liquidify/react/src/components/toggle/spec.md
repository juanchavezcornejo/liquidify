# Toggle

A binary on/off control rendering Apple's Liquid Glass material via the
glass engine, with SwiftUI-grade fidelity across iOS 26, iPadOS 26, and
macOS 26. The web analogue of SwiftUI `Toggle(isOn:)`, spanning its three
toggle styles: `.toggleStyle(.switch)` (default), `.toggleStyle(.button)`,
and `.toggleStyle(.checkbox)` (the macOS-family `CheckboxToggleStyle`).

## Purpose

A user-flippable control for a single boolean setting — the canonical
glass switch. Off reads as a neutral translucent pill with the thumb left;
on reads as an accent-flooded pill (iOS system green by default) with the
thumb right. The signature behaviour is the liquid-lens thumb: on flip the
white knob floods into a circular glass lens that slides to the far side
trailing the accent fill, then contracts back opaque — the colour follows
the thumb rather than crossfading the whole track.

The `variant` axis carries the SwiftUI toggle-style family: `"switch"` (the
sliding-thumb pill), `"button"` (the state-driven pill capsule), and
`"checkbox"` (a small accent-fillable glass box with a leading state glyph
and trailing label — the web analogue of macOS `CheckboxToggleStyle`).
Checkbox additionally surfaces AppKit's tri-state `.mixed` lineage
(`allowsMixedState` / `NSControl.StateValue.mixed`) as a display overlay:
`aria-checked="mixed"` with a dash glyph, atop the same boolean value
contract. The checkbox variant is authored **design-first from Apple HIG**
(ADR-0005) — `.checkbox` is macOS-only and absent from the iOS demo-app, so
it has no simulator oracle (the DatePicker LQ-738 precedent); its geometry
and motion claims are inferences pending the visual-review pass.

Toggle is the first @liquidify/react control to implement the `data-tint`
CSS axis declared by `LiquidComponentProps`; it establishes the
attribute-driven tint pattern siblings reuse.

## Anatomy

DOM root is a native `<button type="button">` carrying `aria-checked` and a
variant-dependent `role`: `role="switch"` under `"switch"`/`"button"`,
`role="checkbox"` under `"checkbox"`. Under `"switch"` this button *is* the
track: it contains exactly one `GlassPrimitive material="clear"` thumb, which
wraps one `aria-hidden` opaque white "coat" knob whose opacity is
`calc(1 - var(--lq-lens-progress))` so the knob reads solid at rest and
reveals the glass lens mid-flip. No nested interactive elements; no separate
fill bar (the accent is the track's own background, lens-coupled).

Under `variant="checkbox"` the same button holds **two internal regions** and
**no thumb / no liquid-lens** (fixed geometry — the `material="clear"` lens
plumbing does not apply):

1. a **box** — a small rounded-square glass surface (leading), the accent
   fill target, holding the state glyph;
2. the **label** — `children`, trailing, routed through the same `TextLabel`
   guard / `Text` primitive as the `"button"` variant (icon, string, or
   icon+text; `labelProps` forwards to the internal `Text` for string/number
   children, ADR-0028).

The **state glyph** lives inside the box and is `aria-hidden`: checked → a
checkmark; mixed → a dash/minus; unchecked → no glyph (empty box). The glyph
is the position-independent, non-colour on/off cue required by ADR-0019 (the
checkbox analogue of the switch thumb's left/right position).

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

Toggle exposes a **`variant`** axis with three values:

| Variant | SwiftUI analogue | Description |
|---------|-----------------|-------------|
| `"switch"` (default) | `.toggleStyle(.switch)` | The sliding-thumb glass pill — the canonical binary switch. Thumb travels left (off) → right (on); track floods with the tint accent when on. |
| `"button"` | `.toggleStyle(.button)` | A pill-shaped on/off button used in formatting toolbars. No sliding thumb — appearance is state-driven, mirroring Button's looks: **unchecked** = borderless (transparent body, tint/primary-coloured label, engine glass stripped), **checked** = translucent tint fill (~40% alpha) with a tint-coloured label, **disabled** = gray text (scheme-adaptive `secondaryLabel`) in both states, a disabled+checked capsule keeping its tint fill (dimmed). The `tint` prop is the accent (checked fill + unchecked label) and follows the full palette (default systemBlue). Renders `children` as the visible label (icon, text, or icon+text). |
| `"checkbox"` | `.toggleStyle(.checkbox)` (`CheckboxToggleStyle`, macOS family) | A small rounded-**square** glass box (leading) with a trailing `children` label. On/off is the **glyph**: checked = accent-filled box + checkmark; unchecked = empty bordered box, no glyph. Adds a tri-state `mixed` display (accent fill + dash glyph) from AppKit's `allowsMixedState` lineage. `role="checkbox"`, `aria-checked` = `"true"`/`"false"`/`"mixed"`. **No sliding thumb, no liquid-lens** — glyph swap + fill wash on flip (a fade/scale, not a slide). Box radius is a small-square step (**not** `--lq-radius-pill`). HIG paints the checked box with the **app accent (system blue)**, diverging from the switch's green default (see the tint note below and open question O1). Authored HIG-first (ADR-0005) — no simulator oracle; geometry/motion are inferences. |

The on/off appearance within each variant is *state*, not a further variant
axis (see States). The accent colour is the orthogonal `tint` axis (see
Tokens), not a variant. The shared `material` axis (`frosted · regular · clear`)
is inherited from `LiquidComponentProps` and resolved by the engine; the
`"switch"` thumb is fixed to `material="clear"` so its glass lens reads
through the coat, and the `"checkbox"` box uses the resolved material for its
empty/unchecked surface.

**Checkbox tint default divergence (open question O1):** HIG paints the
switch-on green but the checkbox-on with the app **accent** (system blue).
Whether `variant="checkbox"` auto-overrides Toggle's `tint="green"` default
down to `tint="accent"`, or requires the caller to set it, is flagged for
human sign-off (O1) — auto-override is HIG-faithful but makes the `tint`
default variant-dependent. The spec authors the HIG-faithful intent (checkbox
default reads as system blue) and defers the mechanism to sign-off.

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
| `.toggleStyle(.switch)` / `.toggleStyle(.button)` / `.toggleStyle(.checkbox)` | `variant: "switch" \| "button" \| "checkbox"` | The style-protocol name is the value (charter §6); `"switch"` is the default sliding-thumb pill, `"button"` the pill capsule, `"checkbox"` the leading glass box + trailing label (`CheckboxToggleStyle`, macOS family — no iOS render). |
| `.tint(_:)` | `tint` | Restricted `LiquidColor` palette; default `"green"` (HIG switch-on divergence from the base `tint="accent"` default — documented in `## Tokens`). The `"checkbox"` variant's HIG default reads as **accent** (system blue), not green — auto-override vs. caller-set is open question O1. |
| `NSButton.allowsMixedState` / `NSControl.StateValue.mixed` (AppKit, `checkbox` only) | `indeterminate` → `aria-checked="mixed"` + dash glyph | **Web-only extension** — no SwiftUI `Toggle` equivalent. A controlled *display* overlay: the value contract stays boolean (`checked`/`onChange`), `indeterminate` only drives the mixed rendering + announcement. Activating a mixed box commits a concrete `onChange(true)` (APG default; the committed boolean is open question O3). Ignored — documented, not silent — under `"switch"`/`"button"`. |
| `.controlSize(_:)` | `size: ToggleSize` (`Extract<Size, "small" \| "regular">`) | `mini`/`large`/`xlarge` excluded — Apple ships no large switch. `data-size` is stamped unconditionally on the root (Button pattern); default `"regular"`. |
| `.disabled(_:)` | `disabled` | Shape N: native `disabled` + `data-disabled`; no `aria-disabled` (full-suppression semantics, charter §3). |
| `Toggle(_:isOn:) { label }` closure | `children` | Visible label under `variant="button"` and `variant="checkbox"` (icon, text, or icon+text; trailing the box under `"checkbox"`); ignored — documented, not silent — under `"switch"` (charter §8 `children` role: label). |
| label-view modifiers (`.bold()`, …) | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography override forwarded to the internal `Text` (ADR-0028); token-backed axes only, applies only to string/number `children`. |
| `.accessibilityLabel(_:)` / `.labelsHidden()` (nameless switch) | `aria-label` / `aria-labelledby` | Required accessible-name source under `variant="switch"` — the control renders no text of its own. Under `"button"`/`"checkbox"` a text `children` label supplies the name, but an icon-only/empty label still requires an explicit `aria-label` / `aria-labelledby`. |
| — (web-only) | `className` | Overridable glass-surface class (`LiquidBaseProps`, inherited). |
| — (web-only) | `ref: Ref<HTMLButtonElement>` | Forwarded to the native `<button role="switch">` track — the charter-truthful ref target (charter §4). |
| — (web-only) | `onClick?: MouseEventHandler<HTMLButtonElement>` | Documented native escape hatch (charter §1): fires before the internal flip on every click event (pointer tap, Space); `event.preventDefault()` suppresses the flip and `onChange`. Value changes are reported through onChange. |

## States

| State        | Behaviour                                                      |
|--------------|---------------------------------------------------------------|
| `off`        | `switch`: neutral translucent track, thumb left. `checkbox`: empty bordered box, no glyph. `data-state="off"`, `aria-checked="false"`. |
| `on`         | `switch`: accent-flooded track (default green), thumb right. `checkbox`: accent-filled box (default accent/system-blue) + checkmark glyph. `data-state="on"`, `aria-checked="true"`. |
| `mixed`      | **`checkbox` only.** Accent-filled box + dash glyph (tri-state parent). `data-state="mixed"`, `aria-checked="mixed"`. A *display/input* state driven by `indeterminate`, never a resting value reached by clicking; activation commits a concrete boolean (see `## Interaction`). |
| `pressed`    | `switch`: thumb floods to the circular glass lens (`grab`); coat fades. `checkbox`: box active feedback (glyph/fill emphasis); no lens. |
| `focused`    | `:focus-visible` ring; visible only on keyboard.              |
| `disabled`   | Track/box + glyph + label dimmed; `pointer-events: none`; `data-disabled`; removed from tab order. |

State is derived from the resolved `checked` value (controlled or
internal), from `indeterminate` (`checkbox` only — overlays `mixed` while the
underlying boolean is retained), from the `disabled` prop (`data-disabled` +
native `disabled`), and from runtime (`:focus-visible`, the in-flight lens).
The non-colour cue — thumb left/right for `switch`, glyph presence
(checkmark/dash/empty) for `checkbox` — distinguishes off from on (ADR-0019).

**Transition matrix** (event → resulting state; a cell reading `—` is a no-op
that emits no `onChange`; `disabled` intercepts every input first and stays):

| From \ Event | activate (tap / `Space` / `Enter`*) | set `checked` | set `indeterminate` (checkbox) | set `disabled=true` | set `disabled=false` | focus (kbd) | blur |
|--------------|-------------------------------------|---------------|--------------------------------|---------------------|----------------------|-------------|------|
| `off`        | `on` (`onChange(true)`)             | `on` if `true`, else `—` | `mixed` if `true`  | `disabled`          | —                    | `+focused`  | `−focused` |
| `on`         | `off` (`onChange(false)`)           | `off` if `false`, else `—` | `mixed` if `true` | `disabled`          | —                    | `+focused`  | `−focused` |
| `mixed`      | commit boolean (`on`, `onChange(true)` per APG default, O3) | `on`/`off` (clears mixed) | `off`/`on` if `false` (uses underlying boolean) | `disabled` | —      | `+focused`  | `−focused` |
| `pressed`    | settles to target on/off/commit     | (as above)    | (as above)                     | `disabled`          | —                    | —           | — |
| `focused`    | activates (as `off`/`on`/`mixed` row) | (as above)  | (as above)                     | `disabled`          | —                    | —           | `−focused` |
| `disabled`   | — (not focusable, `pointer-events:none`) | resolves silently | resolves silently        | —                   | prior on/off/mixed   | —           | — |

`*` `Enter` participates for `switch`/`button`; whether it toggles `checkbox`
is open question O2 (APG checkbox is Space-only). `focused` is a runtime
overlay orthogonal to on/off/mixed (composes with any resting state), shown as
a separate row only for the activation path.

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

The `"checkbox"` variant **shares this two-value axis** (`small` | `regular`)
and the unconditional `data-size` stamping — the box + glyph geometry resolves
off the same `--lq-space-*` / `--lq-radius-*` scale by `data-size`, and the
box's hit target clamps to the same 44pt touch floor even though the glyph
stays small. Whether the checkbox should widen the axis to add `"mini"` (the
macOS checkbox is smaller than a switch; dense form grids may want it) is open
question O4 — current recommendation is to **hold** the two-value axis for
cross-variant consistency.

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
- **Resolved visual state:** the resting switch thumb follows the resolved
  boolean, including when a controlled parent rejects a click/drag request.
  Pending flip movement reads the latest committed value, so a parent update
  during the delay cannot be overwritten by an older requested destination.
- **`checkbox` tri-state (controlled display overlay):** `indeterminate`
  drives `aria-checked="mixed"` + the dash glyph while `checked`/`onChange`
  stay boolean (mirrors AppKit `allowsMixedState` sitting atop the button; §8
  of the brief). Mixed is never a resting value the user cycles *to* by
  clicking — activating a mixed box commits a concrete boolean
  `onChange(true)` (APG default; the committed target is open question O3) and
  clears the overlay. Deriving mixed from child selection is caller logic; the
  component only renders and announces it.
- **Pointer tap** — `switch`: tap anywhere on the track → `flip(!checked)`:
  thumb floods to a ~42px circular glass lens in place (`grab`), then after
  ~130ms slides to the far side (`moveTo`) and contracts back opaque
  (`release`); the accent fill floods/drains coupled to the thumb position.
  `checkbox`: tap anywhere on the box-or-label toggles the value; the box fill
  washes in/out and the glyph fades/scales — **no lens, no slide** (see
  Motion). No drag gesture (there is no thumb to drag; drag/lens plumbing is
  `switch`-only).
- **Drag (`switch` only, primary pointer button)** → `onPointerDown` captures the pointer + `grab()`; past a ~4px
  deadzone `onPointerMove` calls `moveTo(center, { follow: true })` so the
  lens tracks the finger; `onPointerUp` settles past `CENTER_MID` (threshold
  crossing) synchronously, or — for a non-move (a plain tap) — commits
  nothing itself and defers to the trailing click event (see the `onClick`
  escape hatch below). Secondary/middle mouse buttons acquire no gesture
  ownership. `checkbox` and `button` use native click activation even when the
  pointer moves within the control before release; their clicks remain cancellable.
- **Checkbox reflow:** the indicator remains fixed while its trailing label
  shrinks and wraps within the available inline size, including narrow flex/grid
  layouts, RTL and enlarged browser text. Explicit caller typography overrides
  retain their declared behavior.
- **Keyboard:** `switch`/`button` — `Space` / `Enter` flip via the same
  sequence; `Tab` focuses; arrows do nothing. `checkbox` — `Space` toggles per
  the APG checkbox pattern; whether `Enter` also toggles (Toggle's
  cross-variant behaviour) or is dropped to match the APG letter (Space-only)
  is open question O2. `Tab` focuses; arrows do nothing (a lone checkbox is not
  a radiogroup — no roving tabindex).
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
- **Motion:** `switch` reuses the lab `useLiquidLens` flood/slide/contract +
  drag-threshold behaviour verbatim (lens bound to the thumb; `--lq-lens-x`
  carries the thumb *centre*). ~260ms spring flip (response ≈ 0.30,
  damping ≈ 0.7). No JS layout animation — geometry is pure CSS off
  `--lq-lens-progress` / `--lq-lens-x`. `checkbox` has **no lens/slide**: the
  glyph appears/clears with a short fade + scale-in and the box fill washes in,
  on the order of the shared `--lq-duration-*` / `--lq-easing-*` tokens (an
  optional checkmark stroke-draw is polish, not spec-load-bearing); all
  geometry is pure CSS off tokens, no JS layout anim. **Inference** — no
  measured render exists (macOS-only variant, HIG-first authoring); the
  timings land pending the visual-review pass, not measured parity.
  `prefers-reduced-motion: reduce` is honoured by the engine idle mode (snap,
  no slide/wash) for both variants; no component work.

## Accessibility

- **WAI-ARIA switch / checkbox patterns:** native `<button>` with a
  variant-dependent role and `aria-checked` reflecting the resolved state
  (ADR-0017). `"switch"`/`"button"` → `role="switch"` + boolean `aria-checked`
  (`"true"`/`"false"`). `"checkbox"` → `role="checkbox"` + tri-state
  `aria-checked` (`"true"`/`"false"`/**`"mixed"`**). These are the canonical
  accessible roots for each pattern.
- **Tri-state semantics (`checkbox`):** `aria-checked="mixed"` is a
  *parent-of-group* affordance (APG: a parent checkbox reflects the combined
  state of its children). The component only **renders and announces** mixed
  (driven by `indeterminate`); deriving mixed from child selection and choosing
  the boolean activation commits to is caller logic, not component logic.
- **Keyboard** — `switch`/`button` match the APG switch pattern: `Space` and
  `Enter` both toggle; `Tab` moves focus. `checkbox` matches the APG checkbox
  pattern: `Space` toggles, `Tab` moves focus; `Enter` is not part of the APG
  checkbox contract (open question O2 on keeping Toggle's cross-variant Enter).
- **Accessible name** is required — supply `aria-label` or
  `aria-labelledby` (or associate a `<label>`). Under the default
  `"switch"` variant the control renders no text of its own; the `"button"`
  variant additionally renders `children` as a *visible* label, but an
  explicit `aria-label` / `aria-labelledby` is still required (the visible
  content may be an icon without a text label — see `## Variants`).
- **Disabled** uses native `disabled` (removed from tab order, not
  focusable) plus a `data-disabled` styling hook.
- **Color-only** (ADR-0019): on/off is conveyed by a non-colour cue — thumb
  *position* (left/right) for `switch`, *glyph* presence (checkmark / dash /
  empty) for `checkbox` — not colour alone. The `-ic` increased-contrast
  palette is automatic via the token cascade (`data-glass-contrast`); the
  component references only base tokens.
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
- **Track radius:** `--lq-radius-pill` (`switch`/`button`).
- **Checkbox box (`variant="checkbox"`):**
  - **Checked / mixed fill (accent):** the `tint` axis, resolved via the same
    `data-tint` CSS. HIG default reads as **accent** (`--lq-color-accent`,
    system blue), diverging from the switch's green — the auto-override
    mechanism is open question O1.
  - **Glyph (checkmark / dash) colour:** the on-accent foreground —
    `--lq-color-bg-primary` (the white-coat token, as the switch resolves it),
    which must clear contrast against the checked fill.
  - **Unchecked box:** border `--lq-color-separator` (its `-ic` sibling
    automatic via the cascade), interior the neutral translucent
    `--lq-color-action-secondary` (the same off-track neutral the switch uses)
    or the transparent engine glass per the resolved `material`.
  - **Box radius:** a small-square `--lq-radius-*` step (**not**
    `--lq-radius-pill`); the exact step is open question O6, pending the token
    audit — never inline a raw value.
- **Geometry:** `--lq-space-*` (track/thumb dimensions for `switch`; box/glyph
  dimensions for `checkbox`, keyed by `data-size`), `--lq-hit-target-touch`
  (44pt clamp).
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

The `"switch"`/`"button"` variants carry the iOS overrides. The `"checkbox"`
variant is **macOS-family only** — `CheckboxToggleStyle` is not offered on
bare iOS (verified: the iOS demo-app's `ToggleDemo.swift` ships only `.switch`
and `.button`), so it has **no simulator reference frame** (`refs/sim`). It is
authored **design-first from Apple HIG** (design-intent authority, ADR-0005),
the DatePicker LQ-738 precedent; its box geometry and motion timings are
**inferences** that land at the visual-review pass, not measured-render parity
(open question O5). It still renders on the web across all platforms/viewports
(a checkbox is a valid web control everywhere); the macOS-only note is about
its SwiftUI origin and the absence of an iOS oracle, not a render restriction.
HIG source: Apple Human Interface Guidelines — Toggles (checkboxes).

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
7. **`variant="checkbox"` renders `role="checkbox"`** on the native `<button>`
   (not `role="switch"`), with `aria-checked` = `"false"` unchecked / `"true"`
   checked / `"mixed"` when `indeterminate`. Asserted before any screenshot so
   a wrong render can never become the baseline (audit §9).
8. **Checkbox controlled contract:** `checked !== undefined` selects controlled
   mode (audit §16); `onChange(next: boolean)` fires at most once per effective
   flip; repeated same-value, disabled interaction, and cancelled activation
   (`preventDefault()`ed click) emit nothing. Activating a `mixed` box emits a
   single concrete `onChange(true)` (APG default, O3) and clears the overlay.
9. **Checkbox non-colour cue:** unchecked shows no glyph, checked shows a
   checkmark, `mixed` shows a dash — asserted structurally (glyph presence),
   independent of colour, per ADR-0019.
10. **Checkbox keyboard:** `Space` toggles a focused checkbox; `Tab` focuses;
    arrows do nothing. (`Enter` behaviour gated on O2.) The `ref` forwards to
    the native `<button>` semantic root and no inherited prop is silently
    discarded (audit §16).
11. **Checkbox tokens-only:** the box, glyph, and radius read only
    `var(--lq-*)` tokens — no raw px/hex; box radius is a non-pill
    `--lq-radius-*` step (O6). `no_raw_css_units` / `token_refs_exist` /
    `restricted_colors` green over any `checkbox` CSS.

## Out of scope

- **Radio / radiogroup** — mutually-exclusive one-of-many selection with
  roving-tabindex group semantics; shipped as a `Picker` variant
  (LQ-723), not here. The `"checkbox"` variant covers only the single
  independent on/off (and tri-state parent) checkbox — no group management,
  no roving tabindex.
- **Deriving `mixed` from child state** — computing the parent checkbox's
  mixed/checked/unchecked from a group of children, and wiring the group's
  selection, is caller logic. The variant only renders and announces the
  `indeterminate` overlay it is given (§7).
- **`checkbox` `mini` size** — held out of `ToggleSize` pending O4; the
  variant ships on the two-value `small` | `regular` axis.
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
