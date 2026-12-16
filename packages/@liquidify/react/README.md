# @liquidify/react

React component library that renders Apple's **Liquid Glass** material with SwiftUI-grade fidelity. Built on `@liquidify/glass` (four-layer glass engine) and `@liquidify/tokens` (design tokens) — both installed automatically as direct dependencies, so a single package install is all a consumer needs.

Install with `pnpm add @liquidify/react`. Requires `react` 19 and `react-dom` 19 as peer dependencies. `Theme` is re-exported from `@liquidify/react` (it lives in `@liquidify/glass`) so the zero-config quick start needs no second import source.

## Usage

```tsx
import { Button, Theme } from '@liquidify/react';
import '@liquidify/react/styles.css';

const app = <Theme type="dark"><Button aria-label="Hello, Liquid Glass" variant="borderedProminent">Hello, Liquid Glass</Button></Theme>;
```

## Imports and styling

A named import from the root or a component subpath lets a production bundler remove unused JavaScript. Load `@liquidify/react/styles.css` once in the application layout for mixed component screens. The packed root and most JavaScript subpaths require an explicit stylesheet.

For a standalone Button, import the component and its composed styles together:

```tsx
import { Button } from "@liquidify/react/button"
import "@liquidify/react/button/styles.css"
```

The Button stylesheet includes token variables, glass and motion styles, shared focus rules and Button variants. Use the aggregate stylesheet for screens combining Button with other components, including Liquidify Icon children. Separate scoped stylesheet exports also exist for TextField, Sidebar and BarLayout at `@liquidify/react/<subpath>/styles.css`. The dedicated `@liquidify/react/app-bar` entry loads its family stylesheet automatically.

Render registered icons with `Icon` from `@liquidify/react/icon`; the registry supports runtime names and contributes to that entry's JavaScript cost. Import `CodeBlock` from `@liquidify/react/code-block` for the UI. Apps using the optional highlighter install the `shiki` peer and import `highlightCode` from `@liquidify/react/highlighting/shiki` in the code path that needs it. Metadata and documentation JSON exports, the Node documentation checker, and the separate `@liquidify/mcp` tools can be used by build and tooling processes.

## Unit policy (ADR-0003)

`rem`-primary, tokens-only. All visual values come from `--lq-*` tokens emitted by `@liquidify/tokens`. No raw `px`, `em`, or `pt` in `src/`.

## Components

Adaptive application shells and independent bar interactions: [composition guide](../../../docs/adaptive-layout-api.md). BarLayout subpath users also import `@liquidify/react/bar-layout/styles.css`; JavaScript does not load CSS. Aggregate stylesheet users need no change. See the [scoped example](../../../docs/adaptive-layout-api.md). TextField-only consumers import `TextField` from `@liquidify/react/text-field` and load `@liquidify/react/text-field/styles.css`; aggregate CSS remains supported.

Compose owned members through Sidebar, Form, List, Tabs, SegmentedControl, and AppBar. These server-safe facades accept serializable JSX in Next.js Server Components; event handlers and render callbacks belong in Client Components. `Form.Section` and standalone `Section` share one component. AppBar retains slots and region items arrays; its dedicated subpath loads the family layout, region and morph styles. Other entries keep their explicit stylesheet imports. See the [breaking-change migration table](../../../scripts/metadata/guidance/component-families.md).

## License

Liquidify is distributed under the Apache License 2.0 with the Commons Clause v1.0. Read the [full terms](./LICENSE), including the restriction on selling the software. The bundled documentation includes third-party software. See [NOTICE](./NOTICE) for its licenses and attributions.
