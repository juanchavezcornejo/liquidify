import { describe, expect, it, vi } from "vitest"
import { createLightController } from "./controller"
import { createScheduler } from "./scheduler"

const RECT = { left: 0, top: 0, width: 100, height: 100 } as DOMRect
const SPRING = { stiffness: 170, damping: 26, mass: 1 }

/** Controllable rAF so the test advances the spring frame by frame. */
function driver() {
  let pending: FrameRequestCallback | null = null
  return {
    raf: (cb: FrameRequestCallback) => {
      pending = cb
      return 1
    },
    caf: () => {
      pending = null
    },
    advance: (frames: number, dtMs = 16) => {
      let ts = 0
      for (let i = 0; i < frames && pending !== null; i++) {
        ts += dtMs
        const cb = pending
        pending = null
        cb(ts)
      }
    },
  }
}

describe("createLightController", () => {
  it("stays at the resting light and never subscribes when motion is gated off", () => {
    const d = driver()
    const scheduler = createScheduler({ raf: d.raf, caf: d.caf })
    const el = document.createElement("div")
    el.getBoundingClientRect = () => RECT
    const onUpdate = vi.fn()
    const onSettled = vi.fn()
    const ctrl = createLightController({
      el,
      scheduler,
      params: SPRING,
      bindSensors: false,
      onUpdate,
      onSettled,
    })
    expect(onUpdate).toHaveBeenCalledWith([0, 0])
    expect(onSettled).toHaveBeenLastCalledWith(true)
    // No frame loop scheduled (no pending rAF) and a pointer move is ignored.
    el.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 100 }))
    d.advance(50)
    expect(onUpdate).toHaveBeenCalledTimes(1)
    ctrl.stop()
  })

  it("springs the light toward the pointer target and settles", () => {
    const d = driver()
    const scheduler = createScheduler({ raf: d.raf, caf: d.caf })
    const el = document.createElement("div")
    el.getBoundingClientRect = () => RECT
    const updates: [number, number][] = []
    const onUpdate = vi.fn((l: readonly [number, number]) => updates.push([l[0], l[1]]))
    const onSettled = vi.fn()
    const ctrl = createLightController({ el, scheduler, params: SPRING, bindSensors: true, onUpdate, onSettled })

    // Pointer to bottom-right corner => target [1, 1].
    el.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 100 }))
    d.advance(400)

    const last = updates[updates.length - 1] ?? [0, 0]
    expect(last[0]).toBeCloseTo(1, 2)
    expect(last[1]).toBeCloseTo(1, 2)
    expect(onSettled).toHaveBeenLastCalledWith(true)
    ctrl.stop()
  })

  it("springs toward a device-orientation target when useOrientation is set", () => {
    const d = driver()
    const scheduler = createScheduler({ raf: d.raf, caf: d.caf })
    const el = document.createElement("div")
    el.getBoundingClientRect = () => RECT
    const updates: [number, number][] = []
    const ctrl = createLightController({
      el,
      scheduler,
      params: SPRING,
      bindSensors: true,
      useOrientation: true,
      maxTiltDeg: 30,
      onUpdate: (l) => updates.push([l[0], l[1]]),
    })
    const ev = new Event("deviceorientation") as DeviceOrientationEvent
    Object.defineProperty(ev, "gamma", { value: 30 }) // full right tilt -> x = 1
    Object.defineProperty(ev, "beta", { value: -30 }) // full forward tilt -> y = -1
    window.dispatchEvent(ev)
    d.advance(400)
    const last = updates[updates.length - 1] ?? [0, 0]
    expect(last[0]).toBeCloseTo(1, 2)
    expect(last[1]).toBeCloseTo(-1, 2)
    ctrl.stop()
  })

  it("unbinds the sensor and stops the loop on stop()", () => {
    const d = driver()
    const scheduler = createScheduler({ raf: d.raf, caf: d.caf })
    const el = document.createElement("div")
    el.getBoundingClientRect = () => RECT
    const onUpdate = vi.fn()
    const ctrl = createLightController({ el, scheduler, params: SPRING, bindSensors: true, onUpdate })
    d.advance(5)
    const countAtStop = onUpdate.mock.calls.length
    ctrl.stop()
    el.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 100 }))
    d.advance(50)
    expect(onUpdate.mock.calls.length).toBe(countAtStop)
  })
})
