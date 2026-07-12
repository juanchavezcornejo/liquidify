/**
 * Damped-spring integrator (ADR-0008).
 *
 * The pointer/tilt-driven glass light is continuous input that cannot be
 * pre-declared as WAAPI keyframes, so it is driven by a spring rather than a
 * linear tween — a linear approach reads mechanical against Apple's
 * spring-damped highlights. This is the pure heart of the motion engine: one
 * semi-implicit-Euler step of a mass-spring-damper, `(state, target, dt)`
 * returning the next state. The frame scheduler (see `./scheduler`) calls it
 * once per frame.
 */
import { MAX_FRAME_S } from "./constants"

/** One axis of spring state: current value and its velocity. */
export interface SpringState {
  readonly value: number
  readonly velocity: number
}

/** Spring tuning. Higher stiffness = snappier; higher damping = less overshoot. */
export interface SpringParams {
  readonly stiffness: number
  readonly damping: number
  /** Defaults to 1 when omitted. */
  readonly mass?: number
}

/**
 * Advance the spring one step toward `target` over `rawDt` seconds. Pure —
 * returns a fresh state. `rawDt === 0` is a no-op (returns the same state) so a
 * paused or zero-delta frame never perturbs the value; a long gap is clamped to
 * {@link MAX_FRAME_S} (shared with the scheduler's own clamp, see `./constants`)
 * so the integrator stays stable.
 */
export function stepSpring(state: SpringState, target: number, rawDt: number, params: SpringParams): SpringState {
  if (rawDt === 0) return state
  const dt = Math.min(rawDt, MAX_FRAME_S)
  // A non-positive mass would divide the force by zero (or flip its sign),
  // poisoning `value`/`velocity` with Infinity/NaN forever — guard it to the
  // same default as an omitted mass.
  const mass = params.mass !== undefined && params.mass > 0 ? params.mass : 1
  const force = -params.stiffness * (state.value - target) - params.damping * state.velocity
  const acceleration = force / mass
  const velocity = state.velocity + acceleration * dt
  const value = state.value + velocity * dt
  return { value, velocity }
}

/**
 * Whether the spring has effectively reached `target` and stopped — both the
 * displacement and the velocity are within `epsilon`. Used to stamp a settled
 * flag (so a capture waits for the highlight to land) and to let the scheduler
 * drop a settled spring from the frame loop.
 */
export function isSettled(state: SpringState, target: number, epsilon = 0.01): boolean {
  return Math.abs(state.value - target) <= epsilon && Math.abs(state.velocity) <= epsilon
}
