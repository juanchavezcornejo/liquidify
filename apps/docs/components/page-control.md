---
title: PageControl
ticket: LQ-715
status: stable
---

# PageControl

## Overview

PageControl is the bare page-indicator dot row of `@liquidify/react`. It is the
web analogue of the index overlay SwiftUI synthesises for
`TabView { … }.tabViewStyle(.page)` (backed by `UIPageControl`): a horizontal
row of neutral dots — one per page, the current one enlarged and brightened —
that reports and drives the active page index. It renders no paged content of
its own; the caller owns the pages and any `aria-controls` wiring to them.

The DOM root is a focus-managing `<div role="tablist">` (WAI-ARIA APG Tabs,
horizontal, automatic activation): each dot is a `<button role="tab">`
carrying `aria-selected`, a stable deterministic id (`${id}-tab-${i}`), and a
"Page N of M" accessible name. Selection is conveyed by **size + brightness**,
never colour — there is no `tint` axis. The single glass surface is the
optional frosted backing plate (gated by `backgroundDisplay`); the root itself
draws no material.

PageControl is a non-sizable interactive control — it carries no `size` /
`tint` / `material` / `perf` props. The controlled triad is the library-wide
value-bearing `value` / `defaultValue` / `onChange`, not a domain
`page` / `onPageChange` pair.

## Props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `count` | `number` | — | Total number of pages (`UIPageControl.numberOfPages`). Required. |
| `value` | `number` | — | Controlled current page index (0-based). |
| `defaultValue` | `number` | `0` | Uncontrolled seed for the current page index. |
| `onChange` | `(index: number) => void` | — | Fires with the next 0-based index whenever the page changes. |
| `indexDisplay` | `"always" \| "automatic" \| "never"` | `"automatic"` | Whether the dot row renders. `automatic` hides a single page unless `hidesForSinglePage` is `false`. |
| `backgroundDisplay` | `"always" \| "interacting" \| "automatic" \| "never"` | `"automatic"` | Whether/when the frosted backing plate renders. Maps SwiftUI `PageIndexViewStyle.BackgroundDisplayMode`. Only `"always"` currently renders the plate; `"interacting"`'s live-scrub reveal is a follow-up. |
| `hidesForSinglePage` | `boolean` | `true` | Hide the row when `count === 1` under `indexDisplay="automatic"`. |
| `allowsContinuousInteraction` | `boolean` | `true` | Enables press-drag scrubbing across the dot row. |
| `disabled` | `boolean` | `false` | Disables the whole control. |
| `id` | `string` | — | Base id for the deterministic per-dot ids (`${id}-tab-${i}`). |
| `aria-label` | `string` | — | Required accessible name (the tablist renders no visible label). |
| `aria-labelledby` | `string` | — | Required accessible name via reference (alternative to `aria-label`). |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`) — PageControl is non-sizable and carries no
`size` / `tint` / `material` / `perf` (ADR-0023, ADR-0019).

## Controlled / uncontrolled

```tsx
// Uncontrolled
<PageControl count={4} aria-label="Onboarding" defaultValue={0} onChange={(next) => console.log(next)} />

// Controlled
function Example() {
  const [page, setPage] = useState(0)
  return <PageControl count={4} aria-label="Onboarding" value={page} onChange={setPage} />
}
```

An out-of-range `value` / `defaultValue` clamps into `[0, count − 1]` with a
dev-mode console warning. See the
[controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows.

## Composition recipe

A typical onboarding carousel: the paged content lives in its own container,
and `PageControl` drives + reflects which page is current. The composing app
owns the swipe/scroll behaviour and any `aria-controls` wiring to the panels.

```tsx
function Onboarding() {
  const [page, setPage] = useState(0)
  const pages = ["Welcome", "Features", "Get started"]

  return (
    <div>
      <div aria-live="polite">{pages[page]}</div>
      <PageControl
        count={pages.length}
        aria-label="Onboarding progress"
        value={page}
        onChange={setPage}
        backgroundDisplay="always"
      />
    </div>
  )
}
```

## Fidelity notes

- Selection reads by dot size + brightness only — there is deliberately no
  colour/tint cue, matching the system-neutral `UIPageControl` indicator.
- The frosted backing plate is the only glass surface in the component; the
  dot row itself draws no material.
- `backgroundDisplay="interacting"` (SwiftUI's `.interactive` reveal-on-scrub
  mode) currently resolves like `"automatic"`/`"never"` — no plate at rest.
  The live-scrub reveal is a tracked follow-up, not yet implemented.
- Keyboard follows the WAI-ARIA APG Tabs pattern: wrapping Left/Right arrows,
  Home/End, automatic activation that moves focus with the active dot.

## Browser notes

No engine-specific visual trades beyond the catalog-wide
[browser support](/guide/browser-support) floor. The frosted backing plate
uses the same glass engine as every other component's `frosted` material.
