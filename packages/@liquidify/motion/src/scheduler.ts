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
import { MAX_FRAME_S } from "./constants"

export type FrameCallback = (deltaSeconds: number) => void

export interface SchedulerDeps {
  readonly raf?: (cb: FrameRequestCallback) => number
  readonly caf?: (id: number) => void
  /**
   * Called (never thrown) when a subscriber throws mid-frame, after it has
   * already been removed. Defaults to a no-op so a misbehaving subscriber
   * can never unwind through `loop` — that would skip every sibling still
   * due this frame and, worse, stop the frameId from re-arming.
   */
  readonly onSubscriberError?: (err: unknown) => void
}

export interface Scheduler {
  /** Register a per-frame callback; returns an unsubscribe fn. */
  subscribe(cb: FrameCallback): () => void
}

export function createScheduler(deps: SchedulerDeps = {}): Scheduler {
  const raf = deps.raf ?? ((cb) => requestAnimationFrame(cb))
  const caf = deps.caf ?? ((id) => cancelAnimationFrame(id))
  const onSubscriberError = deps.onSubscriberError ?? (() => {})
  const reportError = (error: unknown): void => {
    try {
      onSubscriberError(error)
    } catch {
      // Diagnostics must not interrupt unrelated animation subscribers.
    }
  }

  // Keyed by a per-call token (not the callback itself) so subscribing the
  // same function reference twice registers two independent entries —
  // a `Set<FrameCallback>` would collapse them into one, and either
  // unsubscribe would silently drop both.
  const subscribers = new Map<symbol, FrameCallback>()
  let frameId: number | null = null
  let lastTs: number | null = null
  let dispatching = false

  const loop = (ts: number): void => {
    frameId = null
    dispatching = true
    const rawDt = lastTs === null ? 0 : (ts - lastTs) / 1000
    // Floor at 0 so a non-monotonic rAF timestamp (clock went backwards)
    // never produces a negative dt, then cap the long-gap side (A10).
    const dt = Math.min(Math.max(rawDt, 0), MAX_FRAME_S)
    lastTs = ts
    // Snapshot so an unsubscribe during dispatch doesn't skip a sibling.
    // Each callback runs in its own try/catch: a throwing subscriber is
    // reported and dropped, but can never stop a healthy sibling from
    // receiving this frame or prevent the frameId re-arm below.
    for (const [token, cb] of [...subscribers]) {
      if (!subscribers.has(token)) continue
      try {
        cb(dt)
      } catch (err) {
        subscribers.delete(token)
        reportError(err)
      }
    }
    // Restart guard: frameId is only ever left non-null once `raf` has
    // actually accepted the next callback, so a failure here can never
    // strand subscribe() behind a stale, unscheduled frameId.
    dispatching = false
    if (subscribers.size > 0) {
      try {
        frameId = raf(loop)
      } catch (err) {
        frameId = null
        reportError(err)
      }
    }
  }

  const start = (): void => {
    if (frameId !== null || dispatching) return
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
      const token = Symbol("subscriber")
      subscribers.set(token, cb)
      try {
        start()
      } catch (error) {
        subscribers.delete(token)
        throw error
      }
      return () => {
        subscribers.delete(token)
        if (subscribers.size === 0) stop()
      }
    },
  }
}
