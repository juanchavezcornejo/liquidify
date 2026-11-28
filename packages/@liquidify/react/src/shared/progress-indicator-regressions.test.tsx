/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ProgressIndicator } from "../components/progress-indicator/progress-indicator"
import { StatusBar } from "./status-bar"

afterEach(cleanup)

describe("ProgressIndicator initial geometry", () => {
  it.each([
    [0, "0%"],
    [0.6, "60%"],
    [1, "100%"],
    [-1, "0%"],
    [2, "100%"],
  ] as const)("serializes value %s before effects run", (value, width) => {
    const html = renderToString(<ProgressIndicator aria-label="Upload" value={value} />)
    const document = new DOMParser().parseFromString(html, "text/html")
    const root = document.querySelector('[role="progressbar"]')
    const fill = document.querySelector<HTMLElement>(".lq-progress-fill")
    expect(root?.getAttribute("aria-valuenow")).toBe(String(Number.parseInt(width, 10)))
    expect(fill?.style.getPropertyValue("--lq-sb-fill-w")).toBe(width)
  })

  it.each([undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "leaves unknown value %s without a determinate fraction",
    (value) => {
      const html = renderToString(<ProgressIndicator aria-label="Upload" variant="linear" value={value} />)
      expect(html).not.toContain("aria-valuenow")
      expect(html).not.toContain("--lq-sb-fill-w")
      expect(html).toContain('data-state="indeterminate"')
    },
  )

  it("clears finite geometry and preserves the root through indeterminate transitions", () => {
    const ref = createRef<HTMLDivElement>()
    const { rerender } = render(<ProgressIndicator ref={ref} aria-label="Upload" variant="linear" value={0.6} />)
    const node = ref.current
    const fill = node?.querySelector<HTMLElement>(".lq-progress-fill")
    expect(fill?.style.getPropertyValue("--lq-sb-fill-w")).toBe("60%")
    rerender(<ProgressIndicator ref={ref} aria-label="Upload" variant="linear" value={Number.NaN} />)
    expect(ref.current).toBe(node)
    expect(fill?.style.getPropertyValue("--lq-sb-fill-w")).toBe("")
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow")
    rerender(<ProgressIndicator ref={ref} aria-label="Upload" variant="linear" value={1} />)
    expect(ref.current).toBe(node)
    expect(fill?.style.getPropertyValue("--lq-sb-fill-w")).toBe("100%")
  })

  it("does not serialize progress geometry for Slider's engine-driven StatusBar", () => {
    expect(renderToString(<StatusBar className="lq-slider-track" />)).not.toContain("--lq-sb-fill-w")
  })

  it("preserves StatusBar callback-ref cleanup across replacement and StrictMode replay", () => {
    const detachA = vi.fn(),
      detachB = vi.fn()
    const a = vi.fn(() => detachA),
      b = vi.fn(() => detachB)
    const { rerender, unmount } = render(
      <StrictMode>
        <StatusBar ref={a} value={0.6} />
      </StrictMode>,
    )
    rerender(
      <StrictMode>
        <StatusBar ref={b} value={0.8} />
      </StrictMode>,
    )
    unmount()
    expect(a.mock.calls.length).toBe(detachA.mock.calls.length)
    expect(b.mock.calls.length).toBe(detachB.mock.calls.length)
  })
})
