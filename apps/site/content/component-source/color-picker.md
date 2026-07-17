---
title: ColorPicker
ticket: LQ-725
status: stable
---

# ColorPicker

## Overview

ColorPicker is the colour-selection control of `@liquidify/react` — the web
analogue of SwiftUI `ColorPicker(selection:supportsOpacity:)`. Its resting
form is a compact **well**: a `<button>` drawing a fixed full-hue conic
rainbow rim (component-owned system chrome, theme-invariant) around a centre
disc filled with the current colour, optionally preceded by a label.
Activating the well presents a **frosted picker sheet** — a spectrum field, a
hue control, an opacity track (present iff `supportsOpacity`), and an
editable hex field — from which the colour is chosen.

The sheet never opens a bespoke portal: it composes the shared `Popup`
primitive, which owns the portal, anchoring, `Escape` / outside-pointerdown /
focus-loss dismissal, focus restore, and the `aria-haspopup` /
`aria-expanded` / `aria-controls` linkage. Glass lives on that floating panel
only; the well itself carries no glass (the rim is a gradient, the disc a
fill).

ColorPicker is a **value-bearing control** (the colour), so it uses the
`value` / `defaultValue` / `onChange` string triad; the picker sheet's
open/close is a **separate** presentation triad (`open` / `defaultOpen` /
`onOpenChange`), mirroring Picker's menu split. It has no `size` axis (the
geometry is fixed) and no `tint` axis (the rainbow rim is fixed system
chrome, never recoloured).

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `label` | `ReactNode` | `undefined` | Visible label content — a string/number routes through the shared `Text` primitive (`color="inherit"`); an element (e.g. a `Label(systemImage:)` glyph + text) passes through unwrapped. Required for an accessible name unless an explicit `aria-label`/`aria-labelledby` is supplied. |
| `labelProps` | `LabelProps` | `undefined` | Per-instance typography override for a string/number `label`, forwarded to the internal `Text`. |
| `value` | `string` | `undefined` | Controlled current colour. Serialised as `#RRGGBB`, or `#RRGGBBAA` when `supportsOpacity`. Passing this switches ColorPicker to controlled mode. |
| `defaultValue` | `string` | `"#000000"` | Uncontrolled seed for the internal colour (ignored once `value` is supplied). |
| `onChange` | `(next: string) => void` | `undefined` | Fires with the next committed hex string on every colour commit inside the picker sheet. A same-value commit emits nothing. |
| `supportsOpacity` | `boolean` | `true` | Gates the alpha channel and the sheet's OPACITY row. |
| `labelsHidden` | `boolean` | `false` | Removes the visible label text while the accessible name persists (a visually-hidden label / `aria-label`). |
| `disabled` | `boolean` | `false` | Dims the whole control, removes it from the tab order, and suppresses all interaction (including an `open`/`defaultOpen` request). |
| `open` | `boolean` | `undefined` | Controlled open state of the picker sheet — the presentation triad, separate from the value triad. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled seed for the picker sheet's open state. |
| `onOpenChange` | `(open: boolean) => void` | `undefined` | Fires with the next open state on every open/close path of the picker sheet (well click, "X", outside tap, `Escape`, focus-loss). |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`) — ColorPicker does not carry `size`, `tint`, `material`,
`perf`, or `asChild`: the rainbow rim is fixed system chrome, the geometry is
not sizable, and the picker sheet's material is fixed internally to
`"frosted"`. `ref` forwards a `Ref<HTMLDivElement>` to the outer wrapper
`<div>` — the documented semantic root, always attached open or closed, never
the portalled sheet.

## Controlled / uncontrolled

```tsx
// Uncontrolled
<ColorPicker label="Stroke" defaultValue="#ff2d55" onChange={setColor} />

// Controlled
function Example() {
  const [color, setColor] = useState("#ff2d55")
  return <ColorPicker label="Stroke" value={color} onChange={setColor} />
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows. The
picker sheet's own open state follows the same convention independently via
`open` / `defaultOpen` / `onOpenChange`.

## Composition recipe

A labelled well with opacity disabled, opened programmatically alongside a
sibling control:

```tsx
function StrokeControls() {
  const [color, setColor] = useState("#0a84ff")
  const [open, setOpen] = useState(false)

  return (
    <GroupBox label="Stroke">
      <ColorPicker
        label="Colour"
        value={color}
        onChange={setColor}
        supportsOpacity={false}
        open={open}
        onOpenChange={setOpen}
      />
      <Button onPress={() => setOpen(true)}>Edit colour</Button>
    </GroupBox>
  )
}
```

## Fidelity notes

- The rainbow rim is fixed system chrome — a component-owned conic gradient
  that renders identically in light and dark, never themed and never
  tintable. Only the centre disc (the selected colour) varies.
- V1 ships a custom well + `Popup`-composed sheet rather than the native
  `<input type="color">`, which strips the alpha channel that
  `supportsOpacity` needs.
- The sheet's spectrum, hue, and opacity tracks are presentational in v1;
  drag-follow motion of the puck/thumbs was not captured from the simulator
  (it would mutate shared `@State`) and is deferred to a follow-up capture —
  the thumbs reuse the engine's standard lens follow in the meantime.
- Exact iOS sheet-internal parity (the Grid/Spectrum/Sliders segmented
  control, the eyedropper glyph, the preset-swatch row) is deferred; v1
  ships a spectrum + hue + opacity + hex surface adequate to select any
  colour.
- `disabled` uses the library-standard dimmed (opacity) treatment plus
  `aria-disabled` — a deliberate divergence from iOS's no-dimming disabled,
  because colour alone is not a sufficient state channel.
- The accessible value reported today is the hex string; SwiftUI's
  nearest-named-system-colour value (e.g. `azure`) is deferred.

## Browser notes

- Initial Playwright coverage captures the default labelled well
  (closed/rest, light + dark) on Chromium across the five viewport widths.
  The open-sheet × `supportsOpacity` × label-form matrix and device-emulated
  `ios`/`ipados` projects are a v0.1 follow-up.
- No engine-specific visual trade beyond the catalog-wide
  [browser support](/guide/browser-support) floor.
