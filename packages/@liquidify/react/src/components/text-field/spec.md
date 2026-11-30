# TextField

A single-line or multiline text-input control rendering Apple's Liquid Glass
material via the glass engine, with SwiftUI-grade fidelity across iOS 26,
iPadOS 26, and macOS 26. The web analogue of SwiftUI `TextField` /
`SecureField` with `.textFieldStyle(.roundedBorder)`.

## Purpose

A user-editable control for entering freeform text — the canonical glass input
field. The `rounded` (`.roundedBorder`) and `prominent` (library-extension)
variants draw the glass shell — a translucent refractive rounded-rect (rounded)
or full-pill hero field (prominent) with a thin hairline border; `automatic` and
`plain` render borderless (placeholder text only). The
signature material behaviour is the glass shell itself: the editable surface is
the glass element — unlike Toggle/Slider where glass rides the moving thumb,
a text field's glass rides the field shell (the affordance surface). Tint
governs the caret and selection highlight only; the resting shell is
tint-independent.

The SwiftUI analogue is `TextField(_:text:)` / `SecureField(_:text:)` with
`.textFieldStyle(.automatic | .plain | .roundedBorder)`.

TextField is also the catalog's **search field**: a leading `icon` slot, an
in-field `clearable` button, `type="search"`, and the `onSubmit` / Escape-clear
keyboard contract compose the `.searchable(text:prompt:)` affordance without a
second component. SwiftUI has no `SearchField` view — search is a modifier on a
container, and its field is `UISearchTextField` / `NSSearchField` — so the
library ships one field with a search-shaped surface rather than a parallel
control with a duplicate value/disabled/readOnly/a11y contract. Scope bars and
the outer cancel button are not part of that surface (see Out of scope).

**TextField `multiline` vs TextEditor.** Use `<TextField multiline>` for a
*growing form field* — a field in a form that happens to accept more than one
line (SwiftUI `TextField(_:text:axis: .vertical)`). It keeps everything that
makes a field a field: the variant family, the leading `icon`, the `clearable`
affordance, and the field track geometry; it simply grows within its
`minLines` / `maxLines` range instead of scrolling one row. Use `<TextEditor>` for a
*document region* — a dedicated long-form editing surface (SwiftUI's separate
`TextEditor` view): no variant family, no icon or clear slot, no `secure`, the
larger `--lq-radius-18` panel, and an optional user resize handle. The two
share the `sizing` / `minLines` / `maxLines` height vocabulary and the internal glass
text-surface machinery (`src/shared/text-surface.ts`), but neither is a style
or a mode of the other — SwiftUI ships them as two views, and so does this
library.

## Anatomy

DOM root is a wrapper `<div data-component="text-field">` that carries the
`data-variant`, `data-distribution`, `data-sizing` (multiline only),
`data-disabled`, `data-multiline`, `data-has-icon`, `data-clearable`, and
`data-tint` attribute axes. It is not
interactive itself; it provides the styling container and glass surface for the
field shell. **The public `ref` never targets the wrapper** — see below.

Inside the root, the field shell and up to three children of its own:

1. **Field shell** — a `GlassPrimitive material="regular"` that wraps the
   native input element. The shell is the glass surface for this component
   (the "moving/affordance element" is the entire editable area, not a thumb).
   It carries the border, fill, and corner radius. For `variant="automatic"`
   or `variant="plain"` the shell draws no border/fill (borderless treatment).
   It lays its children out as a row: leading icon, input, trailing clear.
2. **Leading icon** (optional) — a `<span class="lq-text-field-icon"
   aria-hidden="true">` holding the `icon` node, rendered before the native
   element when `icon` is supplied. Purely decorative (the SwiftUI `Label`
   `systemImage:` convention used across the catalog — see `Label`,
   `EmptyState`): it is never the accessible name and never focusable, so a
   magnifying-glass glyph carries no AT weight. On the multiline branch it
   aligns to the first text row, not the box's vertical centre.
3. **Native input** — `<input>` (single-line) or `<textarea>` (when
   `multiline={true}`). The single-line element's `type` is `password` when
   `secure={true}`, else the `type` prop (default `"text"`; `"search"` for a
   search field). The
   native element provides built-in IME, selection, caret, and platform
   keyboard handling. It carries the `placeholder`, the resolved `value` /
   `defaultValue`, `disabled`, and the accessible name via `aria-label` /
   `aria-labelledby`. The native element is focusable; the wrapper is not.
4. **Trailing clear button** (optional) — a `<button type="button"
   class="lq-text-field-clear">` rendered after the native element when
   `clearable={true}` **and** the resolved value is non-empty **and** the field
   is neither `disabled` nor `readOnly`. It renders the `xmark.circle.fill`
   shape: a filled disc in the field's own ink with the `×` masked out of it, so
   the glass reads through the stroke. Its accessible name is `clearLabel`
   (required when `clearable` is true); the SVG is `aria-hidden`. Pressing it sets
   the value to `""`, fires `onChange("")` then `onClear()`, and returns focus
   to the native element. The browser's own `<input type="search">` cancel
   button is suppressed (`::-webkit-search-cancel-button { appearance: none }`)
   so the affordance is never doubled.

**Ref target (cross-component API charter §4 — the one *runtime* retarget in
the catalog):** the public `ref` attaches to this native element — `Ref<
HTMLInputElement>` on the single-line branch, `Ref<HTMLTextAreaElement>` on
the multiline branch — the primary native interactive element, never the
wrapper `<div>`. `TextFieldProps` is therefore a discriminated union
(`TextFieldSingleLineProps | TextFieldMultilineProps`, discriminant
`multiline`) so the ref type narrows with the branch instead of widening to a
common ancestor. No public `rootRef` is added: no concrete need for a second
handle to the wrapper survived charter review; the wrapper stays reachable via
`.lq-text-field` / `[data-component="text-field"]` for styling only.

**Children role:** `none` (native input) — TextField renders no `children`;
its content is the native element's `value` / `placeholder`.

Storybook page — locked **StorySections** from `STORY_SECTION_VOCAB`:

| StorySection     | Shows                                                                       |
|------------------|----------------------------------------------------------------------------|
| Styles           | `automatic`, `plain`, `rounded`, and `prominent` variants, light + dark.   |
| Content          | single-line, secure (masked dots), multiline, and the composed search field (`icon` + `clearable` + `type="search"`), light + dark. |
| Layout           | `distribution` (`fill` vs `fit`) and multiline `sizing` (`fixed`/`relative`/`content`). |
| States & Content | enabled and disabled fields, and the clear button's empty/non-empty visibility, light + dark. |
| Tint palette     | the caret/selection accent across all thirteen `LiquidColor` tints.        |
| Controlled       | a live, controlled field — `value` + `onChange` round-trip through parent `useState`, caption mirrors the committed text. |

No `Sizes` section — TextField is non-sizable (see Sizes).

## Variants

`variant?: "automatic" | "plain" | "rounded" | "prominent"`, default
`"rounded"`. Resolved via the `data-variant` attribute selector in CSS (the
SwiftUI `.textFieldStyle` family, mapped to one prop; `prominent` is a library
extension — see below). The orthogonal `tint` axis recolours the caret and
selection; it is not a variant. `secure` and `multiline` are orthogonal
capability props, not variants.

| Variant      | SwiftUI Analogue                | Behaviour                                                                           |
|--------------|---------------------------------|-------------------------------------------------------------------------------------|
| `automatic`  | `.textFieldStyle(.automatic)`   | Borderless: no fill, no border — placeholder text only. In iOS 26 `.automatic` resolves to the plain/borderless treatment. |
| `plain`      | `.textFieldStyle(.plain)`       | Borderless: identical to `automatic` in the reference build (no fill, no border).  |
| `rounded`    | `.textFieldStyle(.roundedBorder)` | Translucent-glass rounded-rect: translucent-fill with a hairline border and continuous corners (less than a full capsule radius). |
| `prominent`  | — (library extension)           | Full-pill glassy "main field", for the one or two hero / main fields per screen — translucent glass, full-capsule shape. **No exact `.textFieldStyle` source**; an emphasis treatment beyond the SwiftUI surface. |

`rounded` and `prominent` draw a glass shell; `automatic` and `plain` are
borderless. `automatic` and `plain` are kept as named variants (per the
reference's three-row Styles section) even though they render identically in
iOS 26 — the names are part of the SwiftUI surface contract. `prominent` is a
deliberate library extension (no SwiftUI `.textFieldStyle(.prominent)` exists);
reserve it for hero fields.

### SwiftUI → React prop map

`TextFieldProps` is a discriminated union — `TextFieldSingleLineProps |
TextFieldMultilineProps` on the `multiline` discriminant (charter §6 rule 2: a
behavioural mode is a union, never a `variant` value). `secure` / `pattern`
live on the single-line branch only; `sizing` / `minLines` / `maxLines` live on the
multiline branch only — the earlier flat interface silently accepted and
ignored the wrong-branch combination (audit §6.6 P1.6); now it is a type
error. `ref` narrows per branch (see Anatomy). `asChild` is not on the public
surface — the field is a fixed shell+input structure (ADR-0016; charter
P0.B6 truthful-base rule): a base that silently discarded it is no longer
inherited.

| SwiftUI `TextField` / `SecureField` | React `<TextField>` | Notes |
|-------------------------------------|---------------------|-------|
| `TextField(_ title:text:)` title arg | `placeholder` | The title string is the field's placeholder/prompt. Demo values: `"Placeholder"`, `"Editable"`, `"Multiline"`. |
| `text: Binding<String>` | `value` (controlled) / `defaultValue` (uncontrolled seed) + `onChange(next: string)` | String-bearing controlled triad (ADR-0015), wired through the shared `useControllableState` machine. A `Binding<String>` splits into controlled `value`+`onChange`, or uncontrolled `defaultValue` (read once, on mount). `onChange` fires the next string on every edit, in both modes, never while `disabled` or `readOnly`. Default `defaultValue=""`. |
| `.textFieldStyle(.automatic \| .plain \| .roundedBorder)` + `prominent` (extension) | `variant?: "automatic" \| "plain" \| "rounded" \| "prominent"` | The SwiftUI style family → one `variant` prop, resolved via `data-variant` in CSS. Default `"rounded"`. `prominent` is a library extension (full-pill hero field) with no exact `.textFieldStyle` source (charter §6 rule 3). |
| `SecureField(_:text:)` | `secure?: boolean` (single-line branch only) | Masked-dot rendering; renders as `<input type="password">`. Same rounded shell as the default variant. Combining with `multiline` is now a type error. Wins over `type` when both are supplied (`secure` is the SwiftUI-sourced prop; `type` is the native escape hatch). |
| `.keyboardType` / `UISearchTextField` / native `<input type>` | `type?: "text" \| "search" \| "email" \| "tel" \| "url" \| "password"` (single-line branch only) | The native `type` attribute, default `"text"`. `"search"` is what makes a TextField a search field for AT and for platform affordances (the browser's own cancel button is suppressed in CSS so `clearable` is the single clear affordance). Independent of `inputMode`, which only hints the on-screen keyboard. `secure` takes precedence (`secure` → `type="password"` regardless). Not on the multiline branch — a `<textarea>` has no `type`. |
| `Label(_:systemImage:)` inside the field / `.searchable` magnifier | `icon?: ReactNode` | Optional decorative leading node, rendered `aria-hidden` in `.lq-text-field-icon` (the `Label` / `EmptyState` icon convention). Never the accessible name — pass `aria-label` separately. Available on both branches. |
| `.searchable` in-field clear / `UISearchTextField.clearButtonMode` | `clearable: true` requires `clearLabel: string`; `onClear?()` | `clearable` defaults to `false`. The clear button renders only while the value is non-empty, editable, and has a nonempty `clearLabel`. Pressing it commits `""` through the controlled triad (`onChange("")`), then fires `onClear()`, then refocuses the field. Available on both branches. |
| `.onSubmit { … }` | `onSubmit?(value: string)` (single-line branch only) | Fires with the current value when `Enter` is pressed on a single-line field — the search-submit affordance. Native form submission is unaffected (the handler does not `preventDefault`). Never fires while `disabled`; never on the multiline branch, where `Enter` inserts a newline. |
| — (low-level native passthrough) | `onKeyDown?(event)` | Raw `KeyboardEvent` passthrough on the branch's concrete element, called **before** the component's own `Enter` / `Escape` handling; calling `event.preventDefault()` in it suppresses that handling. Never fires while `disabled`. |
| — (no SwiftUI textarea pattern) | `pattern?: string` (single-line branch only) | Native validation `RegExp` source passthrough. |
| `TextField(…, axis: .vertical)` | `multiline?: false` (single-line) \| `multiline: true` (multiline) | The union discriminant. Vertical-growing field; `multiline: true` renders as `<textarea>` and narrows `ref` to `Ref<HTMLTextAreaElement>`. |
| `.lineLimit(2...4)` | `minLines?: number` + `maxLines?: number` (multiline branch only) | Optional independent bounds; omitted bounds are unlimited. Supplied values are normalized to finite whole numbers of at least one; non-finite values are omitted and an inverted range raises `maxLines` to `minLines` with a development warning (audit §6.6 P2 — previously passed straight to `rows` + CSS vars unsanitised). |
| `.lineLimit(_:reservesSpace:)` / CSS `field-sizing` | `sizing?: "fixed" \| "relative" \| "content"` (multiline branch only) | Multiline height behaviour: `fixed` locks to `minLines` or the native textarea height; `relative` grows without a cap by default and scrolls after `maxLines` when supplied; `content` grows to fit all content. Resolved via `data-sizing` in CSS, stamped only when `multiline`. Values mirror `.lineLimit(reservesSpace:)` / CSS `field-sizing`, not the `ControlSize` scale. |
| — (web layout axis, no SwiftUI source) | `distribution?: "fill" \| "fit"` | Root layout: `fill` (default) fills the container width; `fit` hugs its content. Renamed from `display`/`data-display` (charter §5): the fill/hug axis has exactly one name across the catalog, `distribution`, with `NSSegmentedControl.Distribution` pedigree — `display` collided with the CSS property and had none. Resolved via `data-distribution` in CSS. |
| `.disabled(true)` | `disabled?: boolean` | Inherited from `ControlProps`; uses native `disabled` attribute on the inner element (Shape N, charter §3). |
| — (native form passthroughs) | `autoComplete?`, `inputMode?`, `readOnly?`, `maxLength?`, `minLength?` | React-DOM camelCase native passthroughs (audit §6.6 P1.6 — previously absent). `readOnly` hard-suppresses `onChange` in the component itself (charter §3), not only via the native attribute. |
| — (low-level native passthrough) | `onFocus?(event)`, `onBlur?(event)` | "Low-level native passthrough" (charter §1 rule 2 wording), typed with the branch's concrete `FocusEvent<HTMLInputElement \| HTMLTextAreaElement>`. Never fire while `disabled`. |
| `name` / `id` binding, form participation | `name?`, `id?`, `required?` | Native form field name / explicit id (falls back to a generated stable id) / native `required` + `aria-required` (A16). |
| — (validation state) | `invalid?: boolean` + `aria-invalid?` | `invalid` sets `aria-invalid="true"`. An explicit `aria-invalid` on the same element always wins — including `"grammar"` / `"spelling"` / explicit `false` — via `ariaInvalid ?? (invalid \|\| undefined)`; `invalid=true` no longer clobbers a caller-supplied richer value (audit §6.6 P2 CONFIRMED). |
| — (surface override) | `className?` | The overridable glass-surface class (ADR-0004/0016). |
| `.tint(color)` | `tint?: LiquidTintValue` | Recolours caret + selection highlight only — not the shell fill/border. The resting field is tint-independent. Consumed (charter: a `.tint(_:)` analogue must be truthful). |
| Accessible name (SwiftUI label / prompt) | `aria-label` / `aria-labelledby` | The demo `LabeledRow` captions are demo chrome; the field's accessible name must be supplied by the caller. |
| — (error association) | `aria-describedby?` / `aria-errormessage?` | Forwarded to the native element for error-message association. |

Advanced SwiftUI forms not in the demo — `keyboardType`, `textContentType`,
`submitLabel`, `autocorrectionDisabled`, `prompt` as a styled `Text` — are out
of scope for v1. `onSubmit` is in scope (it is the search field's submit
affordance and has a direct `.onSubmit { … }` source).

## States

`data-state` is **static** — always `"idle"`; the wrapper carries no runtime
state machine. Focus is conveyed entirely by native `:focus-visible` on the
inner element (a prior spec draft claimed `data-state="focused"` existed; it
does not — corrected here to match the shipped CSS, which drives the ring off
`.lq-text-field-shell:focus-within`, not an attribute swap).

| State      | Behaviour                                                                                     |
|------------|-----------------------------------------------------------------------------------------------|
| `idle`     | Field shell at rest: translucent fill + hairline border (rounded), or borderless (automatic/plain). Caret hidden. `data-state="idle"` (static, always present). |
| `focused`  | Native `:focus-visible` ring on the inner element; caret visible and blinking, tinted by `tint`. Selection highlight tinted by `tint`. No `data-state` change — CSS-pseudo-class-driven only. |
| `disabled` | Field fill dimmer/desaturated; text lower-contrast; field shape unchanged; `pointer-events: none`; native `disabled` attribute removes the field from tab order (Shape N, charter §3). `data-disabled`. The clear button is not rendered. |
| `empty` / `filled` (clearable only) | Content presence, not a `data-state` value: with `clearable`, the trailing clear button is absent while the resolved value is `""` and present once it is non-empty. `readOnly` and `disabled` both suppress it — a button that cannot legally mutate the value never renders. |

State transition matrix (complete):

| From / Event        | To          | Trigger                                                         |
|---------------------|-------------|-----------------------------------------------------------------|
| `idle` → `focused`  | `focused`   | User taps/clicks the field or `Tab` advances focus to it.       |
| `focused` → `idle`  | `idle`      | User moves focus away (`Tab`, click elsewhere, `Escape` in form context). |
| `idle` → `disabled` | `disabled`  | `disabled` prop set to `true` while field is idle.             |
| `focused` → `disabled` | `disabled` | `disabled` prop set to `true` while field is focused (focus lost). |
| `disabled` → `idle` | `idle`      | `disabled` prop cleared.                                       |

The `focused` state is derived from native focus events on the inner element
(`:focus-visible`) — a CSS-only signal, not a `data-state` write. The
`disabled` state is derived from the `disabled` prop. State is not
colour-only: the focus ring is a visible geometric indicator (WCAG 2.2 SC
2.4.13), and the disabled fill also lowers text contrast.

## Sizes

**Not sizable.** `TextFieldProps` extends `TintableControlProps` (itself
`ControlProps`, ADR-0023) on every union arm — no `size` axis; geometry is
fixed. The `size_sized_controls_only` checker is satisfied because neither
branch reaches `SizedControlProps`. The reference (`TextFieldDemo.swift`) contains no
`SizeSweep` / `.controlSize(...)` — Apple ships a single text field geometry.
On coarse pointers the hit target clamps up to `--lq-hit-target-touch` (44pt)
via `(pointer: coarse) and (hover: none)`, so the field shell never falls
below the touch floor.

**No `labelProps`.** Per the cross-component API charter §2 rule 5, TextField
is a documented token-parity case: the native `<input>` / `<textarea>` cannot
nest the internal `Text` primitive, so there is no per-instance typography
seam to route — the field renders on the same `body` type-ramp token trio as
`<Text variant="body">` instead (see the Tokens section's parity paragraph).

## Interaction

Native form reset silently restores the mount-time uncontrolled `defaultValue`
(or the empty string). Later seed-prop changes do not replace that reset seed.
A controlled value stays with its owner; `onReset` may update parent state.
Canceled reset leaves the current value intact. Reset does not emit `onChange`,
and pending reset work is canceled on unmount or native-element replacement.

- **controlled: yes.** String-bearing controlled triad (ADR-0015), wired
  through the shared `useControllableState` machine (audit §6.1): `value?:
  string` (controlled current text), `defaultValue?: string` (uncontrolled
  seed, read once on mount, default `""`), `onChange?(next: string)`. Passing
  `value` switches to controlled mode; otherwise `defaultValue` seeds internal
  state — a later `defaultValue` change is ignored, and a parent-driven
  `value` change never calls `onChange`. `onChange` fires the next string on
  every edit (the SwiftUI `Binding<String>` write-back analogue), in both
  modes, and never while `disabled` or `readOnly` (hard-suppressed in the
  handler, not only via the native attribute — charter §3). The
  `controlled_props` checker is satisfied because the spec declares
  `controlled: yes` and the component exposes all three props.
- **Native form reset:** an uncanceled reset silently restores the mount-time
  uncontrolled seed, including while disabled or read-only. It emits no change,
  clear, or submit notification. Controlled values remain caller-owned: reset
  parent state in the form’s reset handler when the application wants to reset.
- **Native form-participation props (audit §6.6 P1.6 — previously missing):**
  `autoComplete`, `inputMode`, `readOnly`, `maxLength`, `minLength` on both
  branches; `pattern` on the single-line branch only (no SwiftUI textarea
  pattern analogue). `readOnly` keeps the field focusable and its value
  submits with the enclosing form, but no edit is possible and `onChange`
  never fires.
- **No liquid-lens** — unlike Toggle/Slider there is no draggable thumb and no
  `useLiquidLens`. The field does not grow a magnifier; the signature motion is
  caret + selection (engine-owned focus styling) and the multiline height
  transition.
- **Pointer / touch:** clicking or tapping the field shell focuses the native
  input element. The native element handles all text-editing pointer events
  (selection, double-click word select, triple-click line select, drag to
  select). 44pt minimum hit target on coarse pointers.
- **Keyboard:** the native `<input>` / `<textarea>` element provides all
  standard text-editing keys: character entry, `←`/`→`/`↑`/`↓`, `Home`/`End`,
  selection with `Shift`, `Cmd/Ctrl`+A/C/V/X, `Backspace`/`Delete`. `Tab`
  moves focus in/out. Multiline `Enter` inserts a newline (textarea default);
  single-line `Enter` submits the enclosing form (input default) **and** fires
  `onSubmit(value)` — the component never calls `preventDefault`, so native
  form submission is untouched. `Escape` on a `clearable` field with a
  non-empty value clears it (same path as the clear button: `onChange("")`
  then `onClear()`, focus retained) and calls `preventDefault` so the key does
  not also dismiss an enclosing overlay; on an empty or non-`clearable` field
  `Escape` is left entirely to the platform. Both are suppressed while
  `disabled` or `readOnly`. A caller's `onKeyDown` runs first and can veto
  either by calling `preventDefault`.
  During IME composition (native `isComposing`, or the browser's `keyCode=229`
  confirmation fallback), internal Enter-submit and Escape-clear are skipped.
  The native `onKeyDown` observer still runs first, and the component leaves the
  native default untouched. After composition ends, ordinary Enter submits the
  committed string and ordinary Escape follows the existing clear contract.
- **Clear:** with `clearable`, pressing the trailing button (pointer, `Enter`,
  or `Space` — it is a real `<button>`) commits `""` through the controlled
  triad, fires `onClear()`, and moves focus back to the native element so the
  user keeps typing without a second `Tab`. In controlled mode the button
  disappears only when the parent commits the empty `value`, like every other
  controlled write (ADR-0015).
- **Multiline grow:** when `multiline={true}` the `<textarea>` grows vertically
  from the native textarea height to `maxLines` if supplied as content
  wraps (the SwiftUI `.lineLimit(2...4)` analogue). `data-sizing` is stamped
  only when `multiline` — it is meaningless on a single-line field and no
  longer appears there (audit §6.6 P2). Height transition respects
  `prefers-reduced-motion: reduce` (snap, no transition).
- **Secure:** when `secure={true}` (single-line branch only) the inner element
  is `<input type="password">`; entered text renders as platform masked dots
  immediately. No per-character reveal is implemented in v1.
- **Disabled:** the native `disabled` attribute removes the field from the tab
  order; `pointer-events: none` on the wrapper; `onChange`/`onFocus`/`onBlur`/
  `onKeyDown`/`onSubmit`/`onClear` are hard-suppressed in the component
  regardless of the native mechanic (Shape N, charter §3), and the clear button
  is not rendered at all.
- **Motion:** the only animated elements are the caret blink (platform-native),
  the focus ring transition, and the multiline height grow. All respect
  `prefers-reduced-motion: reduce` (snap, no transition). The component does not
  use `useLiquidLens`.

## Accessibility

### Consumer-owned text contract

When clearable can be true, clearLabel is required. Missing or blank JavaScript values throw in every build; the field does not silently hide an unnamed clear feature.

- **Role / element:** the native `<input type="text">` (or `<input type="password">`
  for `secure`, or `<textarea>` for `multiline`) carries the implicit ARIA
  `textbox` role. No `role` override is needed — using native elements is the
  APG-recommended path for text input; native elements provide IME, selection,
  caret, and platform keyboard behaviour that a `div[role=textbox]` cannot
  replicate. `multiline` is conveyed implicitly by the `<textarea>` element.
- **Required accessible name:** supply `aria-label` or `aria-labelledby` on the
  `<TextField>` component; the inner native element inherits it. The demo's
  `LabeledRow` captions are demo chrome, not real `<label>` elements.
- **Keyboard:** all standard text-editing keys are provided by the native
  element (see Interaction). `Tab` moves focus. `Enter` on a single-line field
  submits the enclosing form (native default, never prevented) and fires
  `onSubmit`; `Escape` clears a non-empty `clearable` field. The clear button
  is a real `<button type="button">`, so `Enter` / `Space` activate it natively.
- **Clear button semantics:** a nonempty `clearLabel` is required with
  `clearable={true}` and supplies `aria-label`; the `×` glyph is `aria-hidden`. It sits
  after the field in DOM and tab order, and disappears from both when the value
  is empty. Focus returns to the field on activation, so the focus point is
  never destroyed by the element that removed itself.
- **Leading icon:** `aria-hidden="true"` and not focusable — decorative only
  (ADR-0019 colour/glyph-only rule); a search field still requires a real
  `aria-label`.
- **Focus order:** the field is in natural DOM order. `Tab` reaches it when
  enabled. Disabled uses the native `disabled` attribute (removes from tab
  order), consistent with the native element contract.
- **Focus ring:** `:focus-visible` ring per WCAG 2.2 SC 2.4.13 — a 2px halo
  of `--lq-color-bg-primary` immediately around the shell, then a 2px ring of
  `--lq-color-accent` (following the `tint` axis) outside it. Inferred (no
  focus frame was capturable from the sim — ADR-0027).
- **Color-only** (ADR-0019): disabled and content are conveyed by
  text/opacity change, not colour alone; tint affects caret/selection only
  (decorative at rest). Satisfied by construction.
- **Contrast:** placeholder secondary-gray vs background follows Apple HIG
  label pairings (`--lq-color-label-secondary` / `--lq-color-bg-primary`
  pairing); per ADR-0005 the e2e axe gate downgrades `color-contrast` to a
  warning, never a failure.
- **`aria-invalid` precedence contract (audit §6.6 P2 CONFIRMED):** `invalid?:
  boolean` sets `aria-invalid="true"` on the native element as a shorthand,
  but an explicit `aria-invalid` on the same `<TextField>` always wins —
  including `"grammar"` / `"spelling"` / explicit `false` — via `ariaInvalid ??
  (invalid || undefined)`. `invalid=true` no longer clobbers a caller-supplied
  richer value. `aria-describedby` / `aria-errormessage` are forwarded
  verbatim to the native element for error-message association; the caller
  owns the referenced element's content and lifecycle.

## Tokens

All styling derives from `@liquidify/tokens` `var(--lq-*)` variables — no raw
`px`/`em`/`pt`/`cm`/`mm`/`pc`/`in` or colour literals anywhere in component
source (ADR-0003 / ADR-0025). Resolution is via `data-*` attribute selectors in
component CSS, not inline `style` (only `--lq-*` custom-prop writes via the
`GlassPrimitive` engine surface are permitted inline).

- **`--lq-text-field-pad`** — the one padding token feeding both axes
  (ADR-0026); sets `padding-inline` and `padding-block` of the glass shell.
  Composed from `--lq-space-*`.
- **Field shell fill (rounded variant):** translucent adaptive fill that
  inverts light ↔ dark — near-white translucent in light, near-black
  translucent in dark. Token:
  `light-dark(var(--lq-color-fill-primary-light), var(--lq-color-fill-primary-dark))`.
  `automatic` and `plain` variants suppress the fill (`transparent`).
- **Field shell border (rounded variant):** hairline separator in both schemes.
  Token: `--lq-color-separator`. Suppressed for `automatic` / `plain`.
- **Field corner radius:** `--lq-radius-md` (rounded-rect, continuous corners,
  less than a full capsule — per the reference render).
- **Field glass material:** `GlassPrimitive material="regular"` — the field
  shell reads the regular Liquid Glass material; `material` is NOT a consumer
  prop (TextField extends `ControlProps`, ADR-0023).
- **Content typography (Text `body` parity, ADR-0028):** the native
  `<input>` / `<textarea>` cannot nest the `Text` primitive, so it renders on the
  **same `body` type-ramp token trio** as `<Text variant="body">` —
  `--lq-font-size-body` / `--lq-line-height-body` / `--lq-letter-spacing-body`
  (over `--lq-font-family-sans`). A `LiquidTokenProvider` override of those tokens
  flows into the field exactly as it flows into any `Text` body label, keeping the
  field's text typographically unified with the rest of the catalog.
- **Content text:** primary label token —
  `light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))`.
- **Placeholder text:** secondary label token —
  `light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))`.
  Muted secondary gray in both schemes, lighter than entered content.
- **Caret / selection tint (default = system blue):**
  `light-dark(var(--lq-color-system-blue-default-light), var(--lq-color-system-blue-default-dark))`.
  The `tint` prop overrides via `data-tint` (matching the Toggle/Slider
  `data-tint` axis): `[data-tint="red"]` → `system-red-default-{light,dark}`,
  etc. — all thirteen `LiquidColor` system colours. Tint CSS targets the
  native element's caret colour (`caret-color`) and selection highlight
  (`::selection` background). The shell fill/border are tint-independent.
- **Disabled:** reduced opacity/saturation on fill + text via `[data-disabled]`
  selector, mirroring Toggle/Slider's disabled dimming pattern.
- **In-field glyph ink (icon + clear `×`):** both take the **same primary label
  colour as the field's text** —
  `light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))`
  — so content, leading icon, and clear glyph are one ink. Neither is dimmed to
  the placeholder's secondary weight, and the `×` is never an inverted
  knock-out. The icon is `--lq-space-16` square; both slots sit
  `--lq-text-field-slot-gap` (composed from `--lq-space-*`) from the text.
- **Clear button disc (`xmark.circle.fill`):** the button itself paints nothing
  — no background, no padding. Its `--lq-space-16` SVG disc **is** the chip —
  the same square as the leading icon, so both slots read at one weight —
  filled with the same primary-label ink, and the `×` is **masked out of the
  disc** so the shell's glass reads through the stroke rather than a second
  colour being painted over the fill. Consequently there is no per-scheme glyph
  colour to keep legible: one ink, one cut. `--lq-radius-pill` remains on the
  button so the `:focus-visible` ring follows the disc's circle.
- **Geometry:** `--lq-text-field-pad` (both axes, ADR-0026), `--lq-space-*`
  for row height / min-height, `--lq-hit-target-touch` (44pt coarse-pointer
  clamp), `--lq-radius-md` (corner radius).
- **Focus ring:** `--lq-color-bg-primary` (inner halo) + `--lq-color-accent`
  (outer ring, follows `tint`).
- **Motion:** `--lq-duration-*` / `--lq-easing-*` for the focus ring transition
  and multiline height grow. No lens custom props (`--lq-lens-*`) — TextField
  does not use the lens engine.

There is no four-layer glass surface on the shell directly from the component;
the glass material is owned by the engine through `GlassPrimitive`. TextField
never references `--lq-glass-*` tokens directly. Any token gap is closed by
adding a semantic token to `@liquidify/tokens` and amending this section —
never by inlining a raw value.

## Platforms

§05 platform precedence — macOS is the base, iOS/iPadOS override (the 44pt
touch clamp and iOS system-blue caret default are the iOS overrides; both light
and dark schemes are required). The reference is the iPhone 17 Pro (iOS 26)
demo-app (ADR-0027).

**iOS / iPadOS (HIG: Text Fields — iOS):** the `.roundedBorder` field shell
uses the adaptive translucent fill (near-white light / near-black dark) with a
hairline separator border. Touch hit target is 44pt via `--lq-hit-target-touch`.
Secure fields render platform masked dots. Multiline uses `<textarea>` with
`minLines` / `maxLines`-driven resize.

**macOS (HIG: Text Fields — macOS):** the field shell uses the same token set;
the macOS system renders the caret and focus ring using platform conventions.
No 44pt clamp is applied on fine-pointer (mouse) platforms.

The column headers below are **viewport breakpoints** (Tailwind names —
canonical labels `viewport_matrix.py` requires), NOT a `size` prop (TextField
has none). The matrix asserts every (platform, viewport) cell is visited by the
e2e screenshot suite.

|         | sm | md | lg | xl | 2xl |
|---------|----|----|----|----|-----|
| macos   | ✓  | ✓  | ✓  | ✓  | ✓   |
| ios     | ✓  | ✓  | ✓  | ✓  | ✓   |
| ipados  | ✓  | ✓  | ✓  | ✓  | ✓   |

Initial Playwright coverage captures the default `rounded` variant (idle, light
+ dark) across the five viewports on Chromium per scheme; device-emulated
`ios`/`ipados` projects and variant × tint parametrisation are a v0.1
follow-up (LQ-tbd), consistent with Toggle and Slider.

## Acceptance criteria

1. `pnpm run check --stage pre-push --strict` passes on the component branch.
2. `pnpm --filter @liquidify/react test` is green; line coverage 100%, branch
   coverage ≥85% (ADR-0002 floor).
3. `pnpm --filter @liquidify/react e2e` is green. Visual baselines: the default
   `rounded` field (idle, light + dark) is captured on Chromium across the 5
   viewport widths as full-viewport screenshots, with `maxDiffPixelRatio` ≤
   0.005. Full (platform × variant × tint) matrix coverage is the v0.1
   follow-up (LQ-tbd), not required for this gate.
4. The mutation probe inserted in step 05 was confirmed red before being
   removed; `Mutation-Probe:` trailer present on the test commit.
5. Cross-model adversarial review (different model than the implementer) on the
   diff returns no Major+ findings, or each is annotated `won't-fix` with an
   ADR pointer.
6. `component_files.py`, `spec_validate.py`, `spec_lock.py`,
   `viewport_matrix.py`, `controlled_props.py`, `shared_props_base.py`,
   `material_presentational_only.py`, `size_sized_controls_only.py`,
   `restricted_colors.py`, `no_default_export.py`, `no_raw_css_units.py`,
   `tsdoc_presence.py`, `tsdoc_syntax.py`, `padding_symmetry.py`,
   `component_api.py`, `public_prop_consumption.py`, and `mutation_probe.py`
   all green (both `TextFieldProps` union arms extend `TintableControlProps`,
   declare no `material`/`perf`/`size`, type `tint` as `LiquidTintValue`,
   expose the string-bearing controlled triad, and reach a concrete `ref`).
7. Phase 3 migration gates named in `docs/api-conventions.md`: the
   controlled-matrix suite (`describeControlledStateContract<string>`, the
   audit §9 ten-case contract, wired to `value`/`defaultValue`/`onChange`),
   the callback-truth suite (one `onChange` per edit, semantic string
   payload, never while `disabled`/`readOnly`), and the ref-truthfulness
   suite (`ref` resolves to the concrete native element in both branches, a
   callback ref nulls on unmount, `ref.current.focus()` focuses the field,
   and `<form>` participation works via `FormData`) all pass.

## Out of scope

- **`size` axis** — no `TextFieldProps` union arm reaches `SizedControlProps`
  (ADR-0023). Apple ships a single text field geometry.
- **Search scope bar** — the `.searchScopes(_:activation:)` segmented bar under
  a search field. It is a container-level concern, not a field concern; compose
  a `SegmentedControl` beneath the field. (Removed with the standalone
  `SearchField`, which this component absorbed.)
- **Search cancel button** — the outer "Cancel" affordance `.searchable`
  installs in the navigation bar on iOS. Also container-level: compose a
  `Button` beside the field. The in-field `clearable` button is the only clear
  affordance TextField owns.
- **Search suggestions / `isSearching` / `dismissSearch`** — the
  `.searchSuggestions` menu and the search-presentation environment values are
  navigation-scoped SwiftUI machinery with no field-level analogue; the caller
  owns any suggestion popover.
- **`keyboardType`, `textContentType`, `submitLabel`, `autocorrectionDisabled`**
  — iOS-specific input attributes not exercised in the demo; out of scope for v1.
- **`prompt` as a styled `Text` view** — the SwiftUI 26-era `prompt` parameter
  (a styled prompt `Text`); deferred.
- **Per-character secure reveal** — the secure field shows masked dots on entry;
  a reveal toggle is not in the reference.
- **`useLiquidLens`** — TextField has no draggable thumb; the lens engine is
  not used. There is no press-grows-into-magnifier gesture.
- **GPU shader passes** — CSS/SVG only (ADR-0011); no shader.
- **`asChild` / Slot composition** — the field is a fixed shell+input structure;
  merging onto an arbitrary child is not meaningful (ADR-0016). Not on the
  public surface: no union arm inherits `asChild` from an unrelated base
  (P0.B6 truthful-base rule) — the rejection is now enforced by the type
  system, not just documented here.
- **`div[role=textbox]`** — rejected in favour of native `<input>` / `<textarea>`
  for IME, selection, caret, and platform keyboard fidelity.
