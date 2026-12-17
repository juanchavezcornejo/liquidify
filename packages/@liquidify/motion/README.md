<p align="center">
  <a href="https://liquidify.dev"><img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/liquidify.svg" width="72" height="72" alt="Liquidify home"></a>
</p>

<h1 align="center">@liquidify/motion</h1>

<p align="center">Drive spring animations with a value, a velocity and a target.</p>

<p align="center">
  <a href="https://liquidify.dev/docs/developing-and-support/motion"><strong>Package guide</strong></a> ·
  <a href="https://liquidify.dev/docs/styling-and-theming/motion">Motion guide</a> ·
  <a href="https://liquidify.dev/docs/developing-and-support/react">React</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@liquidify/motion"><img src="https://img.shields.io/npm/v/@liquidify/motion" alt="@liquidify/motion npm version"></a>
  <a href="https://www.npmjs.com/package/@liquidify/motion"><img src="https://img.shields.io/npm/dm/@liquidify/motion" alt="@liquidify/motion monthly npm downloads"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19%20optional-20232a?logo=react&amp;logoColor=61DAFB" alt="React 19 (optional)"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0%20%2B%20Commons%20Clause-blue" alt="License: Apache 2.0 with the Commons Clause"></a>
  <a href="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml"><img src="https://github.com/juanchavezcornejo/liquidify/actions/workflows/ci.yml/badge.svg?branch=main" alt="Liquidify CI on main"></a>
</p>

<picture>
  <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/motion-mobile-dark.webp">
  <source media="(max-width: 540px)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/motion-mobile-light.webp">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/motion-dark.webp">
  <img src="https://raw.githubusercontent.com/juanchavezcornejo/liquidify/main/docs/readme/motion-light.webp" width="100%" alt="A spring response approaching its target over one second with damping set to 12.">
</picture>

A spring can change direction without losing its current velocity. Use `stepSpring` in your own animation loop, or coordinate shared glass surfaces with the React entry point.

## Installation

The spring functions work without React. Only the optional `@liquidify/motion/react` entry requires React 19. Choose your package manager in your project directory.

### npm

```bash
npm install @liquidify/motion
```

### pnpm

```bash
pnpm add @liquidify/motion
```

### Yarn

```bash
yarn add @liquidify/motion
```

### Bun

```bash
bun add @liquidify/motion
```

## Animate a value

Run this example in a browser TypeScript entry point such as `src/main.ts` in Vite. Pass elapsed time in seconds. Carry both the value and velocity into the next frame.

```ts
import { isSettled, stepSpring, type SpringState } from "@liquidify/motion"

let state: SpringState = { value: 0, velocity: 0 }
let previous = performance.now()

function frame(now: number) {
  state = stepSpring(state, 1, (now - previous) / 1000, {
    stiffness: 240,
    damping: 12,
  })
  previous = now
  const done = isSettled(state, 1)
  console.log(done ? 1 : state.value)
  if (!done) requestAnimationFrame(frame)
}

requestAnimationFrame(frame)
```

The console shows the value approaching 1 and stops at the target. Replace the log with your rendering function.

## Tune the spring

- Increase `stiffness` to pull the value toward the target more strongly.
- Increase `damping` to reduce overshoot. The preview uses `12`. Raise it to `28` and compare how far the value travels past the target.
- When the target changes, pass the new target to `stepSpring` and `isSettled`. Keep the current value and velocity so the motion continues smoothly.

## Move an element

Add a marker to your page before the script runs.

```html
<div id="marker" style="width: 24px; height: 24px; border-radius: 50%; background: currentColor"></div>
```

Replace the log inside `frame` with the following lines. The marker settles 160 pixels to the right of its starting point.

```ts
const marker = document.getElementById("marker")
if (marker) {
  const position = done ? 1 : state.value
  marker.style.transform = `translateX(${position * 160}px)`
}
```

To respect reduced motion, replace the final `requestAnimationFrame(frame)` outside the function with this check.

```ts
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const marker = document.getElementById("marker")
  if (marker) marker.style.transform = "translateX(160px)"
} else {
  requestAnimationFrame(frame)
}
```

## Shared surfaces in React

In a React 19 app, try this component in `App.tsx`. Each item has a stable `morphId`. CSS controls the gap between items, and `spacing` controls how far the shared material can stretch between them.

```tsx
"use client"

import { useState } from "react"
import { GlassEffectContainer } from "@liquidify/motion/react"
import "@liquidify/motion/morph.css"

export default function App() {
  const [expanded, setExpanded] = useState(false)

  return (
    <GlassEffectContainer spacing={16} style={{ display: "flex", gap: 8 }}>
      <GlassEffectContainer.Item morphId="toggle">
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          Details
        </button>
      </GlassEffectContainer.Item>
      <GlassEffectContainer.Item morphId="distance" sourceId="toggle" present={expanded}>
        <span>4.2 km</span>
      </GlassEffectContainer.Item>
    </GlassEffectContainer>
  )
}
```

Focus **Details** and press Enter to reveal **4.2 km**. Press Enter again to collapse it. With reduced motion enabled, the content still toggles without the transition.

## Browser support

The build targets Safari and iOS Safari 17.5+, Chrome and Edge 123+, and Firefox 121+. See [browser support](https://liquidify.dev/docs/quickstart/browser-support) for rendering differences and fallbacks.

## Contributing and support

- [Report a bug or suggest a feature](https://liquidify.dev/docs/developing-and-support/support). Include a small reproduction and the affected versions.
- [Contribute a change](https://liquidify.dev/docs/developing-and-support/contributing) or [sponsor development](https://github.com/sponsors/juanchavezcornejo).
- For security issues, [email the maintainer privately](mailto:juanchavezcornejodev@gmail.com). Keep sensitive details out of public issues.

## License

Liquidify is source-available under [Apache 2.0 with the Commons Clause v1.0](https://github.com/juanchavezcornejo/liquidify/blob/main/LICENSE). The Commons Clause restricts selling the software.
