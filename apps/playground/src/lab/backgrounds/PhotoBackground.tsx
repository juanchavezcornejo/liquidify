/**
 * PhotoBackground — the real photographic backdrop (`background.jpg`).
 *
 * Served from `apps/playground/public/` via the Storybook `staticDirs` mapping,
 * so it loads from the active Vite base path. A static raster is
 * byte-identical across hosts, so it is screenshot-deterministic (a stronger
 * guarantee than the prior CSS-gradient stand-in) and is the truest backdrop
 * for grading backdrop saturation (dim 4) and chromatic aberration (dim 8)
 * against real Apple Liquid Glass.
 *
 * The `no_raster` hook only scopes `packages/*\/src`, so a JPEG referenced from
 * the playground app is exempt; this knowingly supersedes the LQ-424 "no raster
 * in the lab" convention for the photo option.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

export const PhotoBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="photo"
      style={{
        ...labBackgroundStyle,
        backgroundColor: "#1a1a2e",
        // A document-relative URL works at `/iframe.html` in development and
        // `/playground/iframe.html` in the public build without runtime config.
        backgroundImage: "url(background.jpg)",
        backgroundSize: "cover",
        // LQ-516: new hi-res portrait source (3024×4032, the grille ceiling). At
        // the 390×844 frame, cover fills the full photo height and centre-crops the
        // width — the same framing Apple's portrait capture `__screenshots__/*_photo`
        // shows (which also centre-crops the 0.75-aspect photo), so `center` lines
        // them up 1:1.
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    />
  )
}
