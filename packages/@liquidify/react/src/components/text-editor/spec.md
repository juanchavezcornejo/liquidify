# TextEditor

A standalone, always-multiline long-form text-entry control rendering Apple's
Liquid Glass material via the glass engine, with SwiftUI-grade fidelity across
iOS 26, iPadOS 26, and macOS 26. The web analogue of SwiftUI `TextEditor`.

> **Resolved — orchestrator autonomous sign-off (2026-07-16, Phase-5 build run).**
> The six open design questions (placeholder, height/sizing API, the 18pt radius
> token, tint surface, disabled dimming, and the TextField component boundary)
> are resolved below per the standing Phase-5 resolution rule: iOS-faithful-first
> (the sim render wins over macOS HIG idiom — ADR-0014, ADR-0027), library-
> consistency-second. Each former **[OPEN Qn]** marker is replaced by its
> **[RESOLVED Qn]** decision inline; the original question text is kept in *Out
> of scope* for provenance. `spec.lock` is written with this resolution.
>
> **Amended — TextField/TextEditor boundary refactor.** **Q2 (height API) is
> SUPERSEDED**: the fixed `rows` count is replaced by TextField's `sizing` +
> `minLines` / `maxLines` vocabulary, so the library's two text surfaces share one height
> contract rather than two that can drift. **Q6 is closed affirmatively**: the
> shared-internals extraction happened (`src/shared/text-surface.ts`,
> `row-bounds.ts`, `use-row-bounds.ts`). A new web-only `resizable` axis is
> added. A character counter was considered and **rejected** — see *Out of
> scope*. The component boundary itself is unchanged: TextEditor remains a
> standalone document region, TextField keeps its `multiline` growing-field
> branch.

## Purpose

A user-editable control for entering freeform **multi-paragraph** text — the
canonical glass long-form editor.

**Boundary vs TextField.** `<TextField multiline>` is a *growing form field* —
a field in a form that happens to accept more than one line (SwiftUI
`TextField(_:text:axis: .vertical)`), keeping the variant family, the leading
icon, the clear affordance, and the field track geometry. `<TextEditor>` is a
*document region* — a dedicated long-form editing surface (SwiftUI's separate
`TextEditor` view) at the larger `--lq-radius-18` panel radius, with no variant
family, no icon or clear slot, and no masking. The two share the `sizing` /
`minLines` / `maxLines` height vocabulary and the internal glass text-surface machinery,
but neither is a style or a mode of the other: SwiftUI ships them as two views,
and so does this library.

The editor is **always** multiline: it renders a native `<textarea>` inside a
`GlassPrimitive material="regular"` shell and commits to the long-form surface
as its only presentation. It carries **no** style-variant family, **no** `secure`
/ `pattern` masking, and **no** single-line branch — the surface SwiftUI ships as
a distinct `TextEditor` view, not a `TextField` style.

The signature material behaviour is the glass shell itself: the editable surface
*is* the glass element (the affordance surface rides the shell, not a thumb),
inherited from the TextField foundation. The panel is drawn at a larger corner
radius than the TextField field — the demo uses `.rect(cornerRadius: 18)`,
visibly rounder than TextField's `--lq-radius-md` (**[RESOLVED Q3]** — new
semantic token `--lq-radius-18` (1.125rem), added to `@liquidify/tokens` in the
implementation phase per the tokens-addition exception).

The SwiftUI analogue is `TextEditor(text:)` (verbatim demo:
`TextEditor(text: $text)` with `.scrollContentBackground(.hidden)`,
`.padding(10)`, `.glassEffect(in: .rect(cornerRadius: 18))`, one instance
`.disabled(true)`). Per Phase-5 audit decision 16.3, `TextEditor` is a
**standalone component built on the TextField foundation** — it reuses the
foundation's string-bearing controlled triad and disabled mechanics but is its
own component with its own, smaller, purpose-built prop surface.

## Anatomy

DOM root is a wrapper `<div data-component="text-editor">` that carries the
`data-state`, `data-disabled`, (the tint axis is adopted, **[RESOLVED Q4]**)
`data-tint`, `data-sizing`, and `data-resizable` attribute axes. It also carries
the runtime `--lq-text-editor-rows-min` / `-max` custom properties serialized on the initial server markup and updated by React from
`minLines` / `maxLines`. It is not interactive itself; it provides the styling container
and glass surface for the editor shell. **The public `ref` never targets the
wrapper** — see below.

**Shared internals (**[RESOLVED Q6]** — the extraction happened).** TextEditor
and TextField are two components over one non-DOM foundation in `src/shared/`:
`text-surface.ts` (`TextSurfaceProps` + the `useTextSurface` machine — the
controlled triad, the generated-id fallback, the `aria-invalid` precedence
rule, the disabled/read-only hard suppression, the native attribute bag, and
the merged ref), `row-bounds.ts` (`row bounds` + `normalizeRowBounds`), and
`use-row-bounds.ts` (the row custom-property writer). Each component keeps
full ownership of its own JSX — wrapper class, `data-*` axes, glass shell, and
slots — because the two DOM trees genuinely differ; a shared *component* would
have had to render both from configuration. There is no import between the two
component directories (`no_circular_imports`).

Inside the root, two children:

1. **Editor shell** — a `GlassPrimitive material="regular"` that wraps the
   native `<textarea>`. The shell is the glass surface for this component (the
   affordance surface is the entire editable region, not a thumb). It carries
   the fill, the hairline border, and the larger corner radius. The demo's
   `.scrollContentBackground(.hidden)` maps to the `<textarea>` background being
   transparent so the glass shell shows through — the engine shell owns the
   background, not the native element.
2. **Native textarea** — `<textarea>` (always; there is no `<input>` path). The
   native element provides built-in IME, selection, caret, scrolling, and
   platform keyboard handling. It carries the resolved `value` / `defaultValue`,
   `disabled`, and the accessible name via `aria-label` / `aria-labelledby`. The
   native element is focusable; the wrapper is not.

**Ref target (cross-component API charter §4; audit §16 "ref forwarded to a
documented semantic root"):** the public `ref` attaches to this native element —
`Ref<HTMLTextAreaElement>` — the primary native interactive element, never the
wrapper `<div>`. `TextEditorProps` types its `ref` to the concrete
`HTMLTextAreaElement` (there is a single element type, so no per-branch narrowing
is needed, unlike TextField's union). No public `rootRef` is added; the wrapper
stays reachable via `.lq-text-editor` / `[data-component="text-editor"]` for
styling only.

**Children role:** `none` (native textarea) — TextEditor renders no `children`;
its content is the native element's `value`.

**Composition note (audit §16 overlay rule):** TextEditor is **not** an
overlay-family component (no popover/dialog/menu/tooltip surface) — it renders no
portal and composes over no `Popup`/`Overlay` primitive. It is a plain in-flow
editing region; the overlay-composition mandate does not apply.

Storybook page — locked **StorySections** from `STORY_SECTION_VOCAB`:

| StorySection      | Shows                                                                 |
|-------------------|-----------------------------------------------------------------------|
| States & Content  | enabled (editable) and disabled editors side by side, light + dark. Mirrors the demo's two `DemoSection`s (Editable, Disabled). |
| Tint palette      | (**[RESOLVED Q4]** — adopted) the caret/selection accent across all thirteen `LiquidColor` tints. |
| Controlled        | a live, controlled editor — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed character count. |
| Rows              | the three `sizing` modes over one shared `minLines` / `maxLines`, plus a `resizable="vertical"` editor. |

No `Styles` section — TextEditor has no variant family (see Variants). No `Sizes`
section — TextEditor is non-sizable (see Sizes); `Rows` is the height axis, which
is orthogonal to the `size` scale.

## Variants

**TextEditor has no variant family.** SwiftUI `TextEditor` exposes no
`.textEditorStyle` axis in the surface exercised, and the demo shows exactly one
treatment (rect regular glass). There is no `automatic` / `plain` / `rounded` /
`prominent` axis, no `data-variant` attribute, and no `variant` prop. The single
fixed presentation is a translucent regular-glass rounded-rect panel with a
hairline border.

`secure` and `multiline` are **not** props: an editor is never masked, and it is
always multiline (the presentation is not a capability toggle). `tint`
(**[RESOLVED Q4]** — adopted) is an orthogonal accent axis (caret + selection),
never a variant.

### SwiftUI → React prop map

`TextEditorProps` is a **single flat interface** (not a discriminated union —
there is no single-line branch to narrow against) extending
`TextSurfaceProps<HTMLTextAreaElement>` — the shared glass text-surface base
(**[RESOLVED Q6]**) that carries the value triad, the native form
passthroughs, and the a11y set — alongside `TintableControlProps` (ADR-0023),
which keeps `className` and the caret/selection `tint` axis one resolution hop
from the interface: **[RESOLVED Q4]**, TextEditor inherits TextField's `tint`
surface. Controlled mode is entered when
`value !== undefined` (audit §16). Every
inherited prop is truthfully consumed — no silently-discarded surface (audit §16;
charter P0.B6 truthful-base rule): `asChild` is **not** inherited, because the
editor is a fixed shell+textarea structure onto which merging an arbitrary child
is not meaningful (ADR-0016).

| SwiftUI `TextEditor` | React `<TextEditor>` | Notes |
|----------------------|----------------------|-------|
| `TextEditor(text: Binding<String>)` | `value?: string` (controlled) / `defaultValue?: string` (uncontrolled seed) + `onChange?(next: string)` | String-bearing controlled triad (ADR-0015/0017), wired through the shared `useControllableState` machine exactly as TextField. The `Binding<String>` splits into the controlled/uncontrolled pair; `value !== undefined` selects controlled mode (audit §16). `defaultValue` is read once on mount, default `""`. `onChange` fires the next full string on every edit, in both modes, **never** while `disabled` or `readOnly` (hard-suppressed in the handler, not only via the native attribute — charter §3). |
| `.glassEffect(in: .rect(cornerRadius: 18))` | *(internal — fixed rect glass shell)* | Not a consumer prop. `GlassPrimitive material="regular"` shell at the 18pt-equivalent corner radius token (**[RESOLVED Q3]** — `--lq-radius-18`). `material` is not public (ControlProps, ADR-0023). |
| `.scrollContentBackground(.hidden)` | *(internal)* | The engine shell owns the background; the native `<textarea>` background is transparent so the glass shows through. Not a consumer prop. |
| `.frame(height:)` (demo layout: 160pt / 80pt) | `sizing?: TextEditorSizing` + `minLines?: number` + `maxLines?: number` (**[Q2 SUPERSEDED]**) | The demo pins a fixed height per section, and `sizing="fixed"` + `minLines={6}` can reproduce the pinned older presentation. By default the editor uses uncapped `relative` growth from the native textarea height. `minLines` sets native `<textarea rows>` and `maxLines` caps relative growth when supplied. Both values normalize independently; there are no implicit row bounds. **Not** mapped to `SIZE_SCALE`. |
| — (web-only) | `resizable?: TextEditorResizable` | No SwiftUI analogue: the axis is off by default (`"none"`). `"vertical"` exposes the native drag handle; the inline axis is never resizable. See ## Interaction for its interaction with `field-sizing`. |
| `.disabled(true)` | `disabled?: boolean` | Inherited from `ControlProps`; native `disabled` on the `<textarea>` (Shape N, charter §3). Removes from tab order and hard-suppresses `onChange` / `onFocus` / `onBlur`. |
| Accessible name (SwiftUI label) | `aria-label` / `aria-labelledby` | Required; the caller supplies it. Demo `DemoSection` captions are chrome, not real labels. |
| — (native form passthroughs) | `readOnly?`, `maxLength?`, `minLength?`, `autoComplete?`, `inputMode?`, `name?`, `id?`, `required?` | The same native `<textarea>` passthroughs TextField's multiline branch exposes; `readOnly` hard-suppresses `onChange`. `id` falls back to a generated stable id; if the caller supplies one it is used verbatim (audit §16 stable-id rule). |
| — (validation state) | `invalid?: boolean` + `aria-invalid?` precedence | Same contract as TextField: `invalid` is shorthand for `aria-invalid="true"`; an explicit `aria-invalid` (incl. `"grammar"` / `"spelling"` / `false`) always wins, via `ariaInvalid ?? (invalid \|\| undefined)`. `aria-describedby` / `aria-errormessage` forwarded verbatim. |
| — (low-level native) | `onFocus?(e)`, `onBlur?(e)` | `FocusEvent<HTMLTextAreaElement>`; never fire while `disabled` (charter §1 rule 2). |
| — (surface override) | `className?` | The overridable glass-surface class (ADR-0004/0016). |
| — (empty state) | `placeholder?: string` (**[RESOLVED Q1]** — adopted) | SwiftUI `TextEditor` has **no** native placeholder and the demo starts pre-filled; adopted for library consistency with TextField (library-consistency-second, no sim conflict — the demo simply never exercises an empty state). Renders through the native `<textarea>` `placeholder` attribute at the secondary-label token. |
| `.tint(_:)` (**not demoed**) | `tint?: LiquidTintValue` (**[RESOLVED Q4]** — adopted) | TextField exposes tint for caret / selection; the TextEditor demo never exercises it, but TextEditor mirrors TextField's tint surface (extends `TintableControlProps`, default `"blue"`). |

Native form reset silently restores the mount-time uncontrolled `defaultValue`
(or the empty string). Later seed-prop changes do not replace that reset seed.
A controlled value stays with its owner; `onReset` may update parent state.
Canceled reset leaves the current value intact. Reset does not emit `onChange`,
and pending reset work is canceled on unmount or native-element replacement.


Controlled-triad split: the single `Binding<String>` becomes the three-prop
`value` / `defaultValue` / `onChange` triad (ADR-0015). No secondary binding
(selection) is in scope — SwiftUI exposes none in this surface. Advanced SwiftUI
forms — `.textEditorStyle`, selection binding, `findNavigator`, `.lineSpacing`,
styled `prompt` — are out of scope for v1.

## States

`data-state` is **static** — always `"idle"`; the wrapper carries no runtime
state machine. Focus is conveyed entirely by native `:focus-visible` on the
inner `<textarea>` (matching the shipped TextField pattern, whose ring is driven
off `:focus-within` / `:focus-visible`, not an attribute swap). The in-sim render
shows **no** focus ring, border-colour change, or glass-intensity change on focus
— the only visible change is the caret itself
(`refs/sim/text-editor/light/editable--focused.png`); a `:focus-visible` ring is
nonetheless required for web/WCAG (see Accessibility) and is an inferred web
addition (ADR-0027).

| State      | Behaviour                                                                                     |
|------------|-----------------------------------------------------------------------------------------------|
| `idle`     | Editor shell at rest: translucent regular-glass fill + hairline border, larger corner radius. Caret hidden. `data-state="idle"` (static, always present). |
| `focused`  | Native `:focus-visible` ring on the `<textarea>`; caret visible and blinking (tinted by `tint` if adopted). Selection highlight tinted by `tint` if adopted. No `data-state` change — CSS-pseudo-class-driven only. |
| `disabled` | Editor non-interactive: no caret, no keyboard, no scroll edit; native `disabled` attribute removes it from tab order (Shape N, charter §3); `pointer-events: none`. `data-disabled`. **[RESOLVED Q5]** — no visible dim/desaturation step is applied (iOS-faithful-first: no enabled↔disabled difference was detectable in-sim); disabled is conveyed by non-interactivity + tab-order removal only. |

State transition matrix (complete):

| From / Event            | To         | Trigger                                                                 |
|-------------------------|------------|-------------------------------------------------------------------------|
| `idle` → `focused`      | `focused`  | User taps/clicks inside the editor or `Tab` advances focus to it.       |
| `focused` → `idle`      | `idle`     | User moves focus away (`Tab`, click elsewhere, or tapping a disabled sibling, which takes focus away without landing — `refs/sim/text-editor/dark/disabled--tap-no-focus.png`). |
| `idle` → `disabled`     | `disabled` | `disabled` prop set to `true` while the editor is idle.                 |
| `focused` → `disabled`  | `disabled` | `disabled` prop set to `true` while the editor is focused — focus is lost (native `disabled` blurs the element and removes it from the tab order). |
| `disabled` → `idle`     | `idle`     | `disabled` prop cleared; the editor becomes idle (not auto-focused).    |

The `focused` state is derived from native focus events on the `<textarea>`
(`:focus-visible`) — a CSS-only signal, not a `data-state` write. The `disabled`
state is derived from the `disabled` prop. State is not colour-only: the focus
ring is a visible geometric indicator (WCAG 2.2 SC 2.4.13); disabled is conveyed
by removal-from-tab-order and non-interactivity, not colour alone (ADR-0019).

## Sizes

**Not sizable.** `TextEditorProps extends TintableControlProps` (itself
`ControlProps`; **[RESOLVED Q4]**; ADR-0023) — never `SizedControlProps`.
There is **no `size` prop and no `TextEditorSize`
type**; the `size_sized_controls_only` checker is satisfied by construction
because the base never reaches `SizedControlProps`. The demo never varies control
size (no `SizeSweep` / `.controlSize(...)`), mirroring the TextField foundation —
Apple ships a single editor geometry.

The demo's `.frame(height: 160)` / `.frame(height: 80)` are **layout
conveniences, not `ControlSize` steps**, and must **not** be mapped to
`SIZE_SCALE` (`mini·small·regular·large·xlarge`). The editor's vertical extent is
governed by the separate `sizing` + `minLines` / `maxLines` height axis (**[Q2
SUPERSEDED]**), which is orthogonal to the size scale: rows are a content
measure, not a control-size step, which is exactly why the two must not be
conflated. `TextEditorProps` narrows the forwarded `ref` to
`Ref<HTMLTextAreaElement>` (charter §4) rather than the widened
`Ref<HTMLElement>` default. On coarse pointers the long-form region height
already clears the 44pt touch floor; where geometry could fall below it the hit
target clamps up to `--lq-hit-target-touch` (44pt) via `(pointer: coarse) and
(hover: none)`.

**No `labelProps`.** Per the cross-component API charter §2 rule 5, TextEditor is
a documented token-parity case: the native `<textarea>` cannot nest the internal
`Text` primitive, so there is no per-instance typography seam to route — the
editor renders on the same `body` type-ramp token trio as `<Text variant="body">`
(see the Tokens section's parity paragraph; ADR-0028).

## Interaction

- **controlled: yes.** String-bearing controlled triad (ADR-0015), wired through
  the shared `useControllableState` machine (audit §6.1): `value?: string`
  (controlled current text), `defaultValue?: string` (uncontrolled seed, read
  once on mount, default `""`), `onChange?(next: string)`. Controlled mode is
  entered when `value !== undefined` (audit §16); otherwise `defaultValue` seeds
  internal state — a later `defaultValue` change is ignored, and a parent-driven
  `value` change never calls `onChange`. `onChange` fires the next string on every
  edit (the SwiftUI `Binding<String>` write-back analogue), in both modes, and
  **never** while `disabled` or `readOnly` (hard-suppressed in the handler, not
  only via the native attribute — charter §3). The `controlled_props` checker is
  satisfied because the spec declares `controlled: yes` and the component exposes
  all three props.
- **Native form reset:** an uncanceled reset silently restores the mount-time
  uncontrolled seed, including while disabled or read-only. It emits no change,
  clear, or submit notification. Controlled values remain caller-owned: reset
  parent state in the form’s reset handler when the application wants to reset.
- **Native form-participation props:** `readOnly`, `maxLength`, `minLength`,
  `autoComplete`, `inputMode`, `name`, `id`, `required` on the `<textarea>`.
  `readOnly` keeps the editor focusable and its value submits with the enclosing
  form, but no edit is possible and `onChange` never fires.
- **No liquid-lens** — unlike Toggle/Slider there is no draggable thumb and no
  `useLiquidLens`. The editor grows no magnifier; the signature motion is caret +
  selection (engine-owned focus styling). Inherited from the TextField foundation.
- **Pointer / touch:** clicking or tapping inside the editor shell focuses the
  native `<textarea>` and places the caret at the tapped word boundary
  (`refs/sim/text-editor/light/editable--focused.png`, caret between "bends" and
  "and"). The native element handles all text-editing pointer events (selection,
  double-click word select, triple-click line/paragraph select, drag to select).
  Tapping a disabled editor does nothing — no caret, no keyboard — and removes
  focus from a previously-focused editor without landing in the disabled one
  (`refs/sim/text-editor/dark/disabled--tap-no-focus.png`).
- **Keyboard:** the native `<textarea>` provides all standard text-editing keys:
  character entry, `←`/`→`/`↑`/`↓`, `Home`/`End`, selection with `Shift`,
  `Cmd/Ctrl`+A/C/V/X, `Backspace`/`Delete`. **`Enter` inserts a newline** (the
  long-form editor default — it does **not** submit an enclosing form, unlike a
  single-line field). `Tab` moves focus **out** of the editor (a `<textarea>`
  does not trap `Tab`). No custom key handling is added by the component.
- **Scrolling / overflow (**[Q2 SUPERSEDED]**):** governed by `sizing`. Under
  `"fixed"` the region is pinned to `minLines` or the native height and
  content beyond it scrolls within the panel (native `<textarea>` scroll).
  Under `"relative"` (the default) the region grows without a cap unless
  `maxLines` is supplied, then scrolls at that bound. Under `"content"` it grows to fit
  every line, uncapped, and does not scroll. No scroll indicator or overflow
  affordance beyond the native one is drawn. Growth is implemented with
  `field-sizing: content`, which baselines at Chrome 123 / Safari 18.4 with no
  polyfill, so it sits behind an `@supports (field-sizing: content)` feature
  query; **below that floor the region falls back to `overflow-y: auto` and
  scrolls rather than clipping** — content is never put out of reach.
- **Resizing:** `resizable="vertical"` exposes the native drag handle on the
  `<textarea>`; `"none"` (the default) suppresses it, matching the authentic
  render. Two precedence facts are documented rather than silently enforced:
  where `field-sizing: content` is active (`sizing="relative"` / `"content"`
  above the browser floor) the UA's auto-sizing wins and the handle is inert or
  in tension with the `maxLines` cap; and a reader's drag writes an inline
  height that may exceed that cap. The handle is therefore most meaningful with
  `sizing="fixed"`. It is deliberately **not** gated on the sizing mode — a
  prop that silently no-ops under three of four values is a worse contract than
  a documented precedence rule.
- **Disabled:** the native `disabled` attribute removes the editor from the tab
  order; `pointer-events: none` on the wrapper; `onChange` / `onFocus` / `onBlur`
  are hard-suppressed in the component regardless of the native mechanic (Shape N,
  charter §3).
- **Motion:** the only animated elements are the caret blink (platform-native),
  the focus-ring transition, and (if adopted) a height transition. All respect
  `prefers-reduced-motion: reduce` (snap, no transition). The component does not
  use `useLiquidLens`. Caret appearance is instantaneous in-sim; no transition
  was capturable (ADR-0027).

## Accessibility

- **Role / element:** the native `<textarea>` carries the implicit ARIA
  `textbox` role with the multiline semantic conveyed by the element itself. No
  `role` override — using the native element is the WAI-ARIA APG-recommended path
  (Textbox pattern, multiline variant); the native element provides IME,
  selection, caret, scrolling, and platform keyboard behaviour a
  `div[role=textbox]` cannot replicate.
- **Required accessible name:** supply `aria-label` or `aria-labelledby` on the
  `<TextEditor>` component; the inner `<textarea>` inherits it. The demo's
  `DemoSection` captions are chrome, not real `<label>` elements.
- **Keyboard:** all standard text-editing keys are provided by the native element
  (see Interaction). `Enter` inserts a newline; `Tab` moves focus out (no trap);
  no custom key handling.
- **Focus order:** the editor is in natural DOM order; `Tab` reaches it when
  enabled. Disabled uses the native `disabled` attribute (removes from tab order),
  consistent with the native element contract.
- **Focus ring:** a `:focus-visible` ring per WCAG 2.2 SC 2.4.13 — a 2px halo of
  `--lq-color-bg-primary` immediately around the shell, then a 2px ring of
  `--lq-color-accent` (following the `tint` axis if adopted) outside it. Inferred
  — no focus frame was capturable from the sim (ADR-0027); inherits TextField's
  inner-halo + accent-ring treatment.
- **Color-only** (ADR-0019): disabled and content are conveyed by
  non-interactivity / text-opacity change, not colour alone; tint (if adopted)
  affects caret/selection only (decorative at rest). Satisfied by construction.
- **Contrast:** content primary-label vs background follows Apple HIG label
  pairings (`--lq-color-label-primary` / `--lq-color-bg-primary`); per ADR-0005
  the e2e axe gate (`runAxeWithHigPolicy`) downgrades `color-contrast` to a
  warning, never a failure.
- **`aria-invalid` precedence contract:** `invalid?: boolean` sets
  `aria-invalid="true"` on the `<textarea>` as a shorthand, but an explicit
  `aria-invalid` on the same `<TextEditor>` always wins — including `"grammar"` /
  `"spelling"` / explicit `false` — via `ariaInvalid ?? (invalid || undefined)`.
  `aria-describedby` / `aria-errormessage` are forwarded verbatim to the native
  element for error-message association; the caller owns the referenced element's
  content and lifecycle.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
`px`/`em`/`pt`/`cm`/`mm`/`pc`/`in` or colour literals anywhere in component
source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute selectors in
component CSS, not inline `style` (only `--lq-*` custom-prop writes via the
`GlassPrimitive` engine surface are permitted inline). Tokens are inherited from
the TextField foundation except the corner radius (which differs).

- **`--lq-text-editor-pad`** — the one padding token feeding both axes
  (ADR-0026); sets `padding-inline` and `padding-block` of the glass shell,
  `padding_symmetry`-ready. Composed from `--lq-space-*`. The demo's
  `.padding(10)` is its reference value.
- **Editor shell fill:** translucent adaptive fill that inverts light ↔ dark —
  soft off-white translucent in light, dark charcoal translucent in dark
  (`refs/sim/text-editor/light/editable--default.png`,
  `.../dark/editable--default.png`). Token:
  `light-dark(var(--lq-color-fill-primary-light), var(--lq-color-fill-primary-dark))`.
- **Editor shell border:** hairline separator in both schemes (a thin section
  outline is visible around each panel). Token: `--lq-color-separator`.
- **Editor corner radius (differs from TextField):** the demo's
  `.rect(cornerRadius: 18)` is visibly rounder than TextField's `--lq-radius-md`.
  **[RESOLVED Q3]** — a new semantic radius token `--lq-radius-18` (1.125rem) is
  added to `@liquidify/tokens` (implementation phase, additions-only exception);
  **never** inline `18px` (ADR-0003).
- **Editor glass material:** `GlassPrimitive material="regular"` — the shell
  reads the regular Liquid Glass material (frosted·regular·clear → regular),
  the same material token as the TextField shell; `material` is NOT a consumer
  prop (TextEditor extends `TintableControlProps`, ADR-0023).
- **Content typography (Text `body` parity, ADR-0028):** the native `<textarea>`
  cannot nest the `Text` primitive, so it renders on the **same `body` type-ramp
  token trio** as `<Text variant="body">` — `--lq-font-size-body` /
  `--lq-line-height-body` / `--lq-letter-spacing-body` (over
  `--lq-font-family-sans`). A `LiquidTokenProvider` override of those tokens flows
  into the editor exactly as it flows into any `Text` body label.
- **Content text:** primary label token —
  `light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))`.
  Near-black in light, white/near-white in dark — automatic contrast, no explicit
  tint (`refs/sim/text-editor/dark/editable--default.png`).
- **Placeholder text (**[RESOLVED Q1]** — adopted):** secondary label token —
  `light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))`.
  Muted secondary gray, lighter than entered content.
- **Caret / selection tint (**[RESOLVED Q4]** — adopted; default = system
  blue):**
  `light-dark(var(--lq-color-system-blue-default-light), var(--lq-color-system-blue-default-dark))`.
  The `tint` prop overrides via `data-tint` (matching the TextField/Toggle/Slider
  `data-tint` axis) across all thirteen `LiquidColor` system colours, targeting
  `caret-color` and `::selection` background only. The shell fill/border are
  tint-independent. Default `tint` is `"blue"`.
- **Disabled (**[RESOLVED Q5]** — no dim step):** no reduced opacity/saturation
  step is applied on `[data-disabled]` (iOS-faithful-first: no enabled↔disabled
  difference detectable in-sim); disabled remains visually identical to enabled
  and is conveyed by non-interactivity + tab-order removal only.
- **Geometry:** `--lq-text-editor-pad` (both axes, ADR-0026),
  `--lq-hit-target-touch` (44pt coarse-pointer clamp), and the resolved
  `--lq-radius-18` corner-radius token (**[RESOLVED Q3]**). One row is
  `--lq-font-size-body × --lq-line-height-body`, so the region's height follows
  the body type ramp and a `LiquidTokenProvider` override moves it.
- **Row bounds — `--lq-text-editor-rows-min` / `--lq-text-editor-rows-max`:**
  the sanitised `minLines` / `maxLines` bounds, written onto the wrapper as custom
  properties at render time. These are the one documented ADR-0003 carve-out
  in this component: they are **runtime row counts read from props, not design
  tokens**, so they cannot live in `styles.css`. The narrowly scoped JSX `style` literal serializes them for the first server
  paint; React updates or removes them as props change. CSS resolves the actual
  `min-height` / `max-height` from them. Mirrors TextField's
  `--lq-text-field-rows-*` pair through the same normalized server-rendered custom-property contract.
- **Focus ring:** `--lq-color-bg-primary` (inner halo) + `--lq-color-accent`
  (outer ring, follows `tint`).
- **Motion:** `--lq-duration-*` / `--lq-easing-*` for the focus-ring transition
  and any height transition. No lens custom props (`--lq-lens-*`) — TextEditor
  does not use the lens engine.

There is no four-layer glass surface referenced directly from the component; the
glass material is owned by the engine through `GlassPrimitive`. TextEditor never
references `--lq-glass-*` tokens directly. The 18pt radius gap (**[RESOLVED
Q3]**) is closed by adding `--lq-radius-18` to `@liquidify/tokens` —
never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt touch
clamp and the iOS system-blue caret default are the iOS overrides; both light and
dark schemes are required). The reference is the iPhone 17 Pro (iOS 26.5)
demo-app (ADR-0027).

**iOS / iPadOS (HIG: Text Views — iOS/iPadOS):** the editor shell uses the
adaptive translucent fill (soft off-white light / dark charcoal dark) with a
hairline separator border and the larger (18pt-equivalent) corner radius. Touch
hit target clamps to 44pt via `--lq-hit-target-touch`. `Enter` inserts a newline;
content scrolls within the fixed region.

**macOS (HIG: Text Views — macOS):** the editor shell uses the same token set;
the macOS system renders the caret, selection, and focus ring using platform
conventions. No 44pt clamp is applied on fine-pointer (mouse) platforms.

The column headers below are **viewport breakpoints** (Tailwind names —
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (TextEditor
has none). The component renders at its single fixed geometry inside each
viewport; the matrix asserts every (platform, viewport) cell is visited by the
e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default editable editor (idle, light +
dark) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and (if adopted) tint parametrisation are a v0.1
follow-up (LQ-tbd), consistent with TextField, Toggle, and Slider.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   editable editor (idle, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤
   0.005. Full (platform × tint) matrix coverage is the v0.1 follow-up (LQ-tbd),
   not required for this gate.
4. The rendered element is **always** `<textarea>` — there is no `<input>` path,
   no `multiline` discriminant, no `secure` / `pattern`, and no `variant`
   family. The component exposes no `size` prop and **no `rows` prop** (height
   is `sizing` + `minLines` / `maxLines`); it does expose `resizable`.
5. Every `field-sizing: content` declaration in `styles.css` sits inside an
   `@supports (field-sizing: content)` block, and the unguarded base rules keep
   `overflow-y: auto` so the region scrolls rather than clipping below the
   browser floor (asserted over the whole stylesheet by
   `src/styles-field-sizing.test.ts`, not merely ahead of the first block).
6. The mutation probe inserted in step 05 was confirmed red before being removed;
   `Mutation-Probe:` trailer present on the test commit. The probe is the
   `sizing = "relative"` default arg — flipping it to `"fixed"` turns the
   `data-sizing` default assertion red.
7. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an ADR
   pointer.
8. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, `padding_symmetry.py`,
   `component_api.py`, `public_prop_consumption.py`, and `mutation_probe.py` all
   green (TextEditor extends `ControlProps` / `TintableControlProps`, declares no
   `material`/`perf`/`size`, exposes the string-bearing controlled triad, reaches
   a concrete `Ref<HTMLTextAreaElement>`, and silently discards no inherited
   prop).
9. Phase 5 migration gates: the controlled-matrix suite
   (`describeControlledStateContract<string>`, wired to
   `value`/`defaultValue`/`onChange` with controlled entered on
   `value !== undefined`), the callback-truth suite (one `onChange` per edit,
   semantic string payload, never while `disabled`/`readOnly`), and the
   ref-truthfulness suite (`ref` resolves to the concrete `<textarea>`, a callback
   ref nulls on unmount, `ref.current.focus()` focuses the editor, and `<form>`
   participation works via `FormData`) all pass.
10. **Sign-off recorded** (orchestrator autonomous resolution, 2026-07-16) and
   all six open questions resolved before the spec is locked (`spec.lock`
   written and git-tracked with the test-suite commit).

## Out of scope

- **Style-variant family** — SwiftUI `TextEditor` ships no `.textEditorStyle`
  axis in the exercised surface; there is no `variant` prop, no `data-variant`,
  and no `automatic`/`plain`/`rounded`/`prominent`. Deferred entirely.
- **`secure` / `pattern`** — long-form editors are never masked; no masking or
  single-line native-validation `pattern` surface.
- **Single-line branch / `multiline` discriminant** — the editor is always
  `<textarea>`; no discriminated union, no `<input>` path.
- **`size` axis** — TextEditor extends `TintableControlProps` (**[RESOLVED
  Q4]**), never `SizedControlProps` (ADR-0023). The 160pt/80pt demo frame
  heights are layout conveniences, not `ControlSize` steps.
- **Character counter** — rejected. A visible "n / max" readout is a composed
  *form* pattern, not a control primitive: it needs label copy, i18n
  pluralisation, an aria-live politeness policy, and an at-limit colour step
  that would fight `contrast_color_only` (ADR-0019) — none of which a text
  region can decide on its consumer's behalf. `maxLength` remains a native
  passthrough and the counter ships as a Storybook composition example, so a
  consumer who wants one composes `TextEditor` + `Text` and owns the wording.
- **Horizontal / `both` resize** — `resizable` exposes the block axis only. A
  region that can be dragged wider breaks the enclosing layout's inline axis,
  which is never the consumer's intent in a form.
- **Auto-grow below the browser floor** — growth is `field-sizing: content`,
  guarded by `@supports`. Below Chrome 123 / Safari 18.4 the region scrolls at
  `minLines` instead; no JS measurement fallback is shipped (it would put
  a resize observer on every editor to buy a shrinking down-level case).
- **Selection binding / `findNavigator` / `.lineSpacing` / styled `prompt`** — no
  SwiftUI driver in the exercised surface; deferred.
- **`useLiquidLens`** — TextEditor has no draggable thumb; the lens engine is not
  used. No press-grows-into-magnifier gesture.
- **GPU shader passes** — CSS/SVG only (ADR-0011); no shader.
- **`asChild` / Slot composition** — the editor is a fixed shell+textarea
  structure; merging onto an arbitrary child is not meaningful (ADR-0016). Not on
  the public surface: no base silently discards an inherited `asChild` (P0.B6
  truthful-base rule; audit §16 no-silently-discarded-props).
- **`div[role=textbox]`** — rejected in favour of the native `<textarea>` for IME,
  selection, caret, scrolling, and platform keyboard fidelity.
- **Overlay/portal composition** — TextEditor is a plain in-flow region, not an
  overlay-family component; the audit §16 Popup/Overlay-composition mandate does
  not apply (no bespoke portal is introduced because none is needed).

### Resolved design questions (orchestrator autonomous sign-off, 2026-07-16)

Resolution rule applied throughout (Phase-5 build run): iOS-faithful-first (the
sim render wins over macOS HIG idiom — ADR-0014, ADR-0027), library-consistency-
second.

1. **[RESOLVED Q1] Placeholder / empty state.** SwiftUI `TextEditor` has no
   native placeholder; the demo starts pre-filled. **Adopted** a `placeholder`
   prop for library consistency with TextField — the demo's silence on the
   empty state is not a sim conflict, only an untested case.
2. **[Q2 SUPERSEDED] Height / sizing API.** *Original resolution (a):* an
   explicit fixed `rows?: number` (`@defaultValue 6`), no auto-grow, no reuse of
   TextField's surface — kept separate per Q6's standalone-component reading.
   *Current contract:* the region adopts `sizing?: TextEditorSizing` +
   `minLines?: number` + `maxLines?: number`, defaulting to uncapped relative
   growth from the native textarea height. The older pinned demo can be
   reproduced with `sizing="fixed"` and `minLines={6}`. Both text surfaces
   normalize optional bounds through `src/shared/row-bounds.ts`.
3. **[RESOLVED Q3] 18pt corner-radius token.** `.rect(cornerRadius: 18)` is
   rounder than TextField's `--lq-radius-md`; the scale is `10/14/20/22` with
   no exact `18`. **Adopted**: add a new semantic token `--lq-radius-18`
   (1.125rem) to `@liquidify/tokens` in the implementation phase (tokens-
   addition exception); never inline `18px`.
4. **[RESOLVED Q4] Tint surface.** **Adopted**: TextEditor inherits TextField's
   caret/selection `tint` axis (extends `TintableControlProps`, default
   `"blue"`) — per explicit orchestrator direction for this component.
5. **[RESOLVED Q5] Disabled dimming.** No visible enabled↔disabled
   material/opacity difference in-sim. **Adopted**: no disabled-dim token step
   is applied; disabled is conveyed by non-interactivity + tab-order removal
   only (iOS-faithful-first — matches the sim exactly).
6. **[RESOLVED Q6 — closed affirmatively] Component boundary vs TextField.**
   **Adopted**: TextEditor is a standalone public component (per audit §16.3);
   it MAY share TextField's internals via a `src/shared/` extraction if the
   implementation phase finds material duplication (shared-subcomponent
   convention — no back-import from `components/text-field` to
   `components/text-editor` or vice versa, `no_circular_imports`). TextField's
   `multiline` branch stays as it is — no deprecation, no coexistence changes.
   *Closed:* the duplication was material (the whole value triad, a11y set,
   native attribute bag, `aria-invalid` precedence rule, and ref wiring), so
   the extraction happened — `src/shared/text-surface.ts`, `row-bounds.ts`,
   `use-row-bounds.ts`. It is a hook plus pure modules, **not** a shared
   component: the two DOM trees differ in root class, `data-*` axes, shell CSS,
   and children topology, so a shared renderer would have had to rebuild both
   from configuration. Neither component directory imports the other.
7. **[NEW — rejected] Character counter.** Considered alongside the height
   work and **rejected**: a counter is a composed form pattern, not a control
   primitive (label copy, i18n plurals, aria-live politeness, an at-limit
   colour step that fights ADR-0019). `maxLength` stays a native passthrough;
   the counter ships as a Storybook composition example. See *Out of scope*.
8. **[NEW — adopted] `resizable`.** A web-native affordance with no SwiftUI
   analogue. Adopted as `"none" | "vertical"`, defaulting to `"none"` so an
   undecorated editor renders exactly what the sim shows, with the
   `field-sizing` precedence documented in ## Interaction rather than enforced
   by gating the prop on `sizing`.

---

**Spec status:** LOCKED · author: spec-writer, resolved by orchestrator ·
2026-07-16 · LQ-audit-phase-5; amended by the TextField/TextEditor boundary
refactor (Q2 superseded, Q6 closed, `resizable` adopted, counter rejected).
All open questions resolved per the Phase-5 autonomous-run resolution rule;
`spec.lock` re-signed with the amendment.
