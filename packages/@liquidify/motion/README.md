# @liquidify/motion

First-party springs, frame scheduling, and React surface morphing.

- `@liquidify/motion`: framework-independent springs and shared scheduler.
- `@liquidify/motion/react`: React 19 morph components and integration hooks.
- `@liquidify/motion/morph.css`: required morph layout and material styles.

```tsx
import { GlassMorphGroup, GlassMorphItem } from "@liquidify/motion/react"
import "@liquidify/motion/morph.css"
```

The React entry works without glass, Liquidify components, or tokens.
React is an optional peer for core consumers and required for the React entry.
Only the React entry is marked `"use client"`.

See [usage and integration examples](./USAGE.md).

Validate independent consumption with `pnpm --filter @liquidify/motion test:package`.
