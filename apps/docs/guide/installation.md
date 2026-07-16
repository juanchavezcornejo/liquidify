# Installation

`@liquidify/react` renders Apple's Liquid Glass material — CSS and SVG only,
no canvas, no WebGL, no backdrop capture. It ships accessible, token-driven
controls built on a four-layer glass engine (`@liquidify/glass`).

## Install

::: code-group

```sh [pnpm]
pnpm add @liquidify/react
```

```sh [npm]
npm install @liquidify/react
```

```sh [yarn]
yarn add @liquidify/react
```

:::

React 19 is a peer dependency (`react` and `react-dom` 19+).

## Quick start

Controls work zero-config — a bare `<Button>` auto-mounts the shared SVG
filter host and inherits library defaults. `Theme` is re-exported from
`@liquidify/react` (it lives in `@liquidify/glass`), so the zero-config quick
start needs no second install.

```tsx
import { Button, Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"

function App() {
  return (
    <Theme type="dark">
      <Button variant="borderedProminent">Hello, Liquid Glass</Button>
    </Theme>
  )
}
```

The three optional providers from `@liquidify/glass` scope defaults for a
subtree: `Theme` (colour scheme), `Material` (glass clarity + an explicit
engine mount point), and `Backdrop` (how volatile the content behind the
glass is).

```tsx
import { Theme, Material, Backdrop } from "@liquidify/glass"
import { Button } from "@liquidify/react"
import "@liquidify/react/styles.css"

export function App() {
  return (
    <Theme type="dark">
      <Material default="regular">
        <Backdrop type="low">
          <Button variant="borderedProminent" size="regular" tint="blue" onClick={save}>
            Save changes
          </Button>
        </Backdrop>
      </Material>
    </Theme>
  )
}
```

A control reads `prop ?? <provider default> ?? library default`, so any prop
you set on the component itself always wins over the enclosing scope.

## Concepts

**Providers.** All three (`Theme`, `Material`, `Backdrop`) are optional and
nestable; the innermost scope wins.

| Provider   | Prop      | Vocabulary                   | Default   |
| ---------- | --------- | ----------------------------- | --------- |
| `Theme`    | `type`    | `light · dark · system`       | `light`   |
| `Material` | `default` | `frosted · regular · clear`   | `regular` |
| `Backdrop` | `type`    | `static · low · high`         | `low`     |

**Sizes — `mini · small · regular · large · xlarge`.** The canonical
`SIZE_SCALE` (ADR-0018). A component implements only the subset it needs and
narrows the type; `regular` is the default.

**Shared props base.** Every control's props extend `LiquidComponentProps`
(ADR-0021), so the same axes are available on every component without
per-control docs:

| Prop        | Purpose                                                            |
| ----------- | ------------------------------------------------------------------- |
| `className` | Merge extra classes; override any `--lq-*` token per instance.      |
| `ref`       | Forwarded ref to the rendered element (native root or `asChild`).    |
| `asChild`   | Radix-style Slot composition — merge the surface onto a child.       |
| `size`      | A value from the `SIZE_SCALE` vocabulary.                            |
| `tint`      | The system-accent colour (the SwiftUI `.tint(_:)` analogue).         |
| `material`  | Glass clarity forwarded to the engine.                                |
| `perf`      | Glass perf budget (`low`/`high`) forwarded to the engine.             |

`tint` is orthogonal to a component's `variant`: any variant can carry any
accent. `variant` chooses the surface treatment; `tint` recolours the accent
it draws.

## Next

- [CSS setup](/guide/css-setup) — importing `styles.css` and the token cascade.
- [Controlled state](/guide/controlled-state) — the controlled/uncontrolled
  convention shared by every value-bearing control.
- [Browser support](/guide/browser-support) — the supported engine floor and
  what each engine renders.
