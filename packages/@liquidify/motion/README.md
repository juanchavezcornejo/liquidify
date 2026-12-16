# @liquidify/motion

First-party springs, frame scheduling, and React surface morphing.

- `@liquidify/motion`: framework-independent springs and shared scheduler.
- `@liquidify/motion/react`: React 19 morph components and integration hooks.
- `@liquidify/motion/morph.css`: required morph layout and material styles.

```tsx
import { GlassEffectContainer } from "@liquidify/motion/react"
import "@liquidify/motion/morph.css"
```

The React entry works without glass, Liquidify components, or tokens.
React is an optional peer for core consumers and required for the React entry.
The React entry is a server-safe facade with explicit client implementations. Compose `GlassEffectContainer.Item` through the parent; keep callbacks and render functions in Client Components.

See [usage and integration examples](./USAGE.md).

Validate independent consumption with `pnpm --filter @liquidify/motion test:package`.

## License

Liquidify is distributed under the Apache License 2.0 with the Commons Clause v1.0. Read the [full terms](./LICENSE), including the restriction on selling the software.
