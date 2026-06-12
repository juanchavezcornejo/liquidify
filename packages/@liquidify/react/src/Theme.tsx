"use client"

import type { ReactElement, ReactNode } from "react"
import { createContext, useContext, useMemo } from "react"

/** Colour scheme of a `<Theme>` scope. */
export const THEME_SCHEMES = ["light", "dark", "system"] as const
export type ThemeScheme = (typeof THEME_SCHEMES)[number]

/** Value carried by the theme context. */
export interface ThemeContextValue {
  /** Declared scheme for the subtree. */
  readonly type: ThemeScheme
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/**
 * Read the nearest {@link Theme} context, or `null` outside any provider
 * (components then assume the `"light"` default).
 */
export function useThemeContext(): ThemeContextValue | null {
  return useContext(ThemeContext)
}

/** Props for {@link Theme}. */
export interface ThemeProps {
  /** Subtree rendered under this scheme. */
  readonly children?: ReactNode
  /**
   * Colour scheme — `light · dark · system`. `system` follows the user's
   * preference (`color-scheme: light dark`). Defaults to `"light"`.
   */
  readonly type?: ThemeScheme
}

/**
 * Scheme provider (§24.4, D7, ADR-0013) — the first of the three era-two
 * providers. Scopes light/dark/system for its subtree by setting
 * `color-scheme` on a `display: contents` wrapper: every engine token pair
 * is authored as `light-dark(…)`, so the scheme resolves in CSS with no
 * re-render and no runtime CSS-in-JS. Nestable; the innermost scope wins.
 * Zero-config: with no `<Theme>` at all the document's own scheme applies
 * and components default to light.
 *
 * The wrapper carries `data-lq-theme` so stylesheets (and tests) can key off
 * the declared scheme, and `display: contents` keeps it out of layout. The
 * inline style is two keywords — no length or colour literal — so the
 * ADR-0003 token policy is untouched.
 */
export function Theme({ children, type = "light" }: ThemeProps): ReactElement {
  const contextValue = useMemo<ThemeContextValue>(() => ({ type }), [type])
  const colorScheme = type === "system" ? "light dark" : type
  return (
    <ThemeContext.Provider value={contextValue}>
      <div data-lq-theme={type} style={{ display: "contents", colorScheme }}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}
