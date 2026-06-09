/**
 * Light controller (ADR-0008) — the composition seam that turns the pure spring,
 * scheduler and sensors into a running highlight driver, framework-agnostic so
 * any consumer (the glass React hook, a vanilla surface) can drive `uLight` /
 * `--lq-glass-light-*`.
 *
 * It binds the gated sensor to set a *target*, then springs the live light
 * toward that target on the shared frame loop, reporting the smoothed vector and
 * a settled flag (so a capture can wait for the highlight to land). When motion
 * is gated off (reduced-motion / coarse pointer) it never binds and never
 * schedules a frame: the light reports the resting value once and is settled.
 */
import type { Scheduler } from "./scheduler"
import { bindOrientation, bindPointer, type LightVector } from "./sensors"
import { isSettled, type SpringParams, type SpringState, stepSpring } from "./spring"

export interface LightControllerOptions {
  /** Element the pointer sensor measures against. */
  readonly el: HTMLElement
  /** Shared frame scheduler. */
  readonly scheduler: Scheduler
  /** Spring tuning for the highlight glide. */
  readonly params: SpringParams
  /** Gate result (reduced-motion / pointer-fine / permission). False = stay resting. */
  readonly bindSensors: boolean
  /** Use `deviceorientation` instead of `pointermove`. */
  readonly useOrientation?: boolean
  /** Resting light when no input / motion gated off. Default `[0, 0]`. */
  readonly resting?: LightVector
  /** Max device tilt (deg) mapped to the unit range (orientation source). */
  readonly maxTiltDeg?: number
  /** Called every frame with the smoothed light vector. */
  readonly onUpdate: (light: LightVector) => void
  /** Called when the settled state flips (e.g. to stamp a capture-ready flag). */
  readonly onSettled?: (settled: boolean) => void
}

export interface LightController {
  /** Unbind the sensor and leave the frame loop. */
  stop(): void
}

export function createLightController(options: LightControllerOptions): LightController {
  const resting = options.resting ?? ([0, 0] as const)

  if (!options.bindSensors) {
    options.onUpdate(resting)
    options.onSettled?.(true)
    return { stop: () => {} }
  }

  let target: LightVector = resting
  let sx: SpringState = { value: resting[0], velocity: 0 }
  let sy: SpringState = { value: resting[1], velocity: 0 }
  let settled = false

  const setTarget = (light: LightVector): void => {
    target = light
  }
  const unbindSensor = options.useOrientation
    ? bindOrientation(setTarget, options.maxTiltDeg)
    : bindPointer(options.el, setTarget)

  const unsubscribe = options.scheduler.subscribe((dt) => {
    sx = stepSpring(sx, target[0], dt, options.params)
    sy = stepSpring(sy, target[1], dt, options.params)
    options.onUpdate([sx.value, sy.value])
    const nowSettled = isSettled(sx, target[0]) && isSettled(sy, target[1])
    if (nowSettled !== settled) {
      settled = nowSettled
      options.onSettled?.(settled)
    }
  })

  return {
    stop: () => {
      unbindSensor()
      unsubscribe()
    },
  }
}
