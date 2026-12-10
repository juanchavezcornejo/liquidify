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
 * Read the nearest {@link Theme} context, or `null` outside any provider.
 * This is the declared scheme: `"system"` remains `"system"` while CSS resolves
 * the effective appearance. Without a provider, CSS inherits the document's
 * scheme; the distributed stylesheet seeds `color-scheme: light dark`.
 */
export function useThemeContext(): ThemeContextValue | null {
  return useContext(ThemeContext)
}

/** Props for {@link Theme}. */
export interface ThemeProps {
  /** Subtree rendered under this scheme. */
  readonly children?: ReactNode
  /**
   * Sets the colour scheme for this subtree. Choose system to follow the user's appearance preference.
   * @defaultValue "light"
   */
  readonly type?: ThemeScheme
}

/**
 * Applies a colour scheme to a subtree. The nearest Theme sets the scheme for text and glass surfaces.
 *
 * @remarks
 * The wrapper uses `display: contents` and sets `color-scheme` without painting a background.
 * Its `data-lq-theme` attribute identifies the declared scheme. Omitting `type` selects light.
 * Outside a Theme, the document supplies the scheme. The distributed stylesheet allows light and dark.
 *
 * React portals retain the declared scheme in context. Apply it at a custom portal's
 * destination with another Theme so its DOM content inherits the same appearance.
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
