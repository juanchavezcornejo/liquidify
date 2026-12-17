<p align="center">
  <a href="https://liquidify.dev"><img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">@liquidify/glass</h1>

<p align="center">Give React surfaces a clear, regular or frosted finish.</p>

<p align="center">
  <a href="https://liquidify.dev/docs/developing-and-support/glass"><strong>Package guide</strong></a> ·
  <a href="https://liquidify.dev/docs/styling-and-theming/materials">Materials</a> ·
  <a href="https://liquidify.dev/docs/components/panel">Panel</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@liquidify/glass"><img src="https://img.shields.io/npm/v/@liquidify/glass" alt="@liquidify/glass npm version"></a>
  <a href="https://www.npmjs.com/package/@liquidify/glass"><img src="https://img.shields.io/npm/dm/@liquidify/glass" alt="@liquidify/glass monthly npm downloads"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-20232a?logo=react&amp;logoColor=61DAFB" alt="React 19"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0%20%2B%20Commons%20Clause-blue" alt="License: Apache 2.0 with the Commons Clause"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml"><img src="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml/badge.svg?branch=main" alt="Liquidify CI on main"></a>
</p>

<picture>
  <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/glass-mobile-dark.webp">
  <source media="(max-width: 540px)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/glass-mobile-light.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/glass-dark.webp">
  <img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/glass-light.webp" width="100%" alt="The same River trail card with clear, regular and frosted glass over a blue and green background.">
</picture>

The three route cards share the same markup. Only the material changes. Choose clear glass to keep the scenery visible, or try frosted glass when details compete with the text.

## Installation

Use React and React DOM 19. Install the latest release in your app directory.

### npm

```bash
npm install @liquidify/glass @liquidify/tokens
```

### pnpm

```bash
pnpm add @liquidify/glass @liquidify/tokens
```

### Yarn

```bash
yarn add @liquidify/glass @liquidify/tokens
```

### Bun

```bash
bun add @liquidify/glass @liquidify/tokens
```

## Render a surface

Load the stylesheets in this order. Skip all three imports if your app already loads `@liquidify/react/styles.css`.

```tsx
import { GlassPrimitive, Material } from "@liquidify/glass"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/material-tokens.css"
import "@liquidify/glass/glass.css"

export function RouteSummary() {
  return (
    <Material default="frosted">
      <GlassPrimitive as="section" aria-label="Route summary">
        River trail · 4 km
      </GlassPrimitive>
    </Material>
  )
}
```

Render `<RouteSummary />` over a photo. Inspect the **Route summary** region for `data-glass-material="frosted"`. Set `material="clear"` on the primitive to override the provider for that surface.

## Compare materials

Keep the provider in place and set `material` on a single child. The first surface inherits the default. The second overrides it.

```tsx
<Material default="regular">
  <GlassPrimitive as="section" aria-label="Route">River trail</GlassPrimitive>
  <GlassPrimitive as="section" aria-label="Distance" material="frosted">
    4 km
  </GlassPrimitive>
</Material>
```

Try `"clear"` on the second surface. The second surface becomes more transparent and casts a lighter shadow. The first keeps its original material. [Compare all three materials](https://liquidify.dev/docs/styling-and-theming/materials#choose-a-material).

## Choosing a surface

| When you need | Use |
| --- | --- |
| A surface on a specific element, such as a named section | `GlassPrimitive` with `as` |
| One material across several surfaces | `Material` around the group |
| A titled container with built-in padding | [Panel](https://liquidify.dev/docs/components/panel) from `@liquidify/react` |

Check your text over the lightest and darkest parts of the background. Try a frosted material when background detail competes with the label.

## Browser support

The build targets Safari and iOS Safari 17.5+, Chrome and Edge 123+, and Firefox 121+. See [browser support](https://liquidify.dev/docs/quickstart/browser-support) for rendering differences and fallbacks.

## Contributing and support

- [Report a bug or suggest a feature](https://liquidify.dev/docs/developing-and-support/support). Include a small reproduction and the affected versions.
- [Contribute a change](https://liquidify.dev/docs/developing-and-support/contributing) or [sponsor development](https://github.com/sponsors/juanchavezcornejo).
- For security issues, [email the maintainer privately](mailto:juanchavezcornejodev@gmail.com). Keep sensitive details out of public issues.

## License

Liquidify is source-available under [Apache 2.0 with the Commons Clause v1.0](https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE). The Commons Clause restricts selling the software.
