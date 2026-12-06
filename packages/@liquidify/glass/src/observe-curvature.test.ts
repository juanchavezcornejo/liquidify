import { afterEach, describe, expect, it, vi } from "vitest"
import { observeCurvature } from "./observe-curvature"

afterEach(() => vi.unstubAllGlobals())

describe("glass curvature observation", () => {
  it("shares an observer, reads the whole delivery before writing and releases the last target", () => {
    const instances: TestObserver[] = []
    class TestObserver {
      readonly observe = vi.fn()
      readonly unobserve = vi.fn()
      readonly disconnect = vi.fn()
      constructor(readonly deliver: ResizeObserverCallback) {
        instances.push(this)
      }
    }
    vi.stubGlobal("ResizeObserver", TestObserver)
    const a = document.createElement("div")
    const b = document.createElement("div")
    const events: string[] = []
    const measure = (label: string) => () => {
      events.push(`read ${label}`)
      return () => {
        events.push(`write ${label}`)
      }
    }
    const stopA = observeCurvature(a, measure("a"))
    const stopB = observeCurvature(b, measure("b"))
    const stopSecondA = observeCurvature(a, measure("second a"))
    expect(instances).toHaveLength(1)
    const [observer] = instances
    if (!observer) throw new Error("A ResizeObserver is required here")
    expect(observer.observe.mock.calls).toEqual([[a], [b]])
    const notify = () =>
      observer.deliver(
        [{ target: a }, { target: b }] as unknown as ResizeObserverEntry[],
        observer as unknown as ResizeObserver,
      )
    notify()
    expect(events).toEqual(["read a", "read second a", "read b", "write a", "write second a", "write b"])
    stopA?.()
    stopA?.()
    expect(observer.unobserve).not.toHaveBeenCalled()
    stopSecondA?.()
    expect(observer.unobserve).toHaveBeenCalledWith(a)
    events.length = 0
    notify()
    expect(events).toEqual(["read b", "write b"])
    stopB?.()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
    const stopAgain = observeCurvature(b, measure("remount"))
    expect(instances).toHaveLength(2)
    stopAgain?.()
  })
})
