import { describe, expect, it } from "vitest"
import { createScheduler } from "./scheduler"

function clock() {
  let id = 0
  const pending = new Map<number, FrameRequestCallback>()
  return {
    pending,
    raf: (callback: FrameRequestCallback) => {
      pending.set(++id, callback)
      return id
    },
    caf: (handle: number) => {
      pending.delete(handle)
    },
    tick: (time: number) => {
      const callbacks = [...pending.values()]
      pending.clear()
      for (const callback of callbacks) callback(time)
    },
  }
}

describe("scheduler lifecycle regressions", () => {
  it("keeps one frame loop when the last subscriber replaces itself during dispatch", () => {
    const frame = clock()
    const scheduler = createScheduler(frame)
    let replacementCalls = 0
    let off = () => {}
    off = scheduler.subscribe(() => {
      off()
      scheduler.subscribe(() => {
        replacementCalls++
      })
    })
    frame.tick(0)
    expect(frame.pending.size).toBe(1)
    frame.tick(16)
    expect(replacementCalls).toBe(1)
    expect(frame.pending.size).toBe(1)
  })

  it("does not invoke a sibling cancelled earlier in the same frame", () => {
    const frame = clock()
    const scheduler = createScheduler(frame)
    let cancelledCalls = 0
    let cancel = () => {}
    scheduler.subscribe(() => {
      cancel()
    })
    cancel = scheduler.subscribe(() => {
      cancelledCalls++
    })
    frame.tick(0)
    expect(cancelledCalls).toBe(0)
  })

  it("keeps healthy subscribers running when the error observer also throws", () => {
    const frame = clock()
    const scheduler = createScheduler({
      ...frame,
      onSubscriberError: () => {
        throw new Error("observer")
      },
    })
    let healthyCalls = 0
    scheduler.subscribe(() => {
      throw new Error("subscriber")
    })
    scheduler.subscribe(() => {
      healthyCalls++
    })
    expect(() => frame.tick(0)).not.toThrow()
    frame.tick(16)
    expect(healthyCalls).toBe(2)
    expect(frame.pending.size).toBe(1)
  })

  it("rolls back a subscription when scheduling its initial frame fails", () => {
    const frame = clock()
    let fail = true
    const scheduler = createScheduler({
      ...frame,
      raf: (callback) => {
        if (fail) throw new Error("unavailable")
        return frame.raf(callback)
      },
    })
    let abandonedCalls = 0
    expect(() =>
      scheduler.subscribe(() => {
        abandonedCalls++
      }),
    ).toThrow("unavailable")
    fail = false
    const off = scheduler.subscribe(() => {})
    frame.tick(0)
    off()
    expect(abandonedCalls).toBe(0)
    expect(frame.pending.size).toBe(0)
  })
})
