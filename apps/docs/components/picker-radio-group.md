---
title: Picker (radioGroup variant)
ticket: LQ-753
status: stable
---

# Picker — `radioGroup` variant

## Overview

`Picker` is the multi-style value-selection control of `@liquidify/react` — the
web analogue of SwiftUI `Picker(…)` with its four `pickerStyle` variants:
`menu`, `wheel`, `segmented`, and `radioGroup`. This page documents the
**`radioGroup`** variant specifically (`<Picker variant="radioGroup">`), the
web analogue of SwiftUI's `.pickerStyle(.radioGroup)`.

`radioGroup` is the one Picker variant with **no glass surface and no moving
element**: a flat vertical stack of native `<input type="radio">` rows, each
followed by a text label and — only on the selected row — a trailing,
token-filled checkmark glyph, with hairline dividers between rows. This is the
**iOS checkmark-row idiom**, not the macOS leading radio-dot idiom; the choice
was resolved iOS-faithful-first (the simulator render is the fidelity oracle,
ADR-0014/ADR-0027) over the macOS `.radioGroup` HIG default. Selection is an
instant per-row indicator toggle — there is no popover, no sliding pill, and
no drum, so `data-state` is always `"idle"`.

For the other variants (`menu`, `wheel`, `segmented`) see the general
[Picker](/components/picker) page — the props, the value triad, and the
`items` model below are shared across every variant.

## Props

`radioGroup` uses the same `PickerProps` every Picker variant shares; the
props below are the ones this page's recipes exercise. See [Picker](/components/picker)
for the full cross-variant reference (`open` / `defaultOpen` / `onOpenChange` /
`placement` apply only to `menu` and are omitted here).

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `variant` | `"menu" \| "wheel" \| "segmented" \| "radioGroup"` | `"menu"` | Set to `"radioGroup"` to render the vertical checkmark-row list documented on this page. |
| `items` | `readonly PickerItem[]` | — (required) | The selectable options, rendered in row order. `PickerItem = { value: string; label: ReactNode; disabled?: boolean; icon?: ReactNode }`. At least one item is required. |
| `value` | `string` | — | Controlled selected value. Passing this switches Picker to controlled mode. |
| `defaultValue` | `string` | `items[0].value` | Uncontrolled seed for the internal selection; ignored once `value` is supplied. |
| `onChange` | `(next: string) => void` | — | Fires with the next selected item's `value` whenever the selection changes — always called, in both controlled and uncontrolled modes. |
| `disabled` | `boolean` | `false` | Dims the whole group, removes it from the tab order, and suppresses all interaction. Per-item disable is `PickerItem.disabled`. |
| `labelProps` | `LabelProps` | `{ variant: "body", color: "inherit" }` | Per-instance typography override forwarded to the internal `Text` for the row labels (ADR-0028). |
| `aria-label` | `string` | — | Accessible name for the `role="radiogroup"` root. One of `aria-label` / `aria-labelledby` is **required** — the control renders no group text of its own. |
| `aria-labelledby` | `string` | — | Accessible name via reference, alternative to `aria-label`. |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`). `radioGroup` is **non-sizable and non-tintable**
(`extends ControlProps<HTMLDivElement>`) — there is no `size`, `tint`,
`material`, or `perf` prop on any Picker variant; the accent is always
`--lq-color-accent`, and the glass material (where a variant has one) is a
fixed engine detail, not a consumer knob.

## Controlled / uncontrolled

```tsx
// Uncontrolled
<Picker
  aria-label="Priority"
  variant="radioGroup"
  items={[
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
  ]}
  defaultValue="low"
  onChange={(next) => console.log(next)}
/>

// Controlled
function PrioritySelect() {
  const [priority, setPriority] = useState("low")
  return (
    <Picker
      aria-label="Priority"
      variant="radioGroup"
      items={[
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
      ]}
      value={priority}
      onChange={setPriority}
    />
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows. A
controlled `value` that isn't present in `items` renders with **no row
checked** (never the raw value key echoed as a label).

## Composition recipe

A settings-style form field pairing the `radioGroup` variant with a
`LabeledContent` wrapper and a disabled row to show the per-item disable:

```tsx
<Theme scheme="light">
  <LabeledContent label="Notification priority">
    <Picker
      aria-label="Notification priority"
      variant="radioGroup"
      items={[
        { value: "silent", label: "Silent" },
        { value: "banner", label: "Banner" },
        { value: "alert", label: "Alert", disabled: true },
      ]}
      defaultValue="banner"
      onChange={setNotificationPriority}
    />
  </LabeledContent>
</Theme>
```

## Fidelity notes

- **No first-party iOS render exists for `.radioGroup`** — it is a
  macOS/visionOS-only SwiftUI picker style, so the simulator captured no
  authentic `.radioGroup` frame. The rendered idiom (trailing checkmark +
  hairline row dividers) is drawn from the closest available iOS single-select
  list analog and resolved **iOS-faithful-first** per ADR-0014/ADR-0027, in
  preference to the macOS leading radio-dot convention. This is a deliberate,
  documented trade-off, not a fidelity gap against a render that exists.
- **No glass surface, no motion.** Unlike `menu` (frosted popover), `segmented`
  (clear sliding pill), and `wheel` (clear center band), `radioGroup` renders
  no `GlassPrimitive` and uses no `useLiquidLens` — the selection indicator is
  a flat, token-filled checkmark. `data-state` never leaves `"idle"`.
- **Non-sizable, non-tintable.** No per-size or per-tint reference frame
  exists for this variant; it matches the rest of Picker in exposing neither
  axis. Both may be revisited if a future capture provides authentic evidence.
- Selection is conveyed by the checkmark glyph (a shape cue), never by colour
  alone (WCAG 1.4.1 / ADR-0019).

## Browser notes

Beyond the catalog-wide [browser support](/guide/browser-support) floor:

- `radioGroup` has no glass surface, so it carries none of the cross-engine
  `backdrop-filter` variance the `menu` / `segmented` / `wheel` variants do —
  its rows render pixel-identical across Chromium, WebKit, and Firefox.
- Keyboard behaviour follows the WAI-ARIA APG **Radio Group** pattern:
  arrow keys move focus **and** selection (no wrap — clamped at the first/last
  enabled row), `Space` selects the focused row, and roving tabindex keeps
  exactly one row tab-stoppable (the checked row, or the first enabled row
  when none is checked). Verified identically across Chromium, WebKit, and
  Firefox.
