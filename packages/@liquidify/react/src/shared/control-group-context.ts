"use client"

import { type Context, createContext, useContext } from "react"
import type { LiquidTintValue } from "../liquid-component-props"
import type { Size } from "../sizing"

/** Internal environment shared by ControlGroup and its existing Button children. */
interface ControlGroupContextValue {
  readonly size: Extract<Size, "small" | "regular" | "large">
  readonly tint: LiquidTintValue | undefined
  readonly disabled: boolean
}

// Per-component entries are intentionally bundled independently. Share the
// context ID across those bundles so a /control-group provider reaches a
// /button consumer, including mixed root/subpath imports. The versioned slot
// stores only React's context object; all instance values remain in Providers.
const contextKey = Symbol.for("@liquidify/react/control-group-context/v1")
const contextRegistry = globalThis as typeof globalThis & {
  [contextKey]?: Context<ControlGroupContextValue | null>
}
contextRegistry[contextKey] ??= createContext<ControlGroupContextValue | null>(null)
export const ControlGroupContext = contextRegistry[contextKey]

/** Read group defaults through arbitrary consumer component wrappers. */
export const useControlGroup = (): ControlGroupContextValue | null => useContext(ControlGroupContext)
