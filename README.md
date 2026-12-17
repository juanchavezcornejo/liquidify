<p align="center">
  <a href="https://liquidify.dev"><img src="./docs/readme/liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">Liquidify</h1>

<p align="center">
  Liquid Glass components for React 19, written in TypeScript.
</p>

<p align="center">
  <a href="https://liquidify.dev/docs/quickstart/about-liquidify"><strong>Get started</strong></a> ·
  <a href="https://liquidify.dev/docs/components/all-components">Components</a> ·
  <a href="https://liquidify.dev/playground/index.html">Storybook</a> ·
  <a href="#donations">Donate</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@liquidify/react"><img src="https://img.shields.io/npm/v/@liquidify/react" alt="@liquidify/react npm version"></a>
  <a href="https://www.npmjs.com/package/@liquidify/react"><img src="https://img.shields.io/npm/dm/@liquidify/react" alt="@liquidify/react monthly npm downloads"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-20232a?logo=react&amp;logoColor=61DAFB" alt="React 19"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0%20%2B%20Commons%20Clause-blue" alt="License: Apache 2.0 with the Commons Clause"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml"><img src="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml/badge.svg?branch=main" alt="Liquidify CI on main"></a>
</p>

<picture>
  <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="./docs/readme/editor-mobile-dark.webp">
  <source media="(max-width: 540px)" srcset="./docs/readme/editor-mobile-light.webp">
  <source media="(prefers-color-scheme: dark)" srcset="./docs/readme/editor-dark.webp">
  <img src="./docs/readme/editor-light.webp" width="100%" alt="A translucent Liquidify panel over a sunset landscape, with controls for exposure, contrast and automatic enhancement.">
</picture>

Build an interface over the content people are working with. The photo editor above keeps the landscape visible while the user adjusts exposure and contrast.

- **Choose how much shows through.** Compare clear, regular and frosted surfaces over the same background in the [materials guide](https://liquidify.dev/docs/styling-and-theming/materials#choose-a-material).
- **Compose a screen.** Start with a single control or combine forms, dialogs and navigation in an [adaptive layout](docs/adaptive-layout-api.md).
- **Match your app.** Share [design tokens](https://liquidify.dev/docs/styling-and-theming/design-tokens) across your own CSS and Liquidify components. Set a [theme](https://liquidify.dev/docs/styling-and-theming/themes) for the whole app or a single section.

## Installation

Use React and React DOM 19. Install the latest release in your app directory.

### npm

```bash
npm install @liquidify/react
```

### pnpm

```bash
pnpm add @liquidify/react
```

### Yarn

```bash
yarn add @liquidify/react
```

### Bun

```bash
bun add @liquidify/react
```

## Quick start

For a new project, follow the [Liquidify starter README](templates/liquidify-starter/README.md) to set up Vite, React and TypeScript.

Build the exposure control from the photo editor above. Replace `src/App.tsx` in [Vite](https://liquidify.dev/docs/quickstart/vite) or `app/page.tsx` in the [Next.js App Router](https://liquidify.dev/docs/quickstart/nextjs). Keep the Next.js root layout.

```tsx
"use client"

import { useState } from "react"
import { Panel, Slider, Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function App() {
  const [exposure, setExposure] = useState(68)

  return (
    <Theme type="system">
      <Panel label={`Exposure · ${exposure}%`} material="regular">
        <Slider
          aria-label="Exposure"
          aria-valuetext={`${exposure}%`}
          min={0}
          max={100}
          step={1}
          value={exposure}
          onChange={setExposure}
        />
      </Panel>
    </Theme>
  )
}
```

Start the development server with `npm run dev`, `pnpm dev`, `yarn dev` or `bun run dev`. Tab to **Exposure** and press the right arrow. The label changes from **68%** to **69%**. React owns the value, and the slider reports the percentage to assistive technology.

The example loads the stylesheet once. For multiple pages, move that import to your app entry or root layout. To see the glass effect, place the panel over an image and switch `material` from `"regular"` to `"frosted"`.

## Packages

Start with `@liquidify/react`. It includes Glass, Motion and Tokens as dependencies. Install a lower-level package directly when you import it in your own code.

| Package | What you can build | Example |
| --- | --- | --- |
| [`@liquidify/react`](packages/@liquidify/react/README.md) | Controls, forms, overlays and responsive navigation | [Save a setting](packages/@liquidify/react/README.md#quick-start) |
| [`@liquidify/glass`](packages/@liquidify/glass/README.md) | Custom glass surfaces on your own HTML elements | [Compare materials](packages/@liquidify/glass/README.md#compare-materials) |
| [`@liquidify/tokens`](packages/@liquidify/tokens/README.md) | CSS themes and tooling that share Liquidify’s colors, spacing and typography | [Style a card](packages/@liquidify/tokens/README.md#style-a-container) |
| [`@liquidify/motion`](packages/@liquidify/motion/README.md) | Spring animations in JavaScript and shared glass transitions in React | [Tune a spring](packages/@liquidify/motion/README.md#tune-the-spring) |
| [`@liquidify/mcp`](packages/@liquidify/mcp/README.md) | Local API lookup for coding assistants | [Connect a client](packages/@liquidify/mcp/README.md#connect-a-client) |

For syntax highlighting, install the optional `shiki@^4.3.1` peer. To use a coding assistant, follow [Build with AI](https://liquidify.dev/docs/quickstart/with-ai).

## Browser support

The build targets Safari and iOS Safari 17.5+, Chrome and Edge 123+, and Firefox 121+. Glass rendering varies by browser. Safari uses a frosted treatment, and browsers without backdrop filtering use opaque surfaces. [Compare browser behavior](https://liquidify.dev/docs/quickstart/browser-support).

## Development

From a clone of this repository, use Node.js 22 and pnpm 9.15.9.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
```

To recreate the [photo editor](docs/readme/editor.jsx) and [package previews](docs/readme/showcases.jsx), install Chromium with `pnpm exec playwright install chromium` and run `node docs/readme/capture.mjs` after the build.

## Support and contributing

- [Get help or report a bug](https://liquidify.dev/docs/developing-and-support/support). Include a small reproduction and the affected package and browser versions.
- [Review component migrations](scripts/metadata/guidance/component-families.md) when updating existing code.
- [Contribute a fix](CONTRIBUTING.md).
- [Report a security issue privately](SECURITY.md).

## Donations

I’m Juan Chavez Cornejo, the creator and maintainer of Liquidify. Your support gives me time to test components across browsers, fix bugs and write examples you can use in your own apps.

You can [make a one-time donation](https://github.com/sponsors/juanchavezcornejo?frequency=one-time) or [sponsor Liquidify monthly](https://github.com/sponsors/juanchavezcornejo?frequency=recurring) through GitHub Sponsors.

<details>
<summary>Donate with BTC, ETH, USDT or USDC</summary>

**Bitcoin Mainnet** · BTC

```text
15xvi8Rm2TZaxeTS4xfnakdejrmtuRykUq
```

**Ethereum Mainnet** · ETH, USDT (ERC-20) and USDC (ERC-20)

```text
0xcf6c16dac2d0e709828a7796e448088fd27f5ec7
```

</details>

## License

Liquidify is source-available under [Apache 2.0 with the Commons Clause v1.0](LICENSE). The Commons Clause restricts selling the software.
