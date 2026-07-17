---
title: Banner
ticket: LQ-751
status: stable
---

# Banner

## Overview

Banner is the inline, non-modal status / notification bar of the
`@liquidify/react` package. It renders a persistent, in-flow glass bar that
surfaces a short status or notification without blocking the page: a leading
**status glyph**, a **title**, an optional secondary **message**, an optional
trailing row of **actions**, and an optional **dismiss** control.

Unlike `Alert`, Banner is **non-modal** — no scrim, no focus trap, no
centering, no `Overlay` composition; it lives in normal document flow and
owns its own semantic root directly. There is no one-to-one SwiftUI `Banner`
initialiser — it is the design-driven analogue of a SwiftUI `Label` +
system status `Image(systemName:)` presented as a notification bar (see the
prop table below for the closest SwiftUI construct per prop).

Banner is a **presentational surface** — a consumer may choose the bar's
glass `material`, but it carries no `size` and no `value`; it exposes only
the presentation (open) triad.

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `title` | `string` | — (required) | The bar's primary text; the `aria-labelledby` target and accessible name. |
| `message` | `string \| ReactNode` | `undefined` | Optional secondary copy; the `aria-describedby` target. |
| `icon` | `string \| ReactNode` | `undefined` | Leading status glyph. When omitted, a status-default glyph is derived from `status`. |
| `status` | `"info" \| "success" \| "warning" \| "error" \| "neutral"` | `"info"` | Severity axis — selects the default glyph + accent colour (glyph/edge only, never a full-surface wash) and the derived a11y `role`. |
| `actions` | `readonly BannerAction[]` | `undefined` | Trailing action row, keyed by each action's stable `id`. See `BannerAction` below. |
| `dismissible` | `boolean` | `true` | Renders the trailing `xmark` dismiss control. |
| `live` | `boolean` | `true` | When `false`, the banner is a static, labelled `role="region"` (not a live region) — for banners present at page load rather than dynamically raised. |
| `open` | `boolean` | `undefined` | Controlled open state. Passing it switches Banner to controlled mode. |
| `defaultOpen` | `boolean` | `true` | Uncontrolled seed for the open state — a banner passed no `open` renders visible. |
| `onOpenChange` | `(open: boolean) => void` | `undefined` | Fires with the next boolean on every close path (the dismiss control, or a `closesOnPress` action). |
| `labelProps` | `LabelProps` | `undefined` | Per-instance typography override for the title, spread last over the computed default. |
| `messageProps` | `LabelProps` | `undefined` | Per-instance typography override for the message, spread last over the `footnote`/`secondary` default. |
| `dismissLabel` | `string` | `"Dismiss"` | Accessible name override for the dismiss control. |
| `id` | `string` | `undefined` | Native `id` forwarded to the bar root. |
| `ref` | `Ref<HTMLDivElement>` | `undefined` | Forwarded to the rendered bar `<div>`; attached while `open` and `null` while dismissed. |

`BannerAction` (each entry in `actions`):

| Field | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `id` | `string` | — (required) | Stable, consumer-supplied identity — the React key and collection identity, never derived from `role`/`label`. A duplicate `id` is a dev-time error. |
| `label` | `string` | — (required) | The visible button label (also its accessible name). |
| `role` | `"default" \| "cancel" \| "destructive"` | `"default"` | Semantic role: `default` (plain), `cancel` (bold), `destructive` (red). |
| `onPress` | `() => void` | `undefined` | Runs when the action is activated. Fires at most once per press. |
| `disabled` | `boolean` | `false` | Disables the action — dimmed, not focusable, not activatable. |
| `closesOnPress` | `boolean` | `false` | When `true`, `onPress` runs then `onOpenChange(false)` fires once, in that order. Banner actions do not auto-close by default (unlike `Alert`). |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`, `material`, `perf`) — Banner is not sizable and carries
no `tint`; geometry is content-driven and severity/colour is driven by `status`.

## Controlled / uncontrolled

Banner's presentation (open) triad follows the same `value !== undefined`
convention as a value-bearing control's `value`/`onChange` triad, applied to
`open` instead:

```tsx
// Uncontrolled — a banner passed no `open` renders visible by default
<Banner
  title="Upload failed"
  message="Check your connection and try again."
  status="error"
  actions={[{ id: "retry", label: "Retry", onPress: retry }]}
/>

// Controlled
function Example() {
  const [open, setOpen] = useState(true)
  return (
    <Banner
      title="Upload failed"
      message="Check your connection and try again."
      status="error"
      open={open}
      onOpenChange={setOpen}
      actions={[{ id: "retry", label: "Retry", onPress: retry }]}
    />
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
convention every stateful control follows.

## Composition recipe

A realistic banner sitting above page content, with a status severity, a
secondary message, one action, and a dismiss control:

```tsx
<div className="page-notifications">
  <Banner
    title="Your plan is expiring soon"
    message="Renew before July 31 to keep uninterrupted access."
    status="warning"
    actions={[
      { id: "renew", label: "Renew", role: "default", onPress: renewPlan },
      { id: "later", label: "Not now", role: "cancel", closesOnPress: true },
    ]}
    onOpenChange={setBannerOpen}
  />
  <Form>{/* page content */}</Form>
</div>
```

## Fidelity notes

There is no `BannerDemo.swift` in the demo-app reference and no SwiftUI
`Banner` type — Banner is design-driven, synthesised from the closest Apple
vocabulary (`Label(_:systemImage:)`, `Image(systemName:)` status glyphs, and
glass materials) plus the WAI-ARIA APG *Alert* pattern and the library's own
`Alert` / `EmptyState` presentational precedents. Status glyphs are
self-drawn placeholders on a shared `0 0 24 24` viewBox, not Apple SF Symbol
paths — a full glyph library is a follow-up. The `warning` severity resolves
to system orange (matching iOS `.systemOrange`), not yellow. Severity is
carried by glyph shape and title text only, never colour alone; a visually
hidden severity prefix in the accessible name is deferred to a future
release. Timed auto-dismiss and a toast/transient presentation are out of
scope for v1 — Banner is strictly inline-in-flow and persistent until
explicitly dismissed.

## Browser notes

Glass lives on the bar surface only — the action and dismiss buttons are
flat tonal pills, so they carry no engine-specific backdrop-filter trade-offs
of their own. On coarse pointers (`(pointer: coarse) and (hover: none)`) the
hit target of each action/dismiss button clamps up to the touch minimum, as
with `Alert`. Initial Playwright coverage captures the open `info` banner
(title + message + one action + dismiss, light + dark) on Chromium across
five viewport widths, plus per-severity and `action-disabled` baselines;
device-emulated `ios`/`ipados` projects are a v0.1 follow-up, consistent with
`Toggle`.
