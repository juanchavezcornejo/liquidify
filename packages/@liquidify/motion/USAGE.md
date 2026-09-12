# Motion usage

First-party springs, frame scheduling, and React surface morphing.

- `@liquidify/motion`: framework-independent spring integrator and shared scheduler.
- `@liquidify/motion/react`: React 19 morph components and surface integration hooks.
- `@liquidify/motion/morph.css`: required morph layout and material styles.

The React entry does not depend on `@liquidify/glass`, `@liquidify/react`, or tokens.
React is an optional peer for core consumers and required for the React entry.
Only the React entry is marked `"use client"`; importing the core schedules no frames.

Run `pnpm --filter @liquidify/motion test:package` to pack and check the exported
files, independent consumption, and client boundaries outside the workspace.

## Independent React usage

```tsx
import { useState } from "react"
import {
  GlassMorphBoundary,
  GlassMorphGroup,
  GlassMorphItem,
  useGlassMorphSurface,
} from "@liquidify/motion/react"
import "@liquidify/motion/morph.css"

function Action({ children }: { children: React.ReactNode }) {
  const ref = useGlassMorphSurface<HTMLButtonElement>()
  return (
    <button ref={ref} type="button">
      <GlassMorphBoundary>{children}</GlassMorphBoundary>
    </button>
  )
}

export function Actions() {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? "Collapse" : "Expand"}
      </button>
      <GlassMorphGroup className="actions" transitionKey={expanded}>
        <GlassMorphItem morphId="origin" sourceId="copy" present={!expanded}>
          <Action>Actions</Action>
        </GlassMorphItem>
        <GlassMorphItem morphId="copy" sourceId="origin" present={expanded}>
          <Action>Copy</Action>
        </GlassMorphItem>
        <GlassMorphItem morphId="paste" sourceId="origin" present={expanded}>
          <Action>Paste</Action>
        </GlassMorphItem>
      </GlassMorphGroup>
    </>
  )
}
```

CSS owns placement. For example, `.actions { display: flex; gap: 32px; }`
provides enough room to separate surfaces with the default 16px connection distance.
The default decorative material uses browser system colors and supports
`--lq-morph-fill` and `--lq-morph-blur` overrides.

## Liquidify glass

Liquidify Button, ControlGroup, Panel, and TextField enroll automatically.
To use the glass renderer, pass `materialComponent={GlassPrimitive}` imported
from `@liquidify/glass`, alongside that package's CSS and your component styles.
Keep custom renderer components stable and forward the supplied `ref`,
`className`, and accessibility props to one material host.

Use `sourceId` for a deterministic split origin and merge destination,
`keepMounted` to retain drafts, and `returnFocusRef` when focus should return
to an external control. Keep each item mounted while its exit runs.
Interrupted transitions continue from the current geometry; reduced motion
settles immediately. Each item accepts one enrolled surface. Wrap that surface's
children with `GlassMorphBoundary` to keep nested surfaces independent.
