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

  it("is idempotent when the same unsubscribe runs twice (stop() early-return)", () => {
    // The second unsubscribe re-enters stop() with frameId already null: the
    // guard must early-return instead of cancelling a frame it never scheduled.
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    const off = sch.subscribe(() => {})
    off()
    expect(clock.cafCalls).toBe(1)
    off() // frameId is already null — stop() returns without a second caf()
    expect(clock.cafCalls).toBe(1)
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

  it("isolates a throwing subscriber so a healthy sibling keeps receiving frames", () => {
    // Phase 1 item 1: loop() must wrap each subscriber invocation in
    // try/catch (report/remove the throwing one) so one exception can't
    // prevent the frameId re-arm and starve every other subscriber.
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    let healthyCalls = 0
    sch.subscribe(() => {
      throw new Error("boom")
    })
    sch.subscribe(() => healthyCalls++)
    expect(() => clock.tick(1000)).not.toThrow()
    expect(healthyCalls).toBe(1)
    // The loop must have re-armed itself despite the throw.
    expect(clock.pending).not.toBeNull()
    clock.tick(1016)
    expect(healthyCalls).toBe(2)
  })

  it("floors dt at 0 on a non-monotonic rAF timestamp (clock went backwards)", () => {
    const clock = fakeRaf()
    const sch = createScheduler({ raf: clock.raf, caf: clock.caf })
    const dts: number[] = []
    sch.subscribe((dt) => dts.push(dt))
    clock.tick(1000) // first frame: dt 0
    clock.tick(900) // timestamp went backwards
    expect(dts[1]).toBeGreaterThanOrEqual(0)
    expect(dts[1]).toBe(0)
  })

  it("reports and swallows a throwing raf() re-arm without stranding frameId", () => {
    // Covers the restart guard's own try/catch: if raf() itself throws while
    // re-arming the next frame, that must never propagate out of loop() (a
    // throwing dispatch call is as dangerous as a throwing subscriber), and
    // frameId must land back at null rather than a value raf() never
    // actually returned — otherwise a later subscribe()/unsubscribe() could
    // be stranded believing a frame is scheduled when none is.
    let rafCalls = 0
    let pending: FrameRequestCallback | null = null
    const raf = (cb: FrameRequestCallback): number => {
      rafCalls++
      if (rafCalls === 2) {
        throw new Error("raf boom")
      }
      pending = cb
      return rafCalls
    }
    const caf = () => {}
    const errors: unknown[] = []
    const sch = createScheduler({ raf, caf, onSubscriberError: (err) => errors.push(err) })
    let calls = 0
    sch.subscribe(() => calls++)
    expect(() => {
      const cb = pending
      pending = null
      cb?.(1000)
    }).not.toThrow()
    expect(calls).toBe(1)
    expect(errors).toEqual([new Error("raf boom")])
    // frameId was reset to null by the catch, so a fresh subscribe() must be
    // free to call raf() again rather than being stuck behind a stale id.
    expect(pending).toBeNull()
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
