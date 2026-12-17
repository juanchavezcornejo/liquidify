<p align="center">
  <a href="https://liquidify.dev"><img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">@liquidify/tokens</h1>

<p align="center">Use a single design scale across CSS, Tailwind and build tools.</p>

<p align="center">
  <a href="https://liquidify.dev/docs/developing-and-support/tokens"><strong>Package guide</strong></a> ·
  <a href="https://liquidify.dev/docs/styling-and-theming/design-tokens">Design tokens</a> ·
  <a href="https://liquidify.dev/docs/styling-and-theming/themes">Themes</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@liquidify/tokens"><img src="https://img.shields.io/npm/v/@liquidify/tokens" alt="@liquidify/tokens npm version"></a>
  <a href="https://www.npmjs.com/package/@liquidify/tokens"><img src="https://img.shields.io/npm/dm/@liquidify/tokens" alt="@liquidify/tokens monthly npm downloads"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0%20%2B%20Commons%20Clause-blue" alt="License: Apache 2.0 with the Commons Clause"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml"><img src="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml/badge.svg?branch=main" alt="Liquidify CI on main"></a>
</p>

<picture>
  <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/tokens-mobile-dark.webp">
  <source media="(max-width: 540px)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/tokens-mobile-light.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/tokens-dark.webp">
  <img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/tokens-light.webp" width="100%" alt="A system color palette with the spacing and radius variables used by the example.">
</picture>

Use CSS variables directly in your components and read the same values as JSON in your build tools. The examples below work without React.

## Installation

Install the latest release in your project directory.

### npm

```bash
npm install @liquidify/tokens
```

### pnpm

```bash
pnpm add @liquidify/tokens
```

### Yarn

```bash
yarn add @liquidify/tokens
```

### Bun

```bash
bun add @liquidify/tokens
```

## Style a container

Use a CSS build tool such as Vite that resolves package imports. Apply `class="route-summary"` to a container. If your app loads `@liquidify/react/styles.css`, omit the first line.

```css
@import "@liquidify/tokens/variables.css";

.route-summary {
  padding: var(--lq-space-16);
  border-radius: var(--lq-radius-14);
}
```

With a 16px root font, the padding resolves to 16px and the radius to 14px. Change the padding to `--lq-space-24` to increase the inset.

## Follow the system appearance

With the variables loaded, add `<div class="swatch"></div>` and switch your system appearance to compare the two shades of indigo. The `color-scheme` declaration lets the browser choose the matching value.

```css
.swatch {
  color-scheme: light dark;
  background-color: light-dark(
    var(--lq-color-system-indigo-default-light),
    var(--lq-color-system-indigo-default-dark)
  );
  width: var(--lq-space-24);
  height: var(--lq-space-24);
}
```

## Read the spacing scale in JavaScript

In a browser app, import the JSON with a bundler that supports JSON modules, such as Vite.

```js
import tokens from "@liquidify/tokens/tokens.json"

console.log(tokens.space["16"]) // "1rem"
console.log(tokens.space["24"]) // "1.5rem"
```

These are the values behind `--lq-space-16` and `--lq-space-24`. The JSON contains the original scale. To inspect a theme override, read the computed CSS property on the element.

## Use tokens in tooling

| Entry point | Use |
| --- | --- |
| `@liquidify/tokens` | Convert dimensions with `ptToRem("16pt")`, which returns `"1rem"`. |
| `@liquidify/tokens/tokens.json` | Read the design scale as data. |
| `@liquidify/tokens/tailwind-preset` | Add `liquidifyPreset` to your Tailwind presets and load the CSS variables. |

## Browser support

The build targets Safari and iOS Safari 17.5+, Chrome and Edge 123+, and Firefox 121+. See [browser support](https://liquidify.dev/docs/quickstart/browser-support) for rendering differences and fallbacks.

## Contributing and support

- [Report a bug or suggest a feature](https://liquidify.dev/docs/developing-and-support/support). Include a small reproduction and the affected versions.
- [Contribute a change](https://liquidify.dev/docs/developing-and-support/contributing) or [sponsor development](https://github.com/sponsors/juanchavezcornejo).
- For security issues, [email the maintainer privately](mailto:juanchavezcornejodev@gmail.com). Keep sensitive details out of public issues.

## License

Liquidify is source-available under [Apache 2.0 with the Commons Clause v1.0](https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE). The Commons Clause restricts selling the software.
