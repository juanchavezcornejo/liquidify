# @liquidify/react

React component library that renders Apple's **Liquid Glass** material with SwiftUI-grade fidelity. Built on `@liquidify/glass` (four-layer glass engine) and `@liquidify/tokens` (design tokens).

## Install

```bash
pnpm add @liquidify/react @liquidify/glass @liquidify/tokens
```

Requires `react` 19+ and `react-dom` 19+ as peer dependencies.

## Usage

```tsx
import { GlassRoot } from '@liquidify/glass';
import { Button } from '@liquidify/react';

function App() {
  return (
    <GlassRoot>
      <Button variant="primary">Hello, Liquid Glass</Button>
    </GlassRoot>
  );
}
```

## Unit policy (ADR-0003)

`rem`-primary, tokens-only. All visual values come from `--lq-*` tokens emitted by `@liquidify/tokens`. No raw `px`, `em`, or `pt` in `src/`.

## Components

Every component lives in `src/components/<name>/` as exactly five files: `spec.md`, `<name>.tsx`, `<name>.test.tsx`, `<name>.stories.tsx`, `<name>.e2e.spec.ts`.
