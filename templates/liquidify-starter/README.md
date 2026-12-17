<p align="center">
  <a href="https://liquidify.dev"><img src="./liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">Liquidify starter</h1>

<p align="center">A small React 19 app with Vite, TypeScript and a Liquidify button.</p>

<p align="center">
  <a href="https://liquidify.dev/docs/quickstart/vite"><strong>Vite guide</strong></a> ·
  <a href="https://liquidify.dev/docs/components/button">Button</a> ·
  <a href="https://liquidify.dev/docs/developing-and-support/support">Support</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@liquidify/react"><img src="https://img.shields.io/npm/v/@liquidify/react?label=%40liquidify%2Freact" alt="@liquidify/react npm version"></a>
  <a href="https://www.npmjs.com/package/@liquidify/react"><img src="https://img.shields.io/npm/dm/@liquidify/react" alt="@liquidify/react monthly npm downloads"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-20232a?logo=react&amp;logoColor=61DAFB" alt="React 19"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0%20%2B%20Commons%20Clause-blue" alt="License: Apache 2.0 with the Commons Clause"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml"><img src="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml/badge.svg?branch=main" alt="Liquidify CI on main"></a>
</p>

## Create your app

Copy this directory outside the Liquidify repository. Use Node.js 22 and open a terminal in the copy.

In the standalone copy, run this once to remove the three workspace links from `package.json`. It leaves React, React DOM and the development dependencies in place.

```bash
npm pkg delete dependencies.@liquidify/react dependencies.@liquidify/glass dependencies.@liquidify/tokens
```

## Installation

Choose one package manager to install Liquidify and start Vite. Open the local URL printed by Vite.

### npm

```bash
npm install @liquidify/react @liquidify/glass @liquidify/tokens
npm run dev
```

### pnpm

```bash
pnpm add @liquidify/react @liquidify/glass @liquidify/tokens
pnpm dev
```

### Yarn

```bash
yarn add @liquidify/react @liquidify/glass @liquidify/tokens
yarn dev
```

### Bun

```bash
bun add @liquidify/react @liquidify/glass @liquidify/tokens
bun run dev
```

## Try the button

To use StackBlitz or CodeSandbox, import the standalone copy after updating the dependencies.

Tab to **Liquid Glass**. The button receives focus. Replace the button in [src/App.tsx](src/App.tsx) with this version.

```tsx
<Button aria-label="Liquid Glass" onClick={() => console.log("Activated")}>
  Liquid Glass
</Button>
```

Open the browser console, focus the button and press Enter. You should see `Activated` once.

The `Theme` provider follows the system appearance. [src/main.tsx](src/main.tsx) imports the token variables and glass stylesheet. For the full set of component styles, replace those two CSS imports with the following line.

```ts
import "@liquidify/react/styles.css"
```

## Preview the production build

| CLI | Build | Preview |
| --- | --- | --- |
| npm | `npm run build` | `npm run preview` |
| pnpm | `pnpm build` | `pnpm preview` |
| Yarn | `yarn build` | `yarn preview` |
| Bun | `bun run build` | `bun run preview` |

## Tailwind preset (optional)

If you use a Tailwind configuration file, add the Liquidify preset and include the template files in the content paths.

```ts
// tailwind.config.ts
import { liquidifyPreset } from "@liquidify/tokens/tailwind-preset"

export default {
  presets: [liquidifyPreset],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
}
```

Keep the CSS variables loaded in your app. See [Tokens](https://liquidify.dev/docs/developing-and-support/tokens) for the available exports.
