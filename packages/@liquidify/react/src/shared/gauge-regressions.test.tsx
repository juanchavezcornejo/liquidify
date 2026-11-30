/** Mutation-Probe: remove Gauge's serialized fraction or explicit aria-valuetext precedence; these regressions fail. */

import { IncreaseContrast } from "@liquidify/glass"
import { cleanup, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Gauge } from "../components/gauge/gauge"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Gauge audit regressions", () => {
  it("disconnects adaptive label observers on StrictMode replay, variant change, and unmount", () => {
    const observers: { observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }[] = []
    class Observer {
      observe = vi.fn()
      disconnect = vi.fn()
      constructor() {
        observers.push(this)
      }
    }
    vi.stubGlobal("ResizeObserver", Observer)
    const { rerender, unmount } = render(
      <StrictMode>
        <Gauge aria-valuetext={String(0.68)} label="Expanded label" value={0.68} variant="accessoryCircularCapacity" />
      </StrictMode>,
    )
    const ringObservers = observers.filter((observer) =>
      observer.observe.mock.calls.some(([node]) => node.classList.contains("lq-gauge-ring")),
    )
    expect(ringObservers.length).toBeGreaterThan(0)
    rerender(
      <StrictMode>
        <Gauge aria-valuetext={String(0.68)} label="Expanded label" value={0.68} variant="linearCapacity" />
      </StrictMode>,
    )
    for (const observer of ringObservers) expect(observer.disconnect).toHaveBeenCalledTimes(1)
    unmount()
    for (const observer of ringObservers) expect(observer.disconnect).toHaveBeenCalledTimes(1)
  })
  it.each(["linearCapacity", "accessoryCircularCapacity", "accessoryLinear", "accessoryCircular"] as const)(
    "serializes the initial normalized fraction for %s before effects",
    (variant) => {
      const html = renderToString(
        <Gauge aria-valuetext={String(68)} label="Load" value={68} min={0} max={100} variant={variant} />,
      )
      expect(html).toContain("--lq-gauge-fraction:0.68")
      expect(html).toContain('aria-valuenow="68"')
    },
  )

  it("serializes sanitized geometry for non-finite and inverted ranges", () => {
    expect(renderToString(<Gauge aria-valuetext={String(Number.NaN)} label="Load" value={Number.NaN} />)).toContain(
      "--lq-gauge-fraction:0",
    )
    expect(renderToString(<Gauge aria-valuetext={String(25)} label="Load" value={25} min={100} max={0} />)).toContain(
      "--lq-gauge-fraction:0.25",
    )
  })

  it("inherits app contrast without acquiring a glass surface", () => {
    const { rerender } = render(
      <IncreaseContrast level="on">
        <Gauge aria-valuetext={String(0.68)} label="Load" value={0.68} />
      </IncreaseContrast>,
    )
    expect(screen.getByRole("meter")).toHaveAttribute("data-glass-contrast", "on")
    expect(screen.getByRole("meter")).not.toHaveClass("lq-glass")
    rerender(
      <IncreaseContrast level="on">
        <IncreaseContrast level="off">
          <Gauge aria-valuetext={String(0.68)} label="Load" value={0.68} />
        </IncreaseContrast>
      </IncreaseContrast>,
    )
    expect(screen.getByRole("meter")).not.toHaveAttribute("data-glass-contrast")
  })

  it("uses explicit accessible value text for rich or plain visible labels", () => {
    const { rerender } = render(
      <Gauge
        label="Battery"
        value={0.68}
        currentValueLabel={<strong>68%</strong>}
        aria-valuetext="68 percent, about six hours remaining"
      />,
    )
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "68 percent, about six hours remaining")
    rerender(<Gauge label="Battery" value={0.68} currentValueLabel="68%" aria-valuetext="Six hours remaining" />)
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Six hours remaining")
    rerender(<Gauge aria-valuetext={"68%"} label="Battery" value={0.68} currentValueLabel="68%" />)
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "68%")
  })

  it("keeps circular bound labels outside the arc geometry", () => {
    const { container } = render(
      <Gauge
        aria-valuetext={"68%"}
        label="Capacity"
        value={0.68}
        variant="accessoryCircular"
        currentValueLabel="68%"
        minimumValueLabel="Empty"
        maximumValueLabel="Full"
      />,
    )
    expect(container.querySelector(".lq-gauge-arc")?.querySelector(".lq-gauge-arc-min")).toBeNull()
    expect(container.querySelector(".lq-gauge-bounds")).toHaveTextContent("EmptyFull")
  })
})
