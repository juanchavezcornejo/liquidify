# TextEditor — behaviour brief

Authoritative behaviour brief for a new `TextEditor` component, synthesised from
the authentic demo-app render on iPhone 17 Pro (iOS 26.5), the demo-app Swift
source for screen "Text Editor", the SwiftUI `TextEditor` API, Apple HIG design
intent, and the shipped `TextField` foundation it builds on. Per Phase-5 audit
decision 16.3, `TextEditor` is a **standalone component on the `TextField`
foundation** — it reuses the glass-shell + native-textbox internals of TextField
but presents a dedicated, always-multiline, long-form editing surface. Render
claims cite frames under `refs/sim/text-editor/`; HIG is the design-intent
authority (ADR-0005). Inferences are marked.

## Relationship to the TextField foundation

`TextField`'s multiline branch already renders a `<textarea>` inside a
`GlassPrimitive material="regular"` shell with the string-bearing controlled
triad. `TextEditor` is the SwiftUI `TextEditor` analogue: a **separate public
component** that shares those internals but strips the single-line surface and
the style-variant family, and commits to the long-form editing region as its
only presentation. It is not a `variant` of TextField and not the multiline
branch re-exported — it is its own component with its own, smaller, purpose-built
prop surface (SwiftUI ships `TextEditor` as a distinct view, not a `TextField`
style). Where behaviour is identical (controlled triad, disabled mechanics,
native `<textarea>` a11y), this brief defers to the TextField spec rather than
re-deriving it.

Key divergences from TextField's multiline branch:

- **Always multiline** — no discriminated union, no `multiline` discriminant, no
  single-line `<input>` path. The rendered element is always `<textarea>`.
- **No style-variant family** — SwiftUI `TextEditor` has no `.textEditorStyle`
  analogue exercised here; the demo shows exactly one treatment (rect glass).
  There is no `automatic`/`plain`/`rounded`/`prominent` axis.
- **No `secure`, no `pattern`** — long-form editors are never masked.
- **Larger corner radius** — the demo uses `.rect(cornerRadius: 18)`, visibly
  rounder than TextField's `--lq-radius-md` rounded field.
- **Fixed-height editing region** — the demo pins height with `.frame(height:)`
  (160pt / 80pt) rather than a `lineLimit(min...max)` grow range.

## SwiftUI surface

Verbatim demo source (`~/Projects/demo-app/Sources/Screens/Controls/TextEditorDemo.swift`),
two `DemoSection`s under `DemoScaffold("Text Editor", description: "Multi-line
long-form text entry, styled and disabled states.")`:

- **Editable** — `TextEditor(text: $text)` seeded with a two-paragraph string,
  `.frame(height: 160)`, `.scrollContentBackground(.hidden)`, `.padding(10)`,
  `.glassEffect(in: .rect(cornerRadius: 18))`.
- **Disabled** — `TextEditor(text: .constant("Read-only content."))`,
  `.frame(height: 80)`, same three chrome modifiers, plus `.disabled(true)`.

`DemoCatalog.swift`: `case textEditor` → title `"Text Editor"` → systemImage
`"text.alignleft"`, in the `Controls` category between `.secureField` and
`.gauge`. No `VariantGrid`/`SizeSweep`/`TintSweep` entry exists for this control.

**States exercised:** editable (interactive, focusable) and disabled
(non-interactive). **No** size, tint, or style variation is demoed.

**States / variants / sizes → SIZE_SCALE mapping:**

| Axis | Demoed? | Maps to `SIZE_SCALE`? |
|------|---------|-----------------------|
| Control size (`mini·small·regular·large·xlarge`) | No — never varied | **No.** Non-sizable, mirroring the TextField foundation. Do not introduce `size`. |
| Frame height (160pt / 80pt) | Yes, per section | **No.** These are demo-scaffold layout heights, not semantic `ControlSize` steps — the `sizing` + `lineLimit` height axis (`data-sizing`), not `data-size`. |
| Style variant | No | n/a — no variant axis exists for this control. |
| Tint | No | n/a — not exercised (open question 4). |

**Key modifiers applied identically to both instances:**
`.scrollContentBackground(.hidden)` (drops the default opaque textbox background
so the glass shows through), `.padding(10)` (inset before the glass shape),
`.glassEffect(in: .rect(cornerRadius: 18))` (the 18pt rounded-rect regular-glass
container). Only `.disabled(true)` differs between the two sections.

## API map (SwiftUI → React prop)

WebFetch of `developer.apple.com/documentation/swiftui/texteditor` confirmed the
canonical initializer `init(_ text: Binding<String>)` and that SwiftUI
`TextEditor` has **no native placeholder/prompt parameter** and **no built-in
selection binding** in the surface exercised here. This is the source table for
the spec's `### SwiftUI → React prop map` under Variants.

| SwiftUI `TextEditor` | React `<TextEditor>` | Notes |
|----------------------|----------------------|-------|
| `TextEditor(text: Binding<String>)` | `value?: string` (controlled) / `defaultValue?: string` (uncontrolled seed, read once, default `""`) + `onChange?(next: string)` | String-bearing controlled triad (ADR-0015/0017), wired through the shared `useControllableState` machine exactly as TextField. The `Binding<String>` splits into the controlled/uncontrolled pair. `onChange` fires the next string on every edit, never while `disabled`/`readOnly`. |
| `.frame(height:)` (demo layout) | `sizing?: TextEditorSizing` + `lineLimit?: LineLimit` (question 2, answered (c)) | The demo pins height; there is no SwiftUI-native rows range here. Resolved by reusing TextField's `lineLimit`+`sizing` vocabulary, defaulted to `"fixed"` / `{ min: 6, max: 12 }` so the demo's fixed-frame intent is what an undecorated editor renders. |
| `.glassEffect(in: .rect(cornerRadius: 18))` | *(internal — fixed rect glass shell)* | Not a consumer prop. `GlassPrimitive material="regular"` shell at an 18pt-equivalent corner radius. Material is not a public prop (ControlProps, ADR-0023). |
| `.scrollContentBackground(.hidden)` | *(internal)* | The engine shell already owns the background; the native `<textarea>` background is transparent so the glass shows through. Not a consumer prop. |
| `.disabled(true)` | `disabled?: boolean` | Inherited from `ControlProps`; native `disabled` on the `<textarea>` (Shape N, charter §3). Removes from tab order, hard-suppresses `onChange`/`onFocus`/`onBlur`. |
| Accessible name (SwiftUI label) | `aria-label` / `aria-labelledby` | Required; the caller supplies it. The demo `DemoSection` captions are demo chrome, not real labels. |
| — (native form passthroughs) | `readOnly?`, `maxLength?`, `minLength?`, `autoComplete?`, `inputMode?`, `name?`, `id?`, `required?` | Same native `<textarea>` passthroughs TextField's multiline branch exposes; `readOnly` hard-suppresses `onChange`. |
| — (validation state) | `invalid?: boolean` + `aria-invalid?` precedence | Same contract as TextField: `invalid` is shorthand for `aria-invalid="true"`; an explicit `aria-invalid` (incl. `"grammar"`/`"spelling"`/`false`) always wins. |
| — (low-level native) | `onFocus?(e)`, `onBlur?(e)` | `FocusEvent<HTMLTextAreaElement>`; never fire while `disabled`. |
| — (surface override) | `className?` | Overridable glass-surface class (ADR-0004/0016). |
| `.tint(_:)` (**not demoed**) | `tint?: LiquidTintValue` *(open question 4)* | TextField exposes tint for caret/selection; the TextEditor demo never exercises it. Include only if we mirror TextField's tint surface — confirm. |

Controlled-triad split: the single `Binding<String>` becomes the three-prop
`value`/`defaultValue`/`onChange` triad (ADR-0015). No secondary binding
(selection) is in scope — SwiftUI exposes none in this surface.

Out of scope for v1 (no demo/HIG driver): `.textEditorStyle`, selection binding,
`findNavigator`, `.lineSpacing`, styled `prompt`, per-scheme font overrides
beyond the `body` type-ramp parity TextField already uses.

## Colour / material

- **Glass shell:** `GlassPrimitive material="regular"` — the demo's
  `.glassEffect(...)` is the regular Liquid Glass material (frosted·regular·clear
  family → **regular**), same material token as the TextField shell. The editable
  surface *is* the glass element (the affordance surface rides the shell, not a
  thumb) — inherited from the TextField foundation.
- **Light mode** (`refs/sim/text-editor/light/editable--default.png`): soft
  off-white translucent panel with faint diagonal-background bleed-through and
  soft corner highlight blobs — consistent with `.rect` regular glass elsewhere
  in the catalog.
- **Dark mode** (`refs/sim/text-editor/dark/editable--default.png`): dark
  charcoal translucent panel, same corner-highlight pattern, dimmer.
- **Corner radius:** the `.rect(cornerRadius: 18)` panel is visibly rounder than
  TextField's `--lq-radius-md` field (`refs/sim/text-editor/light/editable--default.png`).
  There is no exact `--lq-radius-18` semantic token today (the numeric radius
  scale in use is `--lq-radius-10/14/20/22`); this is a likely token gap — add a
  semantic token rather than inline `18px` (ADR-0003). See open question 3.
- **Content text:** primary label token, white/near-white in dark and near-black
  in light — automatic contrast, no explicit tint
  (`refs/sim/text-editor/dark/editable--default.png`). Renders on the `body`
  type-ramp trio (`--lq-font-size-body` / `--lq-line-height-body` /
  `--lq-letter-spacing-body`), the same `Text variant="body"` parity TextField
  documents (native `<textarea>` cannot nest the `Text` primitive; ADR-0028).
- **Disabled:** no visible material/opacity difference between the enabled and
  disabled panels was detectable at normal viewing — compare the Editable vs
  Disabled panels in `refs/sim/text-editor/light/editable--default.png`. Whether
  a subtle disabled-dim token step should still be applied (mirroring
  TextField/Toggle disabled dimming) is deferred to per-pixel check during
  `/check-component`; marked inference (open question 5).
- **Tokens (inherited from TextField foundation):** shell fill
  `light-dark(--lq-color-fill-primary-light, …-dark)`; hairline border
  `--lq-color-separator` (a thin section outline is visible around each panel,
  `refs/sim/text-editor/light/editable--default.png`); content text
  `--lq-color-label-primary-{light,dark}`; padding via a single symmetric
  padding token (ADR-0026, mirroring `--lq-text-field-pad`).

## Interaction + motion

- **Focus / caret:** tapping inside the Editable panel places a blue text caret
  at the tapped word boundary — compare `refs/sim/text-editor/light/editable--default.png`
  (no caret) to `refs/sim/text-editor/light/editable--focused.png` (caret between
  "bends" and "and"); same in dark. **No** focus ring, border-colour change, or
  glass-intensity change accompanies focus in the render — the only visible change
  is the caret itself. (A `:focus-visible` ring is still required for web/WCAG —
  see Accessibility; it is an inferred web addition, not seen in-sim per ADR-0027.)
- **Disabled:** tapping the Disabled panel does nothing — no caret, no keyboard;
  and it dismisses focus from a previously-focused Editable panel without moving
  focus into itself (`refs/sim/text-editor/dark/disabled--tap-no-focus.png`,
  captured immediately after `refs/sim/text-editor/dark/editable--focused.png`:
  the prior caret is gone, none appears in Disabled). Confirms `.disabled(true)`
  fully removes interactivity.
- **Text editing:** all standard `<textarea>` editing keys are native —
  character entry, arrows, `Home`/`End`, `Shift`-select, `Cmd/Ctrl`+A/C/V/X,
  `Backspace`/`Delete`. `Enter` inserts a newline (long-form editor default — it
  does **not** submit a form, unlike a single-line field).
- **Scrolling / overflow:** content that exceeds the region's height scrolls
  within the panel; no scroll indicator or overflow affordance was visible
  because both demo examples fit their frames
  (`refs/sim/text-editor/light/editable--default.png`). No auto-grow was
  exercised in-sim; the shipped `sizing` axis (question 2, answered (c)) makes
  the demo's pinned behaviour the default and growth opt-in.
- **Motion:** caret appearance is instantaneous; no transition/animation is
  observable in the render, so no reduced-motion-specific behaviour was capturable.
  No liquid-lens / draggable-thumb motion (the editor has no thumb, mirroring the
  TextField foundation). Any focus-ring or height transition added on web must
  respect `prefers-reduced-motion: reduce` (snap, no transition) — inferred from
  the TextField contract, not the sim.

## Accessibility

- **Role / element:** native `<textarea>` — implicit ARIA `textbox` role with
  the multiline semantic conveyed by the element itself. No `role` override; the
  native element supplies IME, selection, caret, and platform keyboard behaviour
  a `div[role=textbox]` cannot (APG-recommended path — WAI-ARIA APG Textbox
  pattern, multiline variant).
- **Required accessible name:** caller supplies `aria-label` or
  `aria-labelledby`; the native element inherits it. Demo section captions are
  chrome, not `<label>`s.
- **Keyboard map:** all text-editing keys native (above). `Tab` moves focus
  **out** of the editor (a `<textarea>` does not trap Tab); `Enter` inserts a
  newline. No custom key handling added by the component.
- **Focus order:** natural DOM order; `Tab` reaches the editor when enabled.
  Disabled uses the native `disabled` attribute (removed from tab order).
- **Focus ring:** a `:focus-visible` ring is required per WCAG 2.2 SC 2.4.13 even
  though none is visible in the sim (ADR-0027) — inherit TextField's inner-halo +
  accent-ring treatment. Inference.
- **Colour-only (ADR-0019):** disabled/content conveyed by text/opacity, not
  colour alone; satisfied by construction.
- **`aria-invalid` precedence + `aria-describedby`/`aria-errormessage`:** same
  contract as the TextField foundation (explicit `aria-invalid` wins over the
  `invalid` shorthand; describedby/errormessage forwarded verbatim).

## Controlled / uncontrolled

String-bearing controlled triad (ADR-0015/0017), identical machinery to the
TextField foundation:

- `value?: string` — controlled current text; passing it switches to controlled
  mode.
- `defaultValue?: string` — uncontrolled seed, read once on mount, default `""`.
- `onChange?(next: string)` — fires the next full string on every edit (the
  SwiftUI `Binding<String>` write-back analogue), in both modes, **never** while
  `disabled` or `readOnly` (hard-suppressed in the handler, not only via the
  native attribute — charter §3).

Wired through the shared `useControllableState` machine; the `controlled_props`
checker is satisfied by declaring `controlled: yes` and exposing all three props.
No selection/second binding is in scope.

## Sizes

**Not sizable.** Mirror the TextField foundation: extend `ControlProps` /
`TintableControlProps` (per open question 4), never `SizedControlProps` — no
`size` axis, so `size_sized_controls_only` is satisfied by construction. The demo
never varies control size; the 160pt/80pt frame heights are layout conveniences,
not `ControlSize` steps, and must **not** be mapped to `SIZE_SCALE`
(`mini·small·regular·large·xlarge`). The editor's vertical extent is governed by
the `sizing` + `lineLimit` height axis (question 2, answered (c)), independent
of the size scale. On coarse
pointers the hit target already clears the 44pt touch floor by virtue of the
long-form region height.

## Open questions for the human

1. **Placeholder / empty state.** SwiftUI `TextEditor` has no native placeholder
   and the demo starts pre-filled (no empty state in-sim). TextField exposes
   `placeholder`. Should React `TextEditor` support an empty-state placeholder,
   and if so what is the reference treatment? (Not observable in-sim; would need
   HIG guidance.)
2. **Height / sizing API.** The demo pins height with `.frame(height:)` (fixed
   160pt / 80pt), not a `lineLimit` grow range. Should `TextEditor` (a) take an
   explicit fixed height/`rows`, (b) auto-grow to content, or (c) reuse
   TextField's `lineLimit` + `sizing` (`fixed`/`relative`/`content`) surface?
   The SwiftUI source demonstrates only fixed frames.

   **ANSWERED — (c), superseding an earlier (a).** The build first shipped (a),
   a plain `rows?: number`. The boundary refactor replaced it with (c):
   `sizing` + `lineLimit`, defaulting to `"fixed"` with `{ min: 6, max: 12 }`,
   which reproduces the demo's pinned region byte-for-byte while giving the two
   text surfaces one shared height vocabulary. Sanitisation is the shared
   `src/shared/line-limit.ts`, so neither component imports the other. Growth
   uses `field-sizing: content` behind an `@supports` guard, scrolling below the
   browser floor.
3. **18pt corner-radius token.** The panel uses `.rect(cornerRadius: 18)`, rounder
   than TextField's `--lq-radius-md`. No exact `--lq-radius-18` semantic token
   exists (scale is `10/14/20/22`). Add a new semantic radius token, or map to the
   nearest existing step? (Never inline `18px` — ADR-0003.)
4. **Tint surface.** No `TintSweep`/`.tint(_:)` is demoed for this control.
   Should `TextEditor` inherit TextField's caret/selection `tint` axis (extend
   `TintableControlProps`), or intentionally omit tint to mirror the demo's
   plain-glass-only presentation (extend `ControlProps`)?
5. **Disabled dimming.** No visible enabled↔disabled material/opacity difference
   at normal viewing. Confirm during `/check-component` (per-pixel) whether a
   disabled-dim token step should still be applied (mirroring TextField/Toggle),
   or whether the disabled editor is intentionally visually identical to enabled.
6. **Component boundary vs TextField.** Confirm the "standalone on TextField
   foundation" split: does `TextEditor` share TextField's shell CSS / internal
   primitives (and if so, extracted into `src/shared/`), or is it a fully separate
   5-file component that merely parallels TextField's structure? This affects
   whether the multiline branch of TextField remains, is deprecated, or coexists.
