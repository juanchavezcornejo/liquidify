"use client"

import type { ReactElement, ReactNode } from "react"
import { createContext, useContext, useMemo } from "react"

/**
 * App-controlled high-contrast level for a subtree (LQ-532/534). Increased
 * contrast is **colour-only** (ADR-0021): the engine remaps colour tokens to
 * their increased-contrast (-ic) siblings and never alters the material, blur,
 * or refraction warp. This provider lets an app drive that state explicitly,
 * independent of the OS `prefers-contrast` setting.
 *
 * - `auto` — follow the OS `prefers-contrast` setting (the default; the media
 *   query governs the -ic colour remap).
 * - `on` — force the high-contrast colour palette on the subtree regardless of
 *   the OS setting (stamps `data-glass-contrast="on"`, which the `glass.css`
 *   cascade reads to remap colour tokens — engine untouched).
 * - `off` — do not force at the app level. Cancels an ancestor `on` for this
 *   subtree. Note (CSS-first, ADR-0011): `off` cannot countermand the OS
 *   `prefers-contrast: more` media query — that colour remap always applies.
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
 * High-contrast scope (§24.5, ADR-0013/0021) — a context declaration, **not**
 * a styled element. It renders no DOM. Surfaces under a `level="on"` scope stamp
 * `data-glass-contrast="on"`, whose `glass.css` cascade remaps colour tokens to
 * their -ic siblings — colour only, the engine (material/blur/warp) is
 * untouched. Nestable — an inner `off` cancels an outer `on`.
 *
 * @see §24.5 — accessibility (colour-only)
 * @see ADR-0021 — accessibility is colour-only; the engine is never demoted
 * @see ADR-0013 — provider surface (Theme / Material / Backdrop / IncreaseContrast)
 */
export function IncreaseContrast({ children, level = "auto" }: IncreaseContrastProps): ReactElement {
  const value = useMemo<IncreaseContrastContextValue>(() => ({ level }), [level])
  return <IncreaseContrastContext.Provider value={value}>{children}</IncreaseContrastContext.Provider>
}
