/**
 * `@liquidify/motion` — first-party motion primitives for the glass engine
 * (ADR-0008).
 *
 * No third-party animation runtime ships here: a pure damped-spring integrator
 * and a shared rAF scheduler drive the warp / lens controllers in
 * `@liquidify/glass`. This entry is framework-agnostic. React morph components
 * live in the optional `@liquidify/motion/react` entry.
 */
export { createScheduler, type FrameCallback, type Scheduler, type SchedulerDeps } from "./scheduler"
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
