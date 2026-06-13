# Liquidify starter

Minimal Vite + React app using `@liquidify/react`. Open it instantly:

- **StackBlitz** — push the repo and open
  `https://stackblitz.com/github/<you>/<repo>/tree/main/templates/liquidify-starter`,
  or drag this folder onto stackblitz.com.
- **CodeSandbox** — import at
  `https://codesandbox.io/s/github/<you>/<repo>/tree/main/templates/liquidify-starter`.

## Run locally

```sh
pnpm install
pnpm dev
```

## What it shows

`src/main.tsx` loads the token CSS variables and the glass stylesheet once at the
root; `src/App.tsx` wraps the tree in `<Theme>` and renders a `<Button>`. Text
colour and font flip with the scheme automatically (LQ-530 / LQ-533).

## Tailwind preset (optional)

The tokens ship a Tailwind-neutral preset — no Tailwind dependency in the
library. To back Tailwind utilities with `--lq-*` tokens:

```ts
// tailwind.config.ts
import { liquidifyPreset } from "@liquidify/tokens/tailwind-preset"

export default {
  presets: [liquidifyPreset],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
}
```

Then `bg-fg-primary`, `p-4`, `rounded-pill`, `text-body`, and `font-sans` resolve
to the library tokens.
