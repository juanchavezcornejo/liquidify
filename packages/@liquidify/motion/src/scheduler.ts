/**
 * Shared frame scheduler (ADR-0008).
 *
 * One `requestAnimationFrame` loop drives every animating glass surface, rather
 * than each surface holding its own rAF — N springs, one loop. Subscribers get
 * the per-frame delta in seconds; the loop runs only while at least one
 * subscriber is registered and cancels itself when the last one leaves, so an
 * idle page schedules no frames.
 *
 * The rAF/cAF edge is injectable so the scheduler is unit-testable with a fake
 * clock (the default binds the browser's `requestAnimationFrame`).
 */
export type FrameCallback = (deltaSeconds: number) => void

export interface SchedulerDeps {
  readonly raf?: (cb: FrameRequestCallback) => number
  readonly caf?: (id: number) => void
}

export interface Scheduler {
  /** Register a per-frame callback; returns an unsubscribe fn. */
  subscribe(cb: FrameCallback): () => void
}

/** Cap dt so a long frame gap (tab backgrounded, GC pause) cannot diverge a
 *  stiff spring — every subscriber benefits from one chokepoint (A10). */
const MAX_FRAME_S = 1 / 30

export function createScheduler(deps: SchedulerDeps = {}): Scheduler {
  const raf = deps.raf ?? ((cb) => requestAnimationFrame(cb))
  const caf = deps.caf ?? ((id) => cancelAnimationFrame(id))

  const subscribers = new Set<FrameCallback>()
  let frameId: number | null = null
  let lastTs: number | null = null

  const loop = (ts: number): void => {
    const dt = lastTs === null ? 0 : Math.min((ts - lastTs) / 1000, MAX_FRAME_S)
    lastTs = ts
    // Snapshot so an unsubscribe during dispatch doesn't skip a sibling.
    for (const cb of [...subscribers]) cb(dt)
    frameId = subscribers.size > 0 ? raf(loop) : null
  }

  const start = (): void => {
    if (frameId !== null) return
    lastTs = null
    frameId = raf(loop)
  }

  const stop = (): void => {
    if (frameId === null) return
    caf(frameId)
    frameId = null
    lastTs = null
  }

  return {
    subscribe(cb: FrameCallback): () => void {
      subscribers.add(cb)
      start()
      return () => {
        subscribers.delete(cb)
        if (subscribers.size === 0) stop()
      }
    },
  }
}
