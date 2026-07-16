---
title: Toggle (checkbox variant)
ticket: LQ-752
status: stable
---

# Toggle — checkbox variant

## Overview

`<Toggle variant="checkbox">` is the macOS-family `CheckboxToggleStyle`
analogue — a small leading rounded-square glass box with a trailing label,
rendered by the same `Toggle` component that ships the default `"switch"`
style and the `"button"` pill style. Unlike the switch, the checkbox box has
no sliding thumb and no liquid-lens motion: it is fixed geometry that paints
a structural state glyph (checkmark / dash / empty) driven by `checked` /
`indeterminate`.

The rendered root is a `<button role="checkbox">` — not `role="switch"` —
so it exposes `aria-checked` as `"true"` / `"false"` / `"mixed"`. The box
defaults its `tint` to the app **`"accent"`** (system blue), diverging from
the switch's system-green default, per Apple HIG.

This variant is authored design-first from Apple HIG (ADR-0005): it has no
simulator oracle (macOS-only, absent from the iOS demo-app), so — unlike the
`"switch"` and `"button"` variants — there is no measured perceptual-parity
claim against a captured reference frame, only the documented functional and
visual-regression baseline. See [Fidelity notes](#fidelity-notes) below.

## Props

`variant="checkbox"` is one mode of the single `Toggle` component
(see the [Toggle overview](/components/toggle) for `"switch"` /
`"button"`). The full `ToggleProps` surface is listed below; props specific
to (or with checkbox-specific behavior under) this variant are called out.

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `variant` | `"switch" \| "button" \| "checkbox"` | `"switch"` | Set to `"checkbox"` to render the leading glass box + trailing label row instead of the sliding-thumb switch. |
| `children` | `ReactNode` | — | Trailing label content — an icon, text, or icon+text pair, rendered to the right of the box. |
| `labelProps` | `LabelProps` | — | Per-instance typography override for the label, forwarded to the internal `Text` (applies only when `children` is a string/number). |
| `checked` | `boolean` | — | Controlled state. Passing this switches to controlled mode. |
| `defaultChecked` | `boolean` | `false` | Uncontrolled seed (ignored once `checked` is supplied). |
| `indeterminate` | `boolean` | `false` | **Checkbox-only** tri-state DISPLAY overlay (a web-only extension, no SwiftUI equivalent — AppKit `NSControl.StateValue.mixed` lineage). Paints a dash glyph and announces `aria-checked="mixed"` / `data-state="mixed"`. The value contract stays boolean: `checked`/`onChange` never carry `"mixed"`. Activating a mixed box commits `onChange(true)`. Ignored under `"switch"` / `"button"`. |
| `onChange` | `(checked: boolean) => void` | — | Fires with the next boolean on activation (pointer click or `Space`/`Enter`). At most once per effective flip; a no-op (same-value) request emits nothing. |
| `disabled` | `boolean` | `false` | Sets the native `disabled` attribute — removed from tab order, all interaction suppressed, `data-disabled` styling hook. |
| `tint` | `LiquidTintValue` | `"accent"` under `variant="checkbox"` (`"green"` for `"switch"`) | System accent of the checked/mixed box fill, drawn from the restricted `LIQUID_COLORS` palette. An explicit `tint` always wins over the variant default. |
| `size` | `"small" \| "regular"` | `"regular"` | The `small · regular` subset of the canonical size scale. |
| `className` | `string` | — | Forwarded to the root. |
| `ref` | `Ref<HTMLButtonElement>` | — | Forwarded ref to the rendered `<button role="checkbox">` — there is no wrapper element to diverge from this type. |
| `aria-label` / `aria-labelledby` | `string` | — | Accessible name. Not strictly required when `children` supplies a visible text label, but still honored if supplied. |
| `onClick` | `MouseEventHandler<HTMLButtonElement>` | — | Documented native passthrough — fires before Toggle's internal flip; `event.preventDefault()` suppresses that click's flip and the resulting `onChange`. |

No `material` / `perf` / `asChild` — the glass material is a fixed engine
detail and the checkbox is fixed internal markup, so `asChild` composition
is out of scope (mirrors the switch/button variants).

See also the [shared props every control carries](/guide/installation#concepts).

## Controlled / uncontrolled

```tsx
// Uncontrolled
<Toggle variant="checkbox" defaultChecked aria-label="Remember me" />

// Controlled
function Example() {
  const [checked, setChecked] = useState(false)
  return (
    <Toggle variant="checkbox" checked={checked} onChange={setChecked}>
      Remember me
    </Toggle>
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows.

## Composition recipe

A tri-state "select all" checkbox driving a list of child checkboxes — the
`indeterminate` overlay lets the parent box show "some, but not all,
selected" while keeping the underlying value contract boolean:

```tsx
function SelectAll() {
  const [items, setItems] = useState([true, false, true])
  const allOn = items.every(Boolean)
  const noneOn = items.every((v) => !v)

  return (
    <>
      <Toggle
        variant="checkbox"
        checked={allOn}
        indeterminate={!allOn && !noneOn}
        onChange={(next) => setItems(items.map(() => next))}
      >
        Select all
      </Toggle>
      {items.map((on, i) => (
        <Toggle
          key={i}
          variant="checkbox"
          checked={on}
          onChange={(next) => setItems(items.map((v, j) => (j === i ? next : v)))}
        >
          Item {i + 1}
        </Toggle>
      ))}
    </>
  )
}
```

## Fidelity notes

The checkbox variant is authored design-first from Apple HIG rather than
graded against a captured simulator frame — the iOS demo-app (the project's
authentic reference, ADR-0027) ships no checkbox control, since
`CheckboxToggleStyle` is a macOS/AppKit idiom with no iOS analogue. Geometry,
the state glyphs (checkmark / dash), and the accent default were resolved
from Apple HIG documentation and library-consistency with the existing
switch/button variants, per the Phase-5 orchestrator decision to resolve
unclear spec points iOS-faithful-first, HIG-second, where no sim reference
exists at all.

The box has no sliding thumb and no liquid-lens flood/slide/contract
motion — state changes are a direct glyph swap plus a fill-color
transition, not an engine-driven gesture.

## Browser notes

No component-specific deltas beyond the catalog-wide
[browser support](/guide/browser-support) floor. The box's focus ring and
forced-colors behavior mirror the switch/button variants of the same
`Toggle` component.
