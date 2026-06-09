# Apple Liquid Glass reference captures

Ground-truth images for the fidelity board (`Lab/FidelityBoard` story). The
board pins the real iOS capture for the selected background — light and dark —
beside the live engine output over the same background, so you grade fidelity by
eye against `docs/fidelity-rubric.md`.

## Where the captures live

The captures are **not** stored here. They live in the repo-root `__screenshots__/`
folder (full-screen iOS phone captures) and are served by Storybook at
`/screenshots/` via the `staticDirs` mapping in `.storybook/main.ts`. They stay
untracked at the repo root — no copy into the app bundle.

```
__screenshots__/{light,dark}_{background}.png
```

- `{scheme}` ∈ `light` | `dark`
- `{background}` ∈ `checker` `stripes` `diagonal` `photo` `gradient` `text`
  (matches the `labBackground` toolbar / `LAB_BACKGROUND_KINDS`)

`index.ts` exports `screenshotUrl(background, scheme)` → `/screenshots/{scheme}_{background}.png`,
the single source the board uses to resolve a capture URL.

## Capturing good references

- Prefer the **Xcode simulator** or a device screenshot of a real SwiftUI Liquid
  Glass surface — controlled backdrop, known size.
- Shoot the six-panel layout (Regular/Interactive/Clear ± Tint) over each of the
  six Lab backgrounds, in both light and dark, naming each
  `{scheme}_{background}.png`.

## Why these are allowed here

These are raster (PNG) but sit outside any package `src` tree (repo-root
`__screenshots__/`, served statically), so the `no_raster` checker — which scopes
`packages/*/src/**` — does not apply.
