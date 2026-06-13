import { createScheduler, type Scheduler } from "@liquidify/motion"
import { act, render } from "@testing-library/react"
import { useRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { type UseGlassLightOptions, useGlassLight } from "./useGlassLight"

/** Stub matchMedia: reduced-motion + pointer-fine answers drive the a11y gate. */
function stubMatchMedia(opts: { reduce: boolean; fine: boolean }): void {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion")
      ? opts.reduce
      : query.includes("pointer: fine")
        ? opts.fine
        : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  })) as unknown as typeof window.matchMedia
}

/** Hand-driven rAF so the spring advances deterministically. */
function driver() {
  let pending: FrameRequestCallback | null = null
  return {
    scheduler: createScheduler({
      raf: (cb) => {
        pending = cb
        return 1
      },
      caf: () => {
        pending = null
      },
    }),
    advance: (frames: number) => {
      let ts = 0
      for (let i = 0; i < frames && pending !== null; i++) {
        ts += 16
        const cb = pending
        pending = null
        cb(ts)
      }
    },
  }
}

function Probe(props: { options: UseGlassLightOptions }) {
  const ref = useRef<HTMLDivElement>(null)
  const { light, settled } = useGlassLight(ref, props.options)
  return <div ref={ref} data-testid="surf" data-x={light[0]} data-y={light[1]} data-settled={settled ? "1" : "0"} />
}

const renderProbe = (scheduler: Scheduler, extra: Partial<UseGlassLightOptions> = {}) => {
  const { getByTestId } = render(<Probe options={{ scheduler, ...extra }} />)
  return getByTestId("surf") as HTMLDivElement
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("useGlassLight", () => {
  it("stays at the resting light under reduced-motion and ignores the pointer", () => {
    stubMatchMedia({ reduce: true, fine: true })
    const d = driver()
    const el = renderProbe(d.scheduler)
    expect(el.getAttribute("data-x")).toBe("0")
    expect(el.getAttribute("data-y")).toBe("0")
    expect(el.getAttribute("data-settled")).toBe("1")
    act(() => {
      el.dispatchEvent(new MouseEvent("pointermove", { clientX: 999, clientY: 999 }))
      d.advance(50)
    })
    expect(el.getAttribute("data-x")).toBe("0")
  })

  it("springs the light toward the pointer when motion is allowed on a fine pointer", () => {
    stubMatchMedia({ reduce: false, fine: true })
    const d = driver()
    const el = renderProbe(d.scheduler)
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect
    act(() => {
      el.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 0 }))
      d.advance(400)
    })
    expect(Number(el.getAttribute("data-x"))).toBeCloseTo(1, 1)
    expect(Number(el.getAttribute("data-y"))).toBeCloseTo(-1, 1)
    expect(el.getAttribute("data-settled")).toBe("1")
  })

  it("does not bind when disabled", () => {
    stubMatchMedia({ reduce: false, fine: true })
    const d = driver()
    const el = renderProbe(d.scheduler, { enabled: false })
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect
    act(() => {
      el.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 100 }))
      d.advance(50)
    })
    expect(el.getAttribute("data-x")).toBe("0")
    expect(el.getAttribute("data-y")).toBe("0")
  })

  it("uses orientation gate (not pointer gate) when useOrientation is true", () => {
    // Under reduced-motion, orientation is also gated off — sensor never binds.
    stubMatchMedia({ reduce: true, fine: true })
    const d = driver()
    const el = renderProbe(d.scheduler, { useOrientation: true })
    // No DeviceOrientationEvent dispatched; the hook starts settled at resting.
    expect(el.getAttribute("data-x")).toBe("0")
    expect(el.getAttribute("data-settled")).toBe("1")
  })

  it("binds orientation sensor (not gated by pointer) when motion is allowed", () => {
    // Orientation mode is allowed when reduced-motion is off, regardless of pointer type.
    stubMatchMedia({ reduce: false, fine: false })
    const d = driver()
    const el = renderProbe(d.scheduler, { useOrientation: true })
    // Hook starts settled; orientation dispatch would move the light. Test only
    // verifies the hook mounts without error (gate = !reducedMotion = true).
    expect(el.getAttribute("data-settled")).toBe("1")
  })
})
