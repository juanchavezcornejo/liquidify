---
title: TextEditor
ticket: LQ-736
status: stable
---

# TextEditor

## Overview

TextEditor is the glass long-form text-editing region of `@liquidify/react`.
It is the web analogue of SwiftUI `TextEditor(text:)` with
`.glassEffect(in: .rect(cornerRadius: 18))`, rendering Apple's Liquid Glass
material via the CSS/SVG glass engine (ADR-0009).

Unlike `TextField`, TextEditor is **always** multiline: it renders a native
`<textarea>` — never an `<input>` — inside a `GlassPrimitive
material="regular"` shell drawn at a larger corner radius than the
`TextField` panel. It carries no style-variant family, no `secure` /
`pattern` masking, and no `multiline` discriminant; the single fixed
presentation is a translucent regular-glass rounded-rect panel with a
hairline border. TextEditor is a standalone public component built on the
`TextField` foundation (it may share shell internals via `src/shared/`
without either component importing the other).

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `value` | `string` | `undefined` | Controlled current text. Passing this switches TextEditor to controlled mode. |
| `defaultValue` | `string` | `""` | Uncontrolled seed for the internal value, read once on mount. Ignored once `value` is supplied. |
| `onChange` | `(next: string) => void` | `undefined` | Fires with the next full string on every edit, in both modes. Never fires while `disabled` or `readOnly`. |
| `placeholder` | `string` | `undefined` | Empty-state prompt text, rendered through the native `placeholder` attribute. |
| `rows` | `number` | `6` | Fixed native row count. No auto-grow; content beyond it scrolls within the panel. Not mapped to the size scale. |
| `disabled` | `boolean` | `false` | Sets the native `disabled` attribute: removes the editor from the tab order and hard-suppresses `onChange`/`onFocus`/`onBlur`. No visible dim step is applied. |
| `tint` | `LiquidTintValue` | `"blue"` | System accent for the caret and selection highlight only; the shell fill/border are tint-independent. |
| `name` | `string` | `undefined` | Native form field name. |
| `id` | `string` | generated | Explicit id for the native `<textarea>`; falls back to a generated stable id. |
| `required` | `boolean` | `undefined` | Sets the native `required` attribute and `aria-required`. |
| `invalid` | `boolean` | `undefined` | Shorthand for `aria-invalid="true"`. An explicit `aria-invalid` on the same element always wins. |
| `aria-label` | `string` | `undefined` | Accessible name — required unless `aria-labelledby` is supplied. |
| `aria-labelledby` | `string` | `undefined` | Accessible name reference — required unless `aria-label` is supplied. |
| `aria-describedby` | `string` | `undefined` | Forwarded verbatim to the native `<textarea>`. |
| `aria-invalid` | `boolean \| "grammar" \| "spelling"` | `undefined` | Explicit override; wins over the `invalid` shorthand. |
| `aria-errormessage` | `string` | `undefined` | Forwarded verbatim; the caller owns the referenced element. |
| `autoComplete` | `string` | `undefined` | Native `autocomplete` passthrough. |
| `inputMode` | `"none" \| "text" \| "search" \| "tel" \| "url" \| "email" \| "numeric" \| "decimal"` | `undefined` | Native `inputmode` passthrough. |
| `readOnly` | `boolean` | `undefined` | Editor stays focusable and its value submits with the form, but no edit is possible; `onChange` never fires. |
| `maxLength` | `number` | `undefined` | Native `maxlength` passthrough. |
| `minLength` | `number` | `undefined` | Native `minlength` passthrough. |
| `onFocus` | `(event: FocusEvent<HTMLTextAreaElement>) => void` | `undefined` | Never fires while `disabled`. |
| `onBlur` | `(event: FocusEvent<HTMLTextAreaElement>) => void` | `undefined` | Never fires while `disabled`. |
| `ref` | `Ref<HTMLTextAreaElement>` | `undefined` | Forwarded to the native `<textarea>` — the editor's only interactive element, never the wrapper `<div>`. |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`, `material`, `perf`) — TextEditor is not sizable (no
`size` prop, never `SizedControlProps`) and carries no `labelProps`: the
native `<textarea>` cannot nest the internal `Text` primitive, so it renders
on the same `body` type-ramp token trio as `<Text variant="body">`.

## Controlled / uncontrolled

```tsx
// Uncontrolled
<TextEditor
  aria-label="Notes"
  placeholder="Start writing…"
  defaultValue="Draft…"
  onChange={(next) => console.log(next)}
/>

// Controlled
function Example() {
  const [notes, setNotes] = useState("")
  return (
    <TextEditor
      aria-label="Notes"
      placeholder="Start writing…"
      value={notes}
      onChange={setNotes}
    />
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows.

## Composition recipe

A realistic editor inside a form, paired with a tint override and a
disabled sibling for contrast:

```tsx
<Form>
  <GroupBox title="Feedback">
    <TextEditor
      aria-label="Comments"
      placeholder="Tell us what could be better…"
      value={comments}
      onChange={setComments}
      rows={8}
      tint="purple"
      required
    />
    <TextEditor
      aria-label="Internal notes (read-only)"
      value={internalNotes}
      onChange={() => {}}
      disabled
    />
  </GroupBox>
</Form>
```

## Fidelity notes

The demo-app reference (`TextEditor(text: $text)` with
`.scrollContentBackground(.hidden)`, `.padding(10)`,
`.glassEffect(in: .rect(cornerRadius: 18))`) shows no visible focus ring,
border-colour change, or glass-intensity change on focus — the only
observable change in-sim is the caret itself. A `:focus-visible` ring is
nonetheless added for WCAG 2.2 SC 2.4.13 compliance; this is an inferred web
addition, not something captured from the simulator. Likewise, no
enabled↔disabled material or opacity difference was detectable in-sim, so no
dim/desaturation step is applied — disabled is conveyed entirely by
non-interactivity and tab-order removal.

The panel's 18pt corner radius sits between the existing radius scale steps,
so a new semantic token, `--lq-radius-18` (1.125rem), was added to
`@liquidify/tokens` rather than inlining a raw value. `placeholder` and the
`tint` caret/selection axis are both adopted for library consistency with
`TextField` even though the demo-app never exercises an empty state or a
non-default tint. Height is a fixed `rows` prop (default `6`) with no
auto-grow — a deliberate, simpler axis kept separate from `TextField`'s
`lineLimit`/`sizing` surface, matching the demo's fixed `.frame(height:)`
sections rather than a dynamic range.

## Browser notes

TextEditor's only glass surface is the shell panel; the native `<textarea>`
itself is transparent so the shell shows through (the
`.scrollContentBackground(.hidden)` analogue). Initial Playwright coverage
captures the default editable editor (idle, light + dark) on Chromium across
five viewport widths; device-emulated `ios`/`ipados` projects and a
(platform × tint) matrix are a v0.1 follow-up, consistent with `TextField`,
`Toggle`, and `Banner`. On coarse pointers (`(pointer: coarse) and
(hover: none)`) the hit target clamps up to the 44pt touch minimum where
geometry could otherwise fall below it — the long-form region's default
height already clears the floor in most layouts.
