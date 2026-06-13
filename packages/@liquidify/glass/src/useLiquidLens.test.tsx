import { render } from "@testing-library/react"
import { type ReactElement, useRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { type LiquidLens, useLiquidLens } from "./useLiquidLens"

/**
 * React binding for the liquid lens: the hook owns the controller lifecycle
 * (create on mount, stop on unmount) so components just call
 * `grab`/`release`/`moveTo`.
 */
let captured: LiquidLens | null = null

function Probe(): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  captured = useLiquidLens(ref, { shape: "pill" })
  return <div ref={ref} data-probe="" />
}

afterEach(() => {
  captured = null
  document.body.innerHTML = ""
})

describe("useLiquidLens", () => {
  it("creates a controller after mount and exposes the morph surface", () => {
    render(<Probe />)
    expect(captured).not.toBeNull()
    expect(typeof captured?.grab).toBe("function")
    expect(typeof captured?.moveTo).toBe("function")
  })

  it("tears the controller down on unmount (custom properties removed)", () => {
    const { unmount } = render(<Probe />)
    const el = document.querySelector("[data-probe]") as HTMLElement
    captured?.grab()
    unmount()
    expect(el.style.getPropertyValue("--lq-lens-progress")).toBe("")
    expect(document.querySelector("filter[id^='lq-glass-warp-']")).toBeNull()
  })
})
