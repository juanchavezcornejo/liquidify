"use client"

import { type Context, createContext, type ReactNode, useContext, useEffect } from "react"
import type {
  AdaptiveBarPlacement,
  AdaptiveInteractionTarget,
  AdaptiveLayoutController,
  NavigationSplitViewController,
} from "./use-navigation-split-view"

// Root and subpath bundles must share context identity, never instance state.
const key = Symbol.for("@liquidify/react/adaptive-layout-context/v1")
const registry = globalThis as typeof globalThis & {
  [key]?: {
    layout: Context<AdaptiveLayoutController | null>
    bar: Context<AdaptiveBarPlacement | null>
  }
}
// Internal identity is initialized synchronously only when this module is retained.
const contexts = /* @__PURE__ */ (() =>
  (registry[key] ??= {
    layout: createContext<AdaptiveLayoutController | null>(null),
    bar: createContext<AdaptiveBarPlacement | null>(null),
  }))()
export const AdaptiveLayoutContext = /* @__PURE__ */ (() => contexts.layout)()
export const AdaptiveBarContext = /* @__PURE__ */ (() => contexts.bar)()

type SplitCapabilities = Omit<NavigationSplitViewController, keyof AdaptiveLayoutController>
type AdaptiveOnly = AdaptiveLayoutController & { [Field in keyof SplitCapabilities]?: never }

/** Supply the adaptive fields alone or the complete split-view capabilities. */
export type AdaptiveLayoutProviderProps = (AdaptiveOnly | NavigationSplitViewController) & {
  /** Descendants that read the layout, including React portals. */
  children: ReactNode
}

/** Share a headless controller with regions, custom controls, and React portals. */
export function AdaptiveLayoutProvider({ children, ...controller }: AdaptiveLayoutProviderProps) {
  return <AdaptiveLayoutContext.Provider value={controller}>{children}</AdaptiveLayoutContext.Provider>
}

/** Returns null outside a layout; standalone regions remain usable. */
export function useAdaptiveLayoutContext(): AdaptiveLayoutController | null {
  return useContext(AdaptiveLayoutContext)
}

export interface AdaptiveLayoutInteractionOptions {
  active: boolean
  /** Defaults to the containing AppBar, or both bars outside one. */
  target?: AdaptiveInteractionTarget
}

/** Suspend automatic presentation while a caller-owned editor or overlay is active. */
export function useAdaptiveLayoutInteraction({ active, target }: AdaptiveLayoutInteractionOptions): void {
  const controller = useAdaptiveLayoutContext()
  const bar = useContext(AdaptiveBarContext)
  const register = controller?.registerInteraction
  const resolved = target ?? bar ?? "both"
  useEffect(() => {
    if (active) return register?.(resolved)
  }, [active, register, resolved])
}

/** Returns the containing split-view controller, or null in a standalone bar layout. */
export function useNavigationSplitViewContext(): NavigationSplitViewController | null {
  const controller = useAdaptiveLayoutContext()
  return controller && "setCompactOpen" in controller && typeof controller.setCompactOpen === "function"
    ? (controller as NavigationSplitViewController)
    : null
}
