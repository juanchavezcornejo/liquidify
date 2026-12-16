# @liquidify/react

React components that render Apple's Liquid Glass material — CSS and SVG only,
no canvas, no WebGL, no backdrop capture.

`@liquidify/react` ships accessible, token-driven controls built on a four-layer
glass engine (`@liquidify/glass`). Every surface composites SVG refraction, a
`backdrop-filter` frost, and a specular tint from `var(--lq-*)` design tokens —
SSR-safe, tree-shakeable, and theme-correct out of the box.

## Install

```sh
pnpm add @liquidify/react
```

```sh
npm install @liquidify/react
# or: yarn add @liquidify/react
```

React 19 is a peer dependency. Import the stylesheet once at your app root — it
bundles the component styles, the glass engine, and the design-token cascade:

```ts
import "@liquidify/react/styles.css"
```

## Quick start

Controls work zero-config — a bare `<Button>` auto-mounts the shared SVG filter
host and inherits library defaults. The three optional providers from
`@liquidify/glass` scope those defaults for a subtree: `Theme` (colour scheme),
`Material` (glass clarity + an explicit engine mount point), and `Backdrop`
(how volatile the content behind the glass is).

```tsx
import { Theme, Material, Backdrop } from "@liquidify/glass"
import { Button } from "@liquidify/react"
import "@liquidify/react/styles.css"

export function App() {
  return (
    <Theme type="dark">
      <Material default="regular">
        <Backdrop type="low">
          <Button aria-label="Save changes" variant="borderedProminent" size="regular" tint="blue" onClick={save}>
            Save changes
          </Button>
        </Backdrop>
      </Material>
    </Theme>
  )
}
```

A control reads `prop ?? <provider default> ?? library default`, so any prop you
set on the component itself always wins over the enclosing scope.

## Concepts

**Providers (`@liquidify/glass`).** All three are optional and nestable; the
innermost scope wins.

| Provider   | Prop      | Vocabulary                    | Default  |
| ---------- | --------- | ----------------------------- | -------- |
| `Theme`    | `type`    | `light · dark · system`       | `light`  |
| `Material` | `default` | `frosted · regular · clear`   | `regular`|
| `Backdrop` | `type`    | `static · low · high`         | `low`    |

`Theme` sets `color-scheme` on a `display: contents` wrapper so every
`light-dark(…)` token resolves correctly with no re-render. `Material` scopes
the default glass clarity and gives apps an explicit mount point near the root.
`Backdrop` is a perf declaration — it renders no DOM and tells the engine how
often the content behind the glass changes.

**Materials — `frosted · regular · clear`.** The glass clarity axis. Resolved by
the engine through the chain `prop ?? <Material default> ?? "regular"`.

**Sizes — `mini · small · regular · large · xlarge`.** The canonical
`SIZE_SCALE` (ADR-0018). A component implements only the subset it needs and
narrows the type; `regular` is the default.

**Shared props base.** Every control's props extend `LiquidComponentProps`
(ADR-0021), so the same axes are available on every component without per-control
docs:

| Prop        | Purpose                                                           |
| ----------- | ---------------------------------------------------------------- |
| `className` | Merge extra classes; override any `--lq-*` token per instance.   |
| `ref`       | Forwarded ref to the rendered element (native root or `asChild`).|
| `asChild`   | Radix-style Slot composition — merge the surface onto a child.   |
| `size`      | A value from the `SIZE_SCALE` vocabulary.                        |
| `tint`      | The system-accent colour (the SwiftUI `.tint(_:)` analogue).     |
| `material`  | Glass clarity forwarded to the engine.                           |
| `perf`      | Glass perf budget (`low`/`high`) forwarded to the engine.        |

`tint` is the system-accent colour axis (`LiquidTintValue`: the restricted
13-colour `LIQUID_COLORS` palette — `red · blue · green · …` — plus `"accent"`)
and is **orthogonal to a component's `variant`**: any variant can carry any
accent. `variant` chooses the surface treatment; `tint` recolours the accent it
draws. `tint="accent"` follows the app-configurable system accent
(`--lq-color-accent`) — override that token (e.g. via `LiquidTokenProvider`) to
rebrand every accent-tinted control at once; the named hues stay fixed.

## Browser support

| Engine  | Minimum |
| ------- | ------- |
| Safari  | 17.5    |
| iOS     | 17.5    |
| Chrome  | 123     |
| Edge    | 123     |
| Firefox | 121     |

Floor driven by `light-dark()`, `backdrop-filter`, container queries, and CSS
nesting — `light-dark()` is the binding constraint (Chrome 123 / Safari 17.5). Canonical
list in root `package.json#browserslist`. Chrome/Blink renders the full stack
including the L1 backdrop warp; Safari and Firefox no-op `url()` filters inside
`backdrop-filter`, so they deliver frost + static specular with no warp — an
accepted trade, not a bug.

## Documentation

The component catalog (Storybook) is the canonical reference for each control's
props, variants, and states. See `CLAUDE.md` for the per-component pipeline and
`docs/adr/` for the architectural decisions behind the engine and API surface.

## Development

- `pnpm install`
- `pnpm run setup` — install git hooks
- `pnpm run check --stage pre-commit` — fast checks
- `pnpm run check --stage pre-push` — full verification

## License

Liquidify is distributed under the Apache License 2.0 with the Commons Clause v1.0. Read the [full terms](./LICENSE), including the restriction on selling the software.
