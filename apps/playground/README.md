# @liquidify/playground

Storybook host for component examples (default `pnpm dev`) plus a static
done-gate swatch (`index.html`) that consumes the token build output
directly — no framework, no bundler.

## Done-gate swatch (LQ-324)

`index.html` renders every category of token (color, space, radius,
font-size, elevation) from a `<link>` to
`packages/@liquidify/tokens/build/web/variables.css`. Its purpose is the
**WS3 acceptance gate**: prove the token pipeline emits a stylesheet a
plain HTML page can render.

```bash
pnpm --filter @liquidify/tokens build
open apps/playground/index.html  # macOS — any browser will do
```

If a section renders blank, mis-coloured, or unstyled, the build output
is broken — fix the source (`packages/@liquidify/tokens/src/raw/**`) or
the Style Dictionary config, then rebuild.

`apps/playground/**` is allow-listed in ADR-0003, so the page can use
raw values for layout chrome (centering, gaps); the swatches themselves
reference only `var(--lq-*)`.
