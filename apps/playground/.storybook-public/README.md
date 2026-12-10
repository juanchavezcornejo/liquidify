# Public Storybook policy

This configuration builds the consumer-facing Storybook mounted at
`https://liquidify.dev/playground/`. The normal `.storybook` configuration
remains the exhaustive development and test surface.

Public stories are allowlisted from:

- `apps/playground/catalog/` for package and component examples, references, and guides.

Include **React source** when it provides a reusable React example. Use it for
Components, Glass, and Motion. Omit it from the Playground guide and all Design
tokens and MCP catalog pages. Keep MCP's **Run in Node** examples available.

The public build reads the bundled MCP catalog in Node to record real tool responses. Build the workspace packages, including `@liquidify/mcp`, before generating the public playground.

Stories and assets under `Internal`, `Fidelity`, `Reference`, `shared`, test
directories, or the repo-root `__screenshots__` directory are not public. The
build script audits Storybook's generated `index.json` and fails if a forbidden
title, path, or tag reaches the output.

Author public component examples in the catalog. The development configuration continues to load the original galleries and their browser-test fixtures.
Keep browser fixtures under `shared` or name/tag them with `internal`,
`fidelity`, or `reference`; the public build audit treats those labels as a
release error.
