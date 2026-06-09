/**
 * Apple Liquid Glass reference captures for the fidelity board (LQ-514).
 *
 * The real iOS captures live in the repo-root `__screenshots__/` folder and are
 * served at `/screenshots/` by Storybook (`staticDirs` mapping in
 * `.storybook/main.ts`). They are full-screen phone captures — one per Lab
 * background × colour scheme — named `{light,dark}_{background}.png`, e.g.
 * `light_checker.png`, `dark_gradient.png`. The board pins the matching capture
 * beside the live engine for the same background, so grading is a 1:1 eyeball.
 *
 * No `import` of the PNGs (they sit outside the app `src` tree and are not
 * bundled); the URL is derived from the served static path.
 */
import type { LabBackgroundKind } from "../../backgrounds"

/** URL of the real iOS capture for a background + scheme, served from `/screenshots/`. */
export function screenshotUrl(background: LabBackgroundKind, scheme: "light" | "dark"): string {
  return `/screenshots/${scheme}_${background}.png`
}
