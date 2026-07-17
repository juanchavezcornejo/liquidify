---
title: Tooltip
ticket: LQ-749
status: stable
---

# Tooltip

## Overview

Tooltip is the anchored glass help label of `@liquidify/react` — the web
analogue of Apple's `.help(_:)` modifier (macOS help tags, iPadOS pointer
tool tips; iOS itself has no tooltip primitive, so the component is
design-driven from the HIG). It shows a short, **non-interactive**
description beside its trigger: after a hover delay on fine pointers, or
immediately on keyboard focus. It hides on blur, on `Escape` (focus stays on
the trigger), or when the pointer leaves both the trigger and the label —
and the pointer may travel across the gap onto the label without dismissing
it (WCAG 1.4.13: hoverable, dismissable, persistent).

Unlike [Popover](/components/popover), a Tooltip is a *description*, not an
operable popup: the panel is `role="tooltip"`, the trigger references it
with `aria-describedby` only while shown, and none of the disclosure ARIA
(`aria-haspopup` / `aria-expanded` / `aria-controls`) is stamped. Clicking
the trigger activates the underlying control — never the tooltip. On
touch / coarse-pointer environments the hover path is suppressed entirely;
keyboard and assistive-tech focus still shows the label.

The label must stay non-interactive: a focusable element inside `label`
triggers a dev-only warning — reach for a [Popover](/components/popover)
when the content needs buttons or links.

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `label` | `ReactNode` | — | The tooltip's short text body — mirrors `.help`'s single text argument. Must contain no focusable elements. |
| `trigger` | `ReactNode` | — | The anchored element, merged onto the internal trigger seam via `asChild`. |
| `placement` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Which trigger edge the label sits on; collision auto-flip applies. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Cross-axis alignment of the label against the trigger. |
| `delay` | `number` | `500` | Hover-open delay in milliseconds; keyboard focus opens immediately. |
| `open` | `boolean` | — | Controlled open state (`open !== undefined` switches to controlled mode). |
| `defaultOpen` | `boolean` | `false` | Uncontrolled seed for the open state. |
| `onOpenChange` | `(open: boolean) => void` | — | Fires with the next boolean on every show/hide path. |
| `material` | `"frosted" \| "regular" \| "clear"` | `"frosted"` | Glass material of the label surface. |
| `ref` | `Ref<HTMLDivElement>` | — | Forwarded to the semantic root — the portalled `role="tooltip"` panel; attached while shown, `null` while hidden. |

See also the [shared props every control carries](/guide/installation#concepts) —
list above covers only what Tooltip adds or narrows.

## Controlled and uncontrolled

Uncontrolled — the component owns visibility; hover and focus drive it:

```tsx
import { Button, Tooltip } from "@liquidify/react"

<Tooltip label="Wi-Fi settings" trigger={<Button variant="plain">Info</Button>} />
```

Controlled — the parent owns visibility (`open !== undefined`); the
component reports every show/hide request through `onOpenChange` without
mutating its own state:

```tsx
const [open, setOpen] = useState(false)

<Tooltip
  label="Saved to your library"
  open={open}
  onOpenChange={setOpen}
  trigger={<Button variant="plain">Save</Button>}
/>
```

## Composition

A tooltip on an icon-only control gives pointer and keyboard users the
name the icon alone doesn't spell out (the accessible name itself should
still come from `aria-label` — `aria-describedby` supplements, never
replaces, the name):

```tsx
<Tooltip
  label="Search settings"
  placement="bottom"
  trigger={
    <Button variant="plain" aria-label="Search settings">
      <Icon name="magnifyingglass" />
    </Button>
  }
/>
```

## Fidelity notes

Design-driven (no iOS simulator reference exists for a tooltip): the glass
label follows the anchored-surface family — the same portal, positioning,
caret, and frosted material as Popover — at caption scale with a tight
symmetric inset. Light scheme renders the classic help-tag light bubble;
dark scheme a translucent dark bubble with white caption text.

## Browser notes

Behavior verified in Chromium, WebKit, and Firefox. The hover-open delay is
a JS timer (`delay` prop); the show/hide paths are pointer-independent on
keyboard focus, so assistive tech never waits on the delay. Under
`(pointer: coarse)` / `(hover: none)` the hover path is disabled by design.
