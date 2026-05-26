import { describe, expect, it, vi } from "vitest"
import { coalesceMicrotask } from "./coalesce"

const flushMicrotasks = (): Promise<void> => Promise.resolve()

describe("coalesceMicrotask", () => {
  it("runs the callback once per microtask however many times it is scheduled", async () => {
    const fn = vi.fn()
    const schedule = coalesceMicrotask(fn)
    schedule()
    schedule()
    schedule()
    // Burst is collapsed: nothing runs synchronously, exactly one run after.
    expect(fn).not.toHaveBeenCalled()
    await flushMicrotasks()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it("re-arms after the microtask drains so a later burst runs again", async () => {
    const fn = vi.fn()
    const schedule = coalesceMicrotask(fn)
    schedule()
    await flushMicrotasks()
    expect(fn).toHaveBeenCalledTimes(1)
    schedule()
    await flushMicrotasks()
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
