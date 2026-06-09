/**
 * `@liquidify/motion` — first-party motion engine for the glass light (ADR-0008).
 *
 * No third-party animation runtime ships here: a pure damped-spring integrator
 * and a shared rAF scheduler drive the pointer/tilt-tracked highlight, behind the
 * a11y gate of ADR-0009. The React binding (`useGlassLight`) lives in
 * `@liquidify/glass`; this package is framework-agnostic.
 */
export { createLightController, type LightController, type LightControllerOptions } from "./controller"
export { createScheduler, type FrameCallback, type Scheduler, type SchedulerDeps } from "./scheduler"
export {
  bindOrientation,
  bindPointer,
  type LightVector,
  orientationToLight,
  pointerToLight,
  shouldBindPointerMotion,
} from "./sensors"
export { isSettled, type SpringParams, type SpringState, stepSpring } from "./spring"

import { createScheduler, type Scheduler } from "./scheduler"

let shared: Scheduler | null = null

/**
 * The process-wide frame scheduler — one rAF loop for every animating glass
 * surface (ADR-0008 §3). Created on first use so an SSR import schedules nothing.
 */
export function getSharedScheduler(): Scheduler {
  if (shared === null) shared = createScheduler()
  return shared
}
