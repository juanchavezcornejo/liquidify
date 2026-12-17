<p align="center">
  <a href="https://liquidify.dev"><img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">@liquidify/react</h1>

<p align="center">Build controls, forms and navigation with React 19 and TypeScript.</p>

<p align="center">
  <a href="https://liquidify.dev/docs/developing-and-support/react"><strong>Package guide</strong></a> ·
  <a href="https://liquidify.dev/docs/components/all-components">Components</a> ·
  <a href="https://liquidify.dev/playground/index.html">Storybook</a>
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
  <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/react-mobile-dark.webp">
  <source media="(max-width: 540px)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/react-mobile-light.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/react-dark.webp">
  <img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/react-light.webp" width="100%" alt="A notification panel with a Personal and Work selector, three switches and a Save button.">
</picture>

The notification panel combines `Panel`, `SegmentedControl`, `Toggle` and `Button`. Start with the Save action, then add the settings you want to persist.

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

| Project | Replace this file |
| --- | --- |
| [Vite](https://liquidify.dev/docs/quickstart/vite) | `src/App.tsx` |
| [Next.js App Router](https://liquidify.dev/docs/quickstart/nextjs) | `app/page.tsx` or `src/app/page.tsx` |

Keep the Next.js root layout. The client directive lets the button handle clicks.

```tsx
"use client"

import { useState } from "react"
import { Button, Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function App() {
  const [saved, setSaved] = useState(false)
  const label = saved ? "Saved" : "Save"

  return (
    <Theme type="system">
      <Button aria-label={label} variant="borderedProminent" onClick={() => setSaved(true)}>
        {label}
      </Button>
    </Theme>
  )
}
```

Start the development server with `npm run dev`, `pnpm dev`, `yarn dev` or `bun run dev`. Tab to **Save** and press Enter. The label changes to **Saved**. The app owns the state and accessible name. Refresh to reset it.

Load the stylesheet once. For multiple pages, move its import to the app entry or root layout. The optional `Theme` provider follows the system appearance in this example.

## Add a notification setting

Replace the quick start with this version. The switch updates a draft in memory. In a real app, wait for the write to succeed before setting `saved` to `true`.

```tsx
"use client"

import { useState } from "react"
import { Button, LabeledContent, Theme, Toggle } from "@liquidify/react"
import "@liquidify/react/styles.css"

export default function App() {
  const [messages, setMessages] = useState(true)
  const [saved, setSaved] = useState(false)
  const label = saved ? "Saved" : "Save"

  return (
    <Theme type="system">
      <LabeledContent label="Messages">
        <Toggle
          aria-label="Messages"
          checked={messages}
          onChange={(next) => {
            setMessages(next)
            setSaved(false)
          }}
        />
      </LabeledContent>
      <Button aria-label={label} variant="borderedProminent" onClick={() => setSaved(true)}>
        {label}
      </Button>
    </Theme>
  )
}
```

Activate **Save**. The label changes to **Saved**. Focus **Messages** and press Space. The switch changes state and the button label returns to **Save**.

## Styles and imports

Use the full stylesheet for screens that combine components. For a standalone button, use the scoped entry and its stylesheet.

```tsx
import { Button } from "@liquidify/react/button"
import "@liquidify/react/button/styles.css"
```

Keep the `Theme` import if you use the provider. The scoped stylesheet includes variables, glass effects, motion and focus styles.

| Task | Entry point |
| --- | --- |
| Load a single control | Pair `@liquidify/react/text-field` with `@liquidify/react/text-field/styles.css`. Sidebar and BarLayout use the same pattern with `sidebar` and `bar-layout`. |
| Render a registered icon | Import `Icon` from `@liquidify/react/icon`. Use the full stylesheet for buttons with icons. |
| Highlight source code | Install the optional `shiki@^4.3.1` peer and load `highlightCode` from `@liquidify/react/highlighting/shiki` where you need it. |

## Component families

Use members such as `Form.Section` through their parent. In Next.js, keep event handlers and render callbacks in Client Components. See the [layout guide](https://github.com/juanchavezcornejo/liquidify/blob/main/docs/adaptive-layout-api.md) and [migration table](https://github.com/juanchavezcornejo/liquidify/blob/main/scripts/metadata/guidance/component-families.md) for changes to existing compositions.

## Browser support

The build targets Safari and iOS Safari 17.5+, Chrome and Edge 123+, and Firefox 121+. See [browser support](https://liquidify.dev/docs/quickstart/browser-support) for rendering differences and fallbacks.

## Contributing and support

- [Report a bug or suggest a feature](https://liquidify.dev/docs/developing-and-support/support). Include a small reproduction and the affected versions.
- [Contribute a change](https://liquidify.dev/docs/developing-and-support/contributing) or [sponsor development](https://github.com/sponsors/juanchavezcornejo).
- For security issues, [email the maintainer privately](mailto:juanchavezcornejodev@gmail.com). Keep sensitive details out of public issues.

## License

Liquidify is source-available under [Apache 2.0 with the Commons Clause v1.0](https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE). The Commons Clause restricts selling the software.

The package includes third-party licenses in `NOTICE`.
