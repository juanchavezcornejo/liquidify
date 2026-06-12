"use client"

import type { ReactElement, ReactNode } from "react"
import { createContext, useContext, useMemo } from "react"

/**
 * Backdrop volatility — how often the content behind the glass changes
 * (§24.6). The dev declares it; the engine never inspects or guesses what is
 * behind the glass (D1, no capture).
 */
export const BACKDROP_TYPES = ["static", "low", "high"] as const
export type BackdropType = (typeof BACKDROP_TYPES)[number]

/** Value carried by the backdrop context. */
export interface BackdropContextValue {
  /** Declared volatility for the subtree. */
  readonly type: BackdropType
}

const BackdropContext = createContext<BackdropContextValue | null>(null)

/**
 * Read the nearest {@link Backdrop} context, or `null` outside any provider
 * (surfaces then assume the `"low"` default).
 */
export function useBackdropContext(): BackdropContextValue | null {
  return useContext(BackdropContext)
}

/** Props for {@link Backdrop}. */
export interface BackdropProps {
  /** Subtree whose glass surfaces share this volatility declaration. */
  readonly children?: ReactNode
  /**
   * How volatile the backdrop is: `static` (will not change — paint once, no
   * animation loop) · `low` (changes a little — throttled, the default) ·
   * `high` (changes every frame — continuous loop). Defaults to `"low"`.
   */
  readonly type?: BackdropType
}

/**
 * Backdrop-volatility scope (§24.6, D7) — a perf declaration, **not** a
 * background element. It renders no DOM and takes no `src`: the backdrop is
 * whatever ordinary DOM sits behind the glass; this provider only tells the
 * engine how often that content changes so the render strategy (idle /
 * light-only / live, §24.6) can be derived without inspecting the page (D1).
 * Nestable — wrap a video hero in `type="high"` and leave the rest of the
 * page at the `low` default. Enforced by the `backdrop_prop_guard` checker.
 *
 * Surfaces under a `high` scope also opt into the high perf filter
 * (edge-lensing) — a volatile backdrop is the case worth the richer graph.
 *
 * @see §24.6 — the volatility knob
 * @see ADR-0013 — provider surface (Theme / Material / Backdrop)
 */
export function Backdrop({ children, type = "low" }: BackdropProps): ReactElement {
  const contextValue = useMemo<BackdropContextValue>(() => ({ type }), [type])
  return <BackdropContext.Provider value={contextValue}>{children}</BackdropContext.Provider>
}
