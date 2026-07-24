# Public Storybook policy

This configuration builds the consumer-facing Storybook mounted at
`https://liquidify.dev/playground/`. The normal `.storybook` configuration
remains the exhaustive development and test surface.

Public stories are allowlisted from:

- `apps/playground/src/stories/`
- `packages/@liquidify/react/src/components/`
- `packages/@liquidify/react/src/icon.stories.tsx`

Stories and assets under `Internal`, `Fidelity`, `Reference`, `shared`, test
directories, or the repo-root `__screenshots__` directory are not public. The
build script audits Storybook's generated `index.json` and fails if a forbidden
title, path, or tag reaches the output.

Add consumer-facing component stories under the allowlisted component folder.
Keep browser fixtures under `shared` or name/tag them with `internal`,
`fidelity`, or `reference`; the public build audit treats those labels as a
release error.
