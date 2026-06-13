"use client"

import type { ReactElement, ReactNode } from "react"
import { createContext, useContext, useMemo } from "react"

/**
 * App-controlled high-contrast level for a subtree (LQ-532). The engine
 * already demotes glass to `frosted` under the OS prefers-contrast setting;
 * this provider lets an app drive that state explicitly.
 *
 * - `auto` — follow the OS `prefers-contrast` setting (the default; the media
 *   query governs).
 * - `on` — force high contrast on the subtree: surfaces resolve to `frosted`
 *   and drop the refraction warp regardless of the OS setting.
 * - `off` — do not force at the app level. Cancels an ancestor `on` for this
 *   subtree. Note (CSS-first, ADR-0011): `off` cannot countermand the OS
 *   `prefers-contrast: more` media query — that fallback always applies.
 */
export const CONTRAST_LEVELS = ["auto", "on", "off"] as const
export type ContrastLevel = (typeof CONTRAST_LEVELS)[number]

/** Value carried by the increase-contrast context. */
export interface IncreaseContrastContextValue {
  /** Resolved contrast level for the subtree. */
  readonly level: ContrastLevel
}

const IncreaseContrastContext = createContext<IncreaseContrastContextValue | null>(null)

/**
 * Read the nearest {@link IncreaseContrast} context, or `null` outside any
 * provider (surfaces then assume the `"auto"` default).
 */
export function useIncreaseContrastContext(): IncreaseContrastContextValue | null {
  return useContext(IncreaseContrastContext)
}

/** Props for {@link IncreaseContrast}. */
export interface IncreaseContrastProps {
  /** Subtree whose glass surfaces share this contrast level. */
  readonly children?: ReactNode
  /**
   * `auto` (follow the OS setting, default) · `on` (force high contrast) ·
   * `off` (no app-level forcing; cancels an ancestor `on`).
   */
  readonly level?: ContrastLevel
}

/**
 * High-contrast scope (§24.5, ADR-0012/0013) — a context declaration, **not**
 * a styled element. It renders no DOM. Surfaces under a `level="on"` scope are
 * forced to the `frosted` material and drop the refraction warp (the
 * `data-glass-contrast="on"` cascade in `glass.css`), mirroring the OS
 * `prefers-contrast: more` fallback. Nestable — an inner `off` cancels an
 * outer `on`.
 *
 * @see §24.5 — accessibility fallbacks
 * @see ADR-0013 — provider surface (Theme / Material / Backdrop / IncreaseContrast)
 */
export function IncreaseContrast({ children, level = "auto" }: IncreaseContrastProps): ReactElement {
  const value = useMemo<IncreaseContrastContextValue>(() => ({ level }), [level])
  return <IncreaseContrastContext.Provider value={value}>{children}</IncreaseContrastContext.Provider>
}
