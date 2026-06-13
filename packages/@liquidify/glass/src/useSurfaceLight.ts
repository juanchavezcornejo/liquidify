"use client"

import type { RefObject } from "react"
import { useEffect } from "react"
import { type GlassLight, type UseGlassLightOptions, useGlassLight } from "./useGlassLight"

/** Options for {@link useSurfaceLight}. */
export interface UseSurfaceLightOptions extends UseGlassLightOptions {
  /**
   * Sheen strength written to `--lq-glass-light-intensity` (0..1). The
   * `glass.css` sheen rests invisible at 0; the hook raises it so the
   * highlight appears only on surfaces that opted into the light track.
   *
   * @defaultValue `0.35`
   */
  readonly intensity?: number
}

/**
 * Surface-light binding (§24.10, LQ-514) — the cross-browser track of the
 * fluid behaviour. Wraps {@link useGlassLight} (pointer/tilt sensors →
 * spring → smoothed vector, a11y-gated per ADR-0009) and writes the result
 * to the element as custom properties:
 *
 * - `--lq-glass-light-x` / `--lq-glass-light-y` — unit-range position the
 *   `glass.css` sheen gradient tracks;
 * - `--lq-glass-light-intensity` — sheen visibility (0 = the resting,
 *   baseline-stable invisible state).
 *
 * Works in Safari/Firefox where the warp no-ops (§24.3): the sheen is pure
 * CSS gradient on the surface, so the "liquid light" reads everywhere.
 * Under `prefers-reduced-motion` the sensors never bind (useGlassLight's
 * gate) and the light holds the resting frame — both tracks freeze, per
 * §24.10. Properties are written via `setProperty`, not JSX style, so the
 * ADR-0003 carve-out is untouched.
 */
export function useSurfaceLight(ref: RefObject<HTMLElement | null>, options: UseSurfaceLightOptions = {}): GlassLight {
  const result = useGlassLight(ref, options)
  const intensity = options.intensity ?? 0.35
  const [x, y] = result.light

  useEffect(() => {
    const el = ref.current
    /* v8 ignore next */
    if (el === null) return
    el.style.setProperty("--lq-glass-light-x", String(x))
    el.style.setProperty("--lq-glass-light-y", String(y))
    el.style.setProperty("--lq-glass-light-intensity", String(intensity))
  }, [ref, x, y, intensity])

  // Cleanup split from the write effect: the light vector updates every
  // animated frame, and removing+rewriting three properties per frame would
  // double the style churn. This effect runs only on unmount.
  useEffect(() => {
    const el = ref.current
    return () => {
      el?.style.removeProperty("--lq-glass-light-x")
      el?.style.removeProperty("--lq-glass-light-y")
      el?.style.removeProperty("--lq-glass-light-intensity")
    }
  }, [ref])

  return result
}
