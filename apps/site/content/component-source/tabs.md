---
title: Tabs
ticket: LQ-719
status: stable
---

# Tabs

## Overview

Tabs — the floating glass tab bar of the `@liquidify/react` package.

The web analogue of SwiftUI `TabView { … }` with per-tab
`.tabItem { Label(_, systemImage:) }` and `.badge(_:)` — the iOS-26 floating
glass bottom tab bar. Exactly one tab is selected at a time; selecting a tab
reveals its content panel and glides the selection chip behind it.

Following the reference, glass appears on the moving / floating elements
only: the floating bar (`regular` material) and the gliding selection chip
(`clear` material). The tab buttons and the content panel are not glass —
the same framing as [Picker](/components/picker) and
[SegmentedControl](/components/segmented-control).

Tabs is tintable (the selected chip/label accent) but not sizable — there is
no `size` prop. It owns both the `role="tablist"` bar and the
`role="tabpanel"` region: each `items[i]` supplies `content`, and Tabs mounts
only the active panel.

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `items` | `readonly TabItem[]` | — | The tabs, rendered in order. At least one item is required. |
| `value` | `string` | — | Controlled selected-tab key. Passing this switches Tabs to controlled mode. |
| `defaultValue` | `string` | `items[0].value` | Uncontrolled seed for the internal selection (ignored once `value` is supplied). |
| `onChange` | `(value: string) => void` | — | Fires with the newly selected tab's `value` on activation. A same-value activation is a no-op (dropped, no call). |
| `disabled` | `boolean` | `false` | When `true`, the whole control is dimmed, removed from the tab order, and all interaction is suppressed. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Layout axis of the tab bar. Only `"horizontal"` is implemented in v1 — the root still stamps `data-orientation`. |
| `aria-label` | `string` | — | Accessible name for the `role="tablist"` bar. Required — Tabs has no default text label. |
| `aria-labelledby` | `string` | — | Accessible name reference for the `role="tablist"` bar, as an alternative to `aria-label`. |

### `TabItem`

| Field | Type | Description |
| ----- | ---- | ----------- |
| `value` | `string` | Stable key — the controlled value committed when this tab is selected. |
| `label` | `ReactNode` | Visible tab label, routed through `Text` (`variant="caption"`). |
| `icon` | `ReactNode` | Optional leading icon (the SwiftUI `systemImage:` analogue). |
| `badge` | `number \| string` | Optional badge value — a red notification capsule (the `.badge(_:)` analogue). |
| `disabled` | `boolean` | When `true`, this tab is greyed, ignores taps, and is keyboard-skipped. |
| `content` | `ReactNode` | The panel content Tabs mounts when this tab is selected. |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`, `asChild`, `tint`, `material`, `perf`) — Tabs accepts
`tint` but not `material`/`perf` (the glass surfaces are fixed engine
details, no public knob) and has no `size` prop.

## Controlled / uncontrolled

```tsx
// Uncontrolled — Tabs owns the selection, seeded from defaultValue
<Tabs
  aria-label="Main"
  items={[
    { value: "watch-now", label: "Watch Now", content: <WatchNow /> },
    { value: "library", label: "Library", badge: 8, content: <Library /> },
    { value: "search", label: "Search", content: <Search /> },
  ]}
  defaultValue="watch-now"
  onChange={(value) => console.log("selected", value)}
/>

// Controlled — the consumer owns the selection
function Example() {
  const [tab, setTab] = useState("watch-now")
  return (
    <Tabs
      aria-label="Main"
      items={[
        { value: "watch-now", label: "Watch Now", content: <WatchNow /> },
        { value: "library", label: "Library", badge: 8, content: <Library /> },
        { value: "search", label: "Search", content: <Search /> },
      ]}
      value={tab}
      onChange={setTab}
    />
  )
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows.

## Composition recipe

A typical app-shell layout: `Tabs` as the primary navigation surface over a
tinted `Material`/`Backdrop` ambient, with icons and a badge on one tab.

```tsx
import { Tabs } from "@liquidify/react"

function AppShell() {
  const [tab, setTab] = useState("watch-now")

  return (
    <Tabs
      aria-label="Main"
      tint="accent"
      value={tab}
      onChange={setTab}
      items={[
        {
          value: "watch-now",
          label: "Watch Now",
          icon: <PlayIcon />,
          content: <WatchNowScreen />,
        },
        {
          value: "library",
          label: "Library",
          icon: <BooksIcon />,
          badge: 8,
          content: <LibraryScreen />,
        },
        {
          value: "search",
          label: "Search",
          icon: <SearchIcon />,
          content: <SearchScreen />,
        },
      ]}
    />
  )
}
```

## Fidelity notes

- Glass is restricted to the floating bar and the gliding selection chip —
  matching the sim reference's iOS-26 floating tab bar, where the tab
  buttons and content panel sit outside the glass surface.
- The selection chip's target offset is measured off live layout (the
  selected tab button's box relative to the indicator track), not an even
  `barWidth / itemCount` split — so it tracks the bar's padding and inter-tab
  gap tokens exactly, including on the first glide after mount.
- `prefers-reduced-motion` is honoured by the underlying glass/lens engine —
  the chip cuts to its new position instead of gliding. No Tabs-specific
  motion logic.
- Badges pin to the icon's top-right corner when an icon is present; with no
  icon, the badge trails the label inline instead.

## Browser notes

Beyond the catalog-wide [browser support](/guide/browser-support) floor:

- Keyboard follows the WAI-ARIA APG Tabs pattern with automatic activation:
  `ArrowLeft`/`ArrowRight` move the roving focus and select immediately
  (clamping at the ends and skipping disabled tabs), `Home`/`End` jump to the
  first/last enabled tab, and `Enter`/`Space` activate the focused tab. This
  is consistent across engines.
- The gliding chip animation relies on the same liquid-lens controller as
  SegmentedControl and Picker's segmented style; engines that fall back to
  the reduced-fidelity glass path (see browser-support notes) still get
  correct selection state, only a plainer chip transition.
