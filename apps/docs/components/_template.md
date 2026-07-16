---
title: ComponentName
ticket: LQ-NNN
status: stable
---

# ComponentName

<!--
  Per-component page template (Task B0.2 / LQ-747). Copy this file to
  `components/<slug>.md`, fill every section, and drop it in — the sidebar
  in `.vitepress/config.ts` globs `components/*.md` at build time, so no
  config edit is needed to add or update a page.

  Frontmatter:
  - title:  the component's public export name (e.g. `Toggle`).
  - ticket: the owning LQ-NNN ticket (see the component's spec.md sign-off).
  - status: `stable` | `beta` | `draft` — draft for stub pages awaiting the
    rest of this template.
-->

## Overview

One to three paragraphs: what the component is, its SwiftUI analogue (if
any), and the one behavior that defines it. Lift the opening TSDoc paragraph
from `<name>.tsx` as the starting point, then trim to consumer-facing
language — no internal implementation detail (engine internals, file
layout, checker names).

## Props

<!-- Replace with the real prop table, generated from `<Name>Props`. -->

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `…`  | `…`  | `…`     | …           |

See also the [shared props every control carries](/guide/installation#concepts)
(`className`, `ref`, `asChild`, `size`, `tint`, `material`, `perf`) — list
only the props this component adds or narrows.

## Controlled / uncontrolled

<!--
  Only for value-bearing components (spec `## Interaction` declares
  `controlled: yes`). Delete this section for non-value controls (e.g.
  Button) and say so in Overview instead.
-->

```tsx
// Uncontrolled
<ComponentName defaultValue={…} onChange={(next) => …} />

// Controlled
function Example() {
  const [value, setValue] = useState(…)
  return <ComponentName value={value} onChange={setValue} />
}
```

See the [controlled state guide](/guide/controlled-state) for the shared
`value !== undefined` convention every value-bearing control follows.

## Composition recipe

A realistic, copy-pasteable example showing the component alongside the
providers/siblings it's typically used with (`Theme`, `Material`, a
containing `Form`/`GroupBox`, etc.) — not just the minimal props example
above.

```tsx
<ComponentName /* … */>{/* … */}</ComponentName>
```

## Fidelity notes

Anything a consumer should know about how closely this renders the native
SwiftUI/HIG control — known deltas, deliberate trade-offs, motion timing
notes. Do not link or quote private reference bundles (`refs/sim/**`,
`tmp/refs/**`, sim-brief.md) — summarize in your own words only.

## Browser notes

Anything specific to this component beyond the catalog-wide
[browser support](/guide/browser-support) floor — e.g. an engine-specific
visual trade for this component's glass surface, or a keyboard/focus
behavior that differs across engines.
