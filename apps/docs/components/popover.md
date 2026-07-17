---
title: Popover
ticket: LQ-726
status: stable
---

# Popover

## Overview

Popover is the anchored, caret-bearing free-form disclosure of the
`@liquidify/react` package — the web analogue of SwiftUI
`.popover(isPresented:attachmentAnchor:arrowEdge:content:)`. It renders a
floating glass bubble anchored to its trigger, **with a caret nub** pointing
back at the anchor (contrast [ActionSheet](/components/action-sheet), which
shares the same underlying primitive but hides its caret and takes structured
`actions[]` instead of free-form content).

Popover is a **non-modal** disclosure: no scrim, no focus trap. It dismisses
on an outside pointer-down, `Escape` (focus returns to the trigger), or focus
leaving the panel — the page beneath stays live throughout. It is a
presentational surface, not a value-bearing control: there is no `value` /
`checked` axis, only the open-state presentation triad (`open` /
`defaultOpen` / `onOpenChange`).

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `trigger` | `ReactNode` | — | The element that opens the popover, merged onto the internal trigger seam via `asChild`. |
| `children` | `ReactNode` | — | Free-form body of the bubble. |
| `placement` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Which side of the trigger the bubble sits on — the caret follows. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Cross-axis alignment of the bubble against the trigger. |
| `open` | `boolean` | — | Controlled open state. Passing it switches Popover to controlled mode. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled seed for the open state. |
| `onOpenChange` | `(open: boolean) => void` | — | Fires with the next open state on every open/close path (trigger click, outside tap, `Escape`, focus-loss). |
| `aria-label` | `string` | `"Popover"` | Accessible name of the panel. Defaulted only when neither `aria-label` nor `aria-labelledby` is supplied. |
| `aria-labelledby` | `string` | — | Id of the element labelling the panel, as an alternative to `aria-label`. |

There is no `variant` and no `tint` — the bubble's shape is driven by
content, and the base surface carries no accent.

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`, `asChild`, `size`, `tint`, `material`, `perf`) — Popover
accepts `material` and `perf` (the bubble's glass surface, default
`"frosted"`) but has no `size` or `tint` prop; the public `ref` targets the
portalled `role="dialog"` glass panel, attached while open and `null` while
closed.

## Controlled / uncontrolled

```tsx
// Uncontrolled — Popover owns the open state, seeded from defaultOpen
<Popover trigger={<Button>Details</Button>} defaultOpen={false}>
  <Text>Free-form popover content.</Text>
</Popover>

// Controlled — the consumer owns the open state
function Example() {
  const [open, setOpen] = useState(false)
  return (
    <Popover trigger={<Button>Details</Button>} open={open} onOpenChange={setOpen}>
      <Text>Free-form popover content.</Text>
    </Popover>
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows — Popover
applies the identical convention to its `open` presentation triad.

## Composition recipe

A typical info-bubble anchored above a toolbar button, with a small form
inside and an explicit accessible name (since the body has no heading):

```tsx
import { Popover, Button, Text } from "@liquidify/react"

function ShareButton() {
  const [open, setOpen] = useState(false)

  return (
    <Popover
      trigger={<Button variant="glass">Share</Button>}
      open={open}
      onOpenChange={setOpen}
      placement="top"
      align="end"
      aria-label="Share options"
    >
      <Text variant="headline">Share this item</Text>
      <Text variant="caption">Anyone with the link can view it.</Text>
    </Popover>
  )
}
```

## Fidelity notes

- The bubble is a rounded-rect frosted glass card tracking system appearance
  (bright near-white frosted in light, charcoal/graphite frosted in dark),
  matching the sim's iOS-26 `.popover` bubble.
- The caret nub is a solid surface tinted to the bubble colour, not a glass
  surface — glass is restricted to the bubble panel itself (the engine's
  moving-element rule).
- The bubble carries a content-floor minimum width so a short body still
  reads as a bubble rather than shrink-wrapping to a sliver, mirroring the
  SwiftUI `.frame(minWidth: 220)` sizing of the reference.
- SwiftUI's `arrowEdge` names the *bubble* edge the caret sits on; the React
  `placement` prop names the *trigger* side the panel sits on. These are
  inverted namings for the same physical layout — `arrowEdge: .top` in
  SwiftUI corresponds to `placement="bottom"` here.
- SwiftUI's compact-width adaptation to a sheet has no web analogue in v1 —
  Popover always renders as an anchored popover regardless of viewport size.

## Browser notes

Beyond the catalog-wide [browser support](/guide/browser-support) floor:

- Dismissal on focus leaving the panel (Tab-out or a programmatic blur to an
  outside node) is consistent across engines and is the same non-modal path
  as `Escape` — both restore focus to the trigger.
- On coarse pointers (`(pointer: coarse) and (hover: none)`), the trigger's
  hit target clamps up to the platform touch minimum; the bubble itself is
  unaffected.
- The bloom-in/out motion (a single-axis scale + fade along the `placement`
  direction) collapses to an instant show/hide under
  `prefers-reduced-motion: reduce`, handled by the shared glass engine with
  no component-specific logic.
