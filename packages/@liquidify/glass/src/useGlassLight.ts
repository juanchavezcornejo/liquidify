"use client"

import {
  createLightController,
  getSharedScheduler,
  type LightVector,
  type Scheduler,
  type SpringParams,
  shouldBindPointerMotion,
} from "@liquidify/motion"
import { type RefObject, useEffect, useState } from "react"

/**
 * React binding for the `@liquidify/motion` engine (ADR-0008/0009). Drives the
 * glass light from live pointer / device-orientation input, spring-smoothed on
 * the shared frame loop, and returns the current `[x, y]` light vector plus a
 * settled flag.
 *
 * Accessibility is authoritative: under `prefers-reduced-motion: reduce` (or a
 * coarse pointer, for the pointer source) the hook never binds a sensor — the
 * light stays at its resting value and reports settled immediately. The
 * resulting `light` vector drives the `--lq-glass-light-x/y` surface-light
 * custom properties (§24.10), so the highlight tracks input without a remount.
 */
export interface UseGlassLightOptions {
  /** Master switch (e.g. a `?motion=live` lab flag). Default true. */
  readonly enabled?: boolean
  /** Use `deviceorientation` instead of `pointermove`. */
  readonly useOrientation?: boolean
  /** Spring tuning for the highlight glide. */
  readonly params?: SpringParams
  /** Resting light when idle / motion gated off. Default `[0, 0]`. */
  readonly resting?: LightVector
  /** Max device tilt (deg) mapped to the unit range (orientation source). */
  readonly maxTiltDeg?: number
  /** Frame scheduler override (tests inject a hand-driven clock). */
  readonly scheduler?: Scheduler
}

export interface GlassLight {
  readonly light: LightVector
  readonly settled: boolean
}

/** Apple-ish spring: snappy approach, no visible overshoot on the highlight. */
const DEFAULT_PARAMS: SpringParams = { stiffness: 170, damping: 22, mass: 1 }

const matches = (query: string): boolean =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches

export function useGlassLight(ref: RefObject<HTMLElement | null>, options: UseGlassLightOptions = {}): GlassLight {
  const resting = options.resting ?? ([0, 0] as const)
  const [light, setLight] = useState<LightVector>(resting)
  const [settled, setSettled] = useState(true)

  const enabled = options.enabled ?? true
  const useOrientation = options.useOrientation ?? false

  useEffect(() => {
    const el = ref.current
    /* v8 ignore next */
    if (el === null) return

    const reducedMotion = matches("(prefers-reduced-motion: reduce)")
    const pointerFine = matches("(pointer: fine)")
    // Pointer needs a fine pointer; orientation does not (it is permission-gated
    // by the consuming app, ADR-0009 §2). Reduced-motion vetoes both.
    const gate = useOrientation ? !reducedMotion : shouldBindPointerMotion({ reducedMotion, pointerFine })
    const bindSensors = enabled && gate

    const controller = createLightController({
      el,
      scheduler: options.scheduler ?? getSharedScheduler(),
      params: options.params ?? DEFAULT_PARAMS,
      bindSensors,
      useOrientation,
      resting,
      maxTiltDeg: options.maxTiltDeg,
      onUpdate: setLight,
      onSettled: setSettled,
    })
    return controller.stop
    // resting is a stable literal per render; spread its axes to avoid identity churn.
  }, [ref, enabled, useOrientation, options.scheduler, options.params, options.maxTiltDeg, resting[0], resting[1]])

  return { light, settled }
}
