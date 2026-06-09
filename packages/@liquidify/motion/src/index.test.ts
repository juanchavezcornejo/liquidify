import { describe, expect, it } from "vitest"
import { createScheduler, getSharedScheduler } from "./index"

describe("getSharedScheduler", () => {
  it("returns the same singleton across calls", () => {
    expect(getSharedScheduler()).toBe(getSharedScheduler())
  })
})

describe("createScheduler default rAF binding", () => {
  it("schedules and cancels via the real requestAnimationFrame when no deps are injected", () => {
    // Exercises the default raf/caf bindings (jsdom provides both); subscribing
    // starts the loop and the final unsubscribe cancels it without throwing.
    const sch = createScheduler()
    const off = sch.subscribe(() => {})
    expect(() => off()).not.toThrow()
  })
})
