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
   * Colour scheme — `light · dark · system`. `system` follows the user's
   * preference (`color-scheme: light dark`). Defaults to `"light"`.
   * @defaultValue "light"
   */
  readonly type?: ThemeScheme
}

/**
 * Scheme provider (§06, D7, ADR-0011) — an engine provider living in
 * `@liquidify/glass` beside {@link Material} and {@link Backdrop} because the
 * scheme governs the whole engine: every `--lq-glass-*` token pair and the
 * engine's default font colour are authored as `light-dark(…)` and resolve
 * against the `color-scheme` this provider sets.
 *
 * Scopes light/dark/system for its subtree by setting `color-scheme` on a
 * `display: contents` wrapper, so the scheme resolves in CSS with no re-render
 * and no runtime CSS-in-JS. Nestable; the innermost scope wins. Zero-config:
 * an explicit `<Theme>` without `type` defaults to light. With no `<Theme>`
 * at all, the document's own scheme applies; the distributed stylesheet seeds
 * `color-scheme: light dark` to follow the user's system preference.
 *
 * This scope draws no background. React portals retain its context but leave
 * its DOM inheritance; a custom portal must apply the declared scheme at its
 * destination (for example with another `<Theme>`).
 *
 * The wrapper carries `data-lq-theme` so stylesheets (and tests) can key off
 * the declared scheme. The inline style is two keywords — no length or colour
 * literal — so the ADR-0003 token policy is untouched.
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
