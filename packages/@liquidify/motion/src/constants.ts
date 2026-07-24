/**
 * Shared frame-timing constants (ADR-0008).
 *
 * `scheduler.ts` and `spring.ts` each clamp a delta to the same ceiling so a
 * long frame gap (tab backgrounded, GC pause) cannot diverge a stiff spring —
 * one chokepoint, defined once (A10).
 */
export const MAX_FRAME_S = 1 / 30
