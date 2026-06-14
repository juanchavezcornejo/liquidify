"use client"

import { getSharedScheduler } from "@liquidify/motion"
import type { RefObject } from "react"
import { useEffect, useState } from "react"
import { createLiquidLens, type LiquidLens, type LiquidLensOptions } from "./liquid-lens"

export type { LiquidLens }

/** Hook options: everything from the controller except the DOM bindings. */
export type UseLiquidLensOptions = Omit<LiquidLensOptions, "el" | "scheduler"> & {
  /** Scheduler override — tests inject; live callers use the shared loop. */
  readonly scheduler?: LiquidLensOptions["scheduler"]
}

/**
 * React binding for {@link createLiquidLens} (§04). Creates the controller
 * once the surface ref resolves, tears it down on unmount, and hands the
 * morph surface (`grab`/`release`/`moveTo`) to the component. Returns `null`
 * on the server and the first client render — callers optional-chain.
 */
export function useLiquidLens(ref: RefObject<HTMLElement | null>, options: UseLiquidLensOptions): LiquidLens | null {
  const [lens, setLens] = useState<LiquidLens | null>(null)
  const { shape, scheduler } = options
  // Spring/scale tuning is engine-token data, not reactive state: the first
  // render's values win for the lifetime of the controller.
  const [initial] = useState(() => options)

  useEffect(() => {
    const el = ref.current
    /* v8 ignore next -- null-ref guard for the effect running before the surface mounts; tests render the host before the effect fires so ref.current is always populated, making the early return unreachable */
    if (el === null) return
    const controller = createLiquidLens({
      ...initial,
      shape,
      el,
      scheduler: scheduler ?? getSharedScheduler(),
    })
    setLens(controller)
    return () => {
      controller.stop()
      setLens(null)
    }
  }, [ref, shape, scheduler, initial])

  return lens
}
