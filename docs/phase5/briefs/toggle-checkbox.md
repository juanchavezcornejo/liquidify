# Toggle `.checkbox` variant — behaviour brief

Design-driven brief (Phase 5). No demo-app screen exists for this style: the
iOS `ToggleDemo.swift` ships only `.switch` and `.button` (verified — its three
`DemoSection`s are `.toggleStyle(.switch)`, `.toggleStyle(.button)`, and a
`.switch` tint sweep; no `.checkbox`). `CheckboxToggleStyle` is a macOS-family
style with no iOS render surface, so there is no `refs/sim` frame to cite.
Authored design-first from Apple HIG (design-intent authority, ADR-0005) plus
the SwiftUI/AppKit API and the WAI-ARIA APG checkbox pattern — the DatePicker
(LQ-738) design-driven precedent. Every visual/motion claim below is an
**inference** from HIG intent, not a measured render; flagged as such and
carried into the open questions for human sign-off.

This is a **third `variant` value on the existing `Toggle`**
(`packages/@liquidify/react/src/components/toggle/`), not a standalone
component (MEMORY: Checkbox/Radio = variants of LQ-710/723). It slots beside
`"switch"` and `"button"` on the same `variant` axis and reuses Toggle's
controlled triad, disabled shape, sizing narrowing, and label plumbing.

---

## 1. SwiftUI / AppKit surface

- **SwiftUI:** `Toggle(_:isOn:) { label }.toggleStyle(.checkbox)` →
  `CheckboxToggleStyle`. Binding is the same `isOn: Binding<Bool>` as every
  toggle style; only the *rendered form* changes — a small square box that
  fills with a checkmark when on, the label trailing (leading box, trailing
  text — reverse of the switch, where the label leads and the control
  trails). Availability is the macOS family (macOS / Mac Catalyst); it is not
  offered on bare iOS, which is why the demo-app omits it.
- **AppKit lineage:** the checkbox is historically `NSButton` with
  `setButtonType(.switch)` (checkbox button type). AppKit exposes a **third
  render state** SwiftUI's `Bool` binding does not: `NSControl.StateValue`
  `.on` / `.off` / **`.mixed`**, gated by `allowsMixedState`. The mixed state
  draws a **dash** (horizontal bar) instead of a checkmark and is Apple's
  canonical "some-but-not-all children selected" parent-of-group cue. This is
  the tri-state / indeterminate concept the React variant should surface (see
  §6, §7) — it has no SwiftUI `Toggle` equivalent, so it is a documented
  web-only extension, not a SwiftUI mapping.
- **HIG intent (Toggles / checkboxes, ADR-0005):** a checkbox is for a single
  independent on/off choice, or as the group-parent in a hierarchy; distinct
  from a switch (which is for immediately-applied binary settings) and from a
  radio (mutually-exclusive one-of-many). The box reads unmistakably as
  on/off by the **presence of the checkmark glyph**, not by colour alone.
  Checked fills with the accent (system blue by default on macOS); mixed
  shows the dash; unchecked is an empty bordered box.

---

## 2. Anatomy

Inference from HIG intent — no pixel values asserted.

- DOM root stays a native `<button type="button">` (Toggle's existing root),
  but with **`role="checkbox"`** and `aria-checked` carrying `"true"` /
  `"false"` / `"mixed"` (§7). Same "the control root is the button" shape as
  the other Toggle variants; the button is the whole hit target (box + label).
- Two internal regions:
  1. a **box** — a small rounded-square glass surface (leading), holding the
     state glyph;
  2. the **label** — `children`, trailing, routed through the existing
     `TextLabel` guard / `Text` primitive exactly as the `"button"` variant
     does today (icon, string, or icon+text; `labelProps` forwards to the
     internal `Text` for string/number children, ADR-0028).
- **State glyph** lives inside the box and is `aria-hidden`:
  - checked → checkmark;
  - mixed → dash/minus;
  - unchecked → no glyph (empty box).
  The glyph is the position-independent, non-colour on/off cue required by
  ADR-0019 (analogous to the switch thumb's left/right position).
- Unlike `"switch"`, there is **no sliding thumb and no liquid-lens**: the box
  is a fixed-geometry surface, so `material="clear"` lens plumbing does not
  apply here. Glyph swap on flip is a fade/scale, not a slide (§4).
- Reuses the shared `material` axis (`frosted · regular · clear`) from
  `LiquidComponentProps` for the box surface, resolved by the engine; default
  inherits Toggle's engine default. The checked fill is the `tint` accent, not
  a material.

---

## 3. Colour / material → `@liquidify` tokens

All values are token references; no raw px/hex (Toggle already tokenises its
lab literals — same discipline here).

- **Checked box fill (accent):** the `tint` axis. For the checkbox variant the
  HIG default accent is **system blue** — i.e. `tint="accent"`
  (`--lq-color-accent`), *not* the green the `"switch"` variant defaults to.
  This is a deliberate per-variant default divergence: HIG paints switch-on
  green but checkbox-on with the app accent (system blue). **Open question**
  whether the variant should override Toggle's `tint="green"` default down to
  `"accent"` when `variant="checkbox"`, or require the caller to set it (§8).
  `tint` overrides across the system palette via the existing `data-tint` CSS
  axis Toggle already owns.
- **Checkmark / dash glyph colour:** on-accent foreground —
  `--lq-color-bg-primary` (white knob token) or a dedicated on-accent label
  token, matching how the switch coat resolves. Must clear contrast against
  the checked fill.
- **Unchecked box:** empty bordered box — border `--lq-color-separator`
  (its `-ic` sibling automatic via the token cascade, ADR-0019), interior the
  neutral translucent fill `--lq-color-action-secondary` (the same off-track
  neutral the switch uses) or transparent glass per the resolved `material`.
- **Mixed box:** same accent fill as checked (Apple fills the mixed box with
  accent too), dash glyph in the on-accent foreground.
- **Box radius:** small-square rounding — `--lq-radius-*` step (a small radius,
  **not** `--lq-radius-pill`; the switch's pill radius is wrong here). Exact
  step is an open question pending token audit; never inline a value.
- **Disabled:** dimmed via the token cascade; grey glyph/label
  (scheme-adaptive `secondaryLabel` equivalent, mirroring the `"button"`
  variant's disabled treatment).
- **Four-layer glass surface** (`--lq-glass-*`) owned by the engine via
  `useGlass()`; the variant never references glass tokens directly, same as
  the rest of Toggle.

---

## 4. Interaction + motion

- **Controlled:** identical triad to the other Toggle variants (ADR-0015):
  `checked` (controlled) / `defaultChecked` (uncontrolled seed, default
  `false`) + `onChange(next: boolean)`. Tri-state adds a wrinkle — see §6/§7
  for how `"mixed"` participates (mixed is an *input/display* state that flips
  to a concrete boolean on activation; it is never a resting value the user
  cycles *to* by clicking).
- **Pointer:** click anywhere on the box-or-label toggles the value. No drag
  gesture (there is no thumb to drag — drag/lens plumbing is switch-only).
- **Keyboard:** APG checkbox pattern — **`Space` toggles** when the box has
  focus (WAI-ARIA APG, cited). `Enter` does **not** toggle a checkbox in the
  APG pattern (unlike the switch, which honours both). **Open question**
  whether to keep Toggle's existing Enter-toggles behaviour for cross-variant
  consistency or drop Enter for `variant="checkbox"` to match the APG letter
  (§8). `Tab` moves focus; arrows do nothing (a lone checkbox is not a
  radiogroup — no roving tabindex).
- **Motion (inference, HIG intent — no measured frame):** glyph appears/clears
  with a short fade+scale-in of the checkmark and an accent fill wash of the
  box; on the order of Toggle's existing token durations
  (`--lq-duration-*` / `--lq-easing-*`). No slide, no liquid-lens. Checkmark
  may stroke-draw as a flourish — treat as optional polish, not spec-load
  bearing. `prefers-reduced-motion: reduce` → snap the glyph and fill with no
  transition (honoured via the same engine idle path Toggle already uses; no
  new component work). All geometry pure CSS off tokens; no JS layout anim.
- **`onClick` escape hatch:** inherit Toggle's documented native passthrough
  (fires before the internal flip; `preventDefault()` suppresses flip +
  `onChange`) — uniform with the other variants.

---

## 5. Sizes → `SIZE_SCALE`

`SIZE_SCALE = ["mini", "small", "regular", "large", "xlarge"]`
(`packages/@liquidify/react/src/sizing.ts`). Toggle today narrows to
`ToggleSize = Extract<Size, "small" | "regular">` because Apple ships no large
switch.

- The checkbox box is a small fixed square; the macOS checkbox has essentially
  one system size. Recommended narrowing: keep the existing
  `"small" | "regular"` two-value `ToggleSize` so the variant shares the axis
  and `data-size` stamping with its siblings (unconditional `data-size`, the
  Button pattern). `mini` / `large` / `xlarge` remain excluded (ADR-0018).
- **Open question:** whether `"mini"` should be *added* for the checkbox
  variant specifically (dense list rows / form grids often want a smaller box
  than the switch's `"small"`). Default recommendation is **no** — keep the
  two-value axis for consistency — but flag for human call (§8).
- Geometry resolves via `data-size` attribute selectors off the shared
  `--lq-space-*` / `--lq-radius-*` scale, never inline px. On coarse pointers
  the rendered hit target clamps up to `--lq-hit-target-touch` (44pt) via the
  existing `(pointer: coarse) and (hover: none)` rule, so the small box never
  falls below the touch floor even though the glyph stays small.

---

## 6. States

| State | Behaviour |
|-------|-----------|
| `unchecked` | Empty bordered box, no glyph. `data-state="off"`, `aria-checked="false"`. |
| `checked` | Accent-filled box + checkmark glyph. `data-state="on"`, `aria-checked="true"`. |
| `mixed` | Accent-filled box + dash glyph (tri-state parent). `data-state="mixed"`, `aria-checked="mixed"`. Display/input state; activating it commits a concrete boolean (see §7). |
| `pressed` | Box active feedback (glyph/fill emphasis); no lens. |
| `focused` | `:focus-visible` ring — reuse Toggle's `outline` + `outline-offset` ring (WCAG 2.2 SC 2.4.13), colour off `--lq-toggle-ring` (defaults to `--lq-color-accent`). |
| `disabled` | Box + glyph + label dimmed; `pointer-events: none`; native `disabled` + `data-disabled`; removed from tab order. |

On/off is conveyed by the **glyph** (checkmark vs dash vs empty), not colour
alone (ADR-0019) — the checkbox analogue of the switch's thumb position.

---

## 7. Accessibility contract

- **WAI-ARIA checkbox pattern** (APG, cited): native `<button
  role="checkbox">` with `aria-checked` reflecting the resolved state —
  `"true"` / `"false"` / **`"mixed"`** for tri-state. This is the tri-state
  divergence from the switch variant (which is `role="switch"` +
  boolean-only `aria-checked`).
- **Keyboard** (APG): `Space` toggles; `Tab` moves focus. `Enter` is *not*
  part of the APG checkbox contract (§4 open question on whether Toggle's
  cross-variant Enter support is kept).
- **Accessible name:** required. The `"button"`-style visible `children` label
  supplies the name when it is text; an icon-only or empty label still
  requires explicit `aria-label` / `aria-labelledby` (same rule as the other
  variants). A trailing visible text label should associate as the name.
- **Tri-state semantics:** `aria-checked="mixed"` is a *parent-of-group*
  affordance (APG: "commonly manage groups of dual-state options … the parent
  reflects the combined state of children"). The component only *renders and
  announces* mixed; deriving mixed from child selection and choosing the
  boolean that activation commits to is caller logic, not component logic.
- **Disabled:** native `disabled` (removed from tab order) + `data-disabled`
  styling hook. No `aria-disabled` (full-suppression semantics, Toggle's
  Shape N).
- **Focus ring** and **`-ic` increased-contrast** palette: inherited verbatim
  from Toggle (`--lq-toggle-ring`; `-ic` automatic via `data-glass-contrast`
  cascade). Contrast of accent fill vs. glyph follows HIG system-colour
  pairings; the e2e axe gate downgrades `color-contrast` to a warning per
  ADR-0005.

---

## 8. Controlled / uncontrolled shape

- Reuse `useControllableState` and the exact triad the other variants use:
  `checked?: boolean` (controlled) · `defaultChecked?: boolean` (uncontrolled
  seed, default `false`) · `onChange?(next: boolean)`. `onChange` fires at most
  once per effective flip; no-ops (repeated same value, disabled interaction,
  cancelled activation) emit nothing.
- **Tri-state is additive, not a fourth resting value.** Recommended shape:
  an `indeterminate?: boolean` prop (or accepting `checked="mixed"`) that
  drives `aria-checked="mixed"` and the dash glyph *for display*, while
  `checked`/`onChange` stay boolean. Activating a mixed checkbox emits a
  concrete `onChange(true)` (APG-conventional: mixed → checked on first
  activation) — the exact target boolean is an **open question** (§ below).
  This keeps the value contract boolean and SwiftUI-truthful (`isOn:
  Binding<Bool>`), with mixed as a controlled display overlay the way AppKit's
  `allowsMixedState` sits atop the button.

---

## 9. SwiftUI → React prop map (for the spec's Variants table)

| SwiftUI / AppKit | React `<Toggle variant="checkbox">` | Notes |
|---|---|---|
| `.toggleStyle(.checkbox)` (`CheckboxToggleStyle`) | `variant: "checkbox"` | Third value on the existing `variant` axis; style-protocol name is the value (charter §6). macOS-family style, no iOS render. |
| `isOn: Binding<Bool>` | `checked` (controlled) / `defaultChecked` (seed) + `onChange(next: boolean)` | Same controlled triad as `"switch"`/`"button"` (ADR-0015). |
| `Toggle(_:isOn:) { label }` | `children` | Trailing visible label (icon, text, or icon+text), routed through `TextLabel`/`Text` (ADR-0028) — same as `"button"` variant. |
| `.tint(_:)` | `tint` | `LiquidColor` palette; HIG checkbox default is the app **accent (system blue)**, diverging from the switch's green default (open question on whether the variant auto-overrides). |
| `.controlSize(_:)` | `size: ToggleSize` (`"small" \| "regular"`) | Shares Toggle's narrowed axis; `mini`/`large`/`xlarge` excluded (ADR-0018). |
| `.disabled(_:)` | `disabled` | Native `disabled` + `data-disabled`, no `aria-disabled` (Shape N). |
| label-view modifiers | `labelProps` (`Pick<TextProps, …>`) | Per-instance typography for string/number children (ADR-0028). |
| `NSButton.allowsMixedState` / `NSControl.StateValue.mixed` (AppKit) | `indeterminate?: boolean` (or `checked="mixed"`) → `aria-checked="mixed"` + dash glyph | **Web-only extension**, no SwiftUI `Toggle` equivalent; display overlay, value stays boolean (§8). |
| `.accessibilityLabel(_:)` | `aria-label` / `aria-labelledby` | Required when the visible label is icon-only/absent. |

---

## Open questions for the human

1. **Tint default:** should `variant="checkbox"` auto-override Toggle's
   `tint="green"` switch default down to `tint="accent"` (system blue, HIG
   checkbox colour), or require the caller to set it explicitly? Auto-override
   is more HIG-faithful but makes `tint`'s default variant-dependent.
2. **Enter key:** keep Toggle's cross-variant `Enter`-toggles behaviour for
   consistency, or drop `Enter` for `variant="checkbox"` to match the APG
   checkbox letter (Space-only)?
3. **Tri-state API surface:** ship `indeterminate?: boolean`, accept
   `checked="mixed"`, or defer mixed entirely to a later ticket? If shipped,
   confirm activation of a mixed box commits `onChange(true)` (APG default)
   vs `onChange(false)`.
4. **`mini` size:** the macOS checkbox is smaller than a switch — should the
   variant widen `ToggleSize` to include `"mini"`, or hold the two-value
   `"small" | "regular"` axis for cross-variant consistency (current
   recommendation: hold)?
5. **No render oracle:** `.checkbox` has no simulator frame (macOS-only,
   absent from the iOS demo-app). Confirm design-driven authoring against HIG
   is acceptable here (DatePicker LQ-738 precedent), and that box geometry /
   motion timing land as inferences pending the visual-review pass rather than
   measured-render parity.
6. **Box radius token:** confirm the small-square radius step
   (`--lq-radius-*`, not pill) once the token audit picks the value — flagged
   so no raw value is inlined.
