# Liquidify website

The product site and documentation application for `https://liquidify.dev`.
It uses Next.js App Router, Fumadocs, the generated Liquidify catalog, and a
consumer-safe Storybook mounted at `/playground/`.

## Local development

From the repository root:

```bash
pnpm install
pnpm dev:website
```

The command builds the local workspace packages, regenerates the component
catalog, and starts the Next.js development server.

To reproduce the complete deployment artifact, including public Storybook:

```bash
pnpm build:website
```

## Vercel project

Use the existing Vercel account and one project; no paid service is required.

1. Import `juanchavezcornejo/liquidify` into Vercel.
2. Set **Root Directory** to `apps/site`.
3. Keep the commands from `apps/site/vercel.json`.
4. Set the production branch to `main`.
5. Add `liquidify.dev` and `www.liquidify.dev`; redirect `www` to the apex.

Vercel creates preview deployments for pull requests and production deploys
for `main`. The repository does not require secrets for the site build.

## Generated surfaces

- `/llms.txt` and `/llms-full.txt`
- `/api/catalog.json`
- `/api/components/<slug>.json`
- `/api/mcp` (read-only, stateless Streamable HTTP)
- `/playground/` (public Storybook allowlist)

Run `pnpm docs:catalog` after changing package exports, component types, specs,
stories, or component-source markdown. Generated output is deterministic and
checked into the repository so editors and consumers have a clean baseline.
