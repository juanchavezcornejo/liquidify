# CSS setup

## Import the stylesheet once

`@liquidify/react` ships one stylesheet — `styles.css` — that bundles the
component styles, the glass engine, and the design-token cascade. Import it
once near your app root:

```ts
import "@liquidify/react/styles.css"
```

Behind that single entry point, the cascade layers in a fixed order so every
`var(--lq-*)` a component rule reads is already defined by the time it's
consumed:

1. `@liquidify/tokens/variables.css` — the base `--lq-color-*` /
   `--lq-space-*` / … design tokens.
2. `@liquidify/tokens/system-color-classes.css` — the restricted system-colour
   tint palette (`--lq-color-system-<hue>-{default,ic}-{light,dark}`).
3. `@liquidify/glass/material-tokens.css` — generated glass material tokens.
4. `@liquidify/glass/glass.css` — the glass engine itself.
5. Component rules, keyed off `data-*` attributes and `var(--lq-*)` tokens.

You never import these individually — `@liquidify/react/styles.css` is the
one supported entry point.

## Tokens-only styling (ADR-0003)

Every visual value the library ships is a `var(--lq-*)` token or a CSS
keyword — no raw `px`, `em`, or `pt`, no literal colours. This is what makes
theming (light/dark via `light-dark()`) and per-instance overrides safe: a
component's rendered geometry, colour, and motion resolve entirely through
tokens, so overriding a token is guaranteed to reach the pixels a prop would
otherwise not expose.

## Per-instance overrides

Two supported ways to reach past a component's props into its tokens:

**`className`.** Every control accepts `className`, so you can target its
`--lq-*` custom properties from your own stylesheet:

```css
.my-danger-button {
  --lq-color-accent: var(--lq-color-system-red-default-light);
}
```

**`LiquidTokenProvider`.** A cascade-scoped override provider from
`@liquidify/glass` for overriding tokens across a subtree without touching
individual components — the supported seam for rebranding a whole page (or
app) rather than styling one instance at a time:

```tsx
import { LiquidTokenProvider } from "@liquidify/glass"

function BrandedSection({ children }) {
  return (
    <LiquidTokenProvider tokens={{ "--lq-color-accent": "oklch(62% 0.19 260)" }}>
      {children}
    </LiquidTokenProvider>
  )
}
```

Providers nest: an inner `LiquidTokenProvider` merges with its nearest
ancestor — inner keys win, parent keys are inherited through the cascade for
free. `tint="accent"` follows `--lq-color-accent`, so overriding that one
token rebrands every accent-tinted control under the provider at once; the
named hues (`tint="red"`, `tint="blue"`, …) stay fixed.

Anything you pass that doesn't start with `--lq-` is dropped — a silent dev
no-op, never a leak of arbitrary CSS properties onto the provider's root.
