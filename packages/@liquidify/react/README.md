# @liquidify/react

React component library that renders Apple's **Liquid Glass** material with SwiftUI-grade fidelity. Built on `@liquidify/glass` (four-layer glass engine) and `@liquidify/tokens` (design tokens) — both installed automatically as direct dependencies, so a single package install is all a consumer needs.

## Install

```bash
pnpm add @liquidify/react
```

Requires `react` 19+ and `react-dom` 19+ as peer dependencies. `Theme` is re-exported from `@liquidify/react` (it lives in `@liquidify/glass`) so the zero-config quick start needs no second import source.

## Usage

```tsx
import { Button, Theme } from '@liquidify/react';
import '@liquidify/react/styles.css';

function App() {
  return (
    <Theme type="dark">
      <Button aria-label="Hello, Liquid Glass" variant="borderedProminent">Hello, Liquid Glass</Button>
    </Theme>
  );
}
```

## Unit policy (ADR-0003)

`rem`-primary, tokens-only. All visual values come from `--lq-*` tokens emitted by `@liquidify/tokens`. No raw `px`, `em`, or `pt` in `src/`.

## Components

Every component lives in `src/components/<name>/` as exactly five files: `spec.md`, `<name>.tsx`, `<name>.test.tsx`, `<name>.stories.tsx`, `<name>.e2e.spec.ts`.

Adaptive application shells and independent bar interactions: [composition guide](../../../docs/adaptive-layout-api.md). BarLayout subpath users also import `@liquidify/react/bar-layout/styles.css`; JavaScript does not load CSS. Aggregate stylesheet users need no change. See the [scoped example](../../../docs/adaptive-layout-api.md). TextField-only consumers import `TextField` from `@liquidify/react/text-field` and load `@liquidify/react/text-field/styles.css`; aggregate CSS remains supported.

Compose owned members through Sidebar, Form, List, Tabs, SegmentedControl, and AppBar. These server-safe facades accept serializable JSX in Next.js Server Components; event handlers and render callbacks belong in Client Components. `Form.Section` and standalone `Section` share one component. AppBar retains slots and region items arrays; its dedicated subpath loads the family layout, region and morph styles. Other entries keep their explicit stylesheet imports. See the [breaking-change migration table](../../../scripts/metadata/guidance/component-families.md).
