/**
 * NoneBackground — the plain system backdrop (LQ-516).
 *
 * Apple's "None" option in the reference captures is not "paint nothing" — it is
 * the plain system background: solid white in light mode, solid black in dark.
 * Matched to `__screenshots__/{light,dark}_none` (measured #ffffff / #000000).
 * Scheme-aware via a CSS custom property (`light-dark()` through `var()`
 * indirection — jsdom drops `light-dark()` written straight into a property; the
 * frame sets `color-scheme`, so the var resolves per scheme in the browser).
 */
import type { CSSProperties, ReactElement } from "react"
import { labBackgroundStyle } from "./style"

export const NoneBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="none"
      style={
        {
          ...labBackgroundStyle,
          "--none-bg": "light-dark(#ffffff, #000000)",
          background: "var(--none-bg)",
        } as CSSProperties
      }
    />
  )
}
