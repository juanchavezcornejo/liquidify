import { describe, expect, it } from "vitest"
import { createScheduler } from "./scheduler"

/** A controllable rAF stand-in: the test drives frames by calling `tick(ts)`. */
function fakeRaf() {
  let pending: FrameRequestCallback | null = null
  let rafCalls = 0
  let cafCalls = 0
  return {
    raf: (cb: FrameRequestCallback): number => {
      pending = cb
      rafCalls++
      return rafCalls
    },
    caf: (_id: number): void => {
      cafCalls++
      pending = null
    },
    tick: (ts: number): void => {
      const cb = pending
      pending = null
      cb?.(ts)
    },
    get rafCalls() {
      return rafCalls
    },
    get cafCalls() {
      return cafCalls
    },
    get pending() {
      return pending
    },
  }
}

describe("createScheduler", () => {
  it("reports dt=0 on the first frame, then elapsed seconds thereafter", () => {
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    const dts: number[] = []
    sch.subscribe((dt) => dts.push(dt))
    clock.tick(1000)
    clock.tick(1016)
    expect(dts[0]).toBe(0)
    expect(dts[1]).toBeCloseTo(0.016, 5)
  })

  it("clamps the frame delta on a long gap so springs cannot diverge (A10)", () => {
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    const dts: number[] = []
    sch.subscribe((dt) => dts.push(dt))
    clock.tick(1000) // first frame: dt 0
    clock.tick(2000) // a 1s gap is clamped to 1/30s
    expect(dts[1]).toBeCloseTo(1 / 30, 5)
  })

  it("shares a single rAF loop across multiple subscribers", () => {
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    let a = 0
    let b = 0
    sch.subscribe(() => a++)
    sch.subscribe(() => b++)
    const before = clock.rafCalls
    clock.tick(1000)
    clock.tick(1016)
    expect(a).toBe(2)
    expect(b).toBe(2)
    // Two frames after the subscriptions => exactly two new rAF requests, not one per subscriber.
    expect(clock.rafCalls - before).toBe(2)
  })

  it("stops the loop when the last subscriber unsubscribes", () => {
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    let calls = 0
    const off = sch.subscribe(() => calls++)
    clock.tick(1000)
    off()
    expect(clock.cafCalls).toBe(1)
    expect(clock.pending).toBeNull()
    clock.tick(1016) // no pending frame — nothing runs
    expect(calls).toBe(1)
  })

  it("self-cancels the loop when a subscriber unsubscribes itself mid-frame", () => {
    // Covers the loop's "subscribers emptied during dispatch" path: the frame
    // ends with zero subscribers, so it schedules no next frame.
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    let calls = 0
    let off: () => void = () => {}
    off = sch.subscribe(() => {
      calls++
      off()
    })
    clock.tick(1000)
    expect(calls).toBe(1)
    expect(clock.pending).toBeNull() // no next frame queued
    clock.tick(1016)
    expect(calls).toBe(1)
  })

  it("keeps running for remaining subscribers when one unsubscribes", () => {
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    let a = 0
    let b = 0
    const offA = sch.subscribe(() => a++)
    sch.subscribe(() => b++)
    clock.tick(1000)
    offA()
    clock.tick(1016)
    expect(a).toBe(1)
    expect(b).toBe(2)
    expect(clock.cafCalls).toBe(0)
  })
})
