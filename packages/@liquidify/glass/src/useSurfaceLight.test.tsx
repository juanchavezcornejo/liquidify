import { readFileSync } from "node:fs"
import { join } from "node:path"
import { render } from "@testing-library/react"
import { useRef } from "react"
import { describe, expect, it } from "vitest"
import { useSurfaceLight } from "./useSurfaceLight"

/**
 * Surface light (§24.10, LQ-514) — the cross-browser track. The hook binds
 * the motion engine and writes the smoothed light vector to the element as
 * `--lq-glass-light-x/y` plus `--lq-glass-light-intensity`; `glass.css`
 * positions the sheen gradient from those properties, so the highlight
 * tracks pointer/tilt in Safari and Firefox even though they render no warp.
 */
function Probe({ intensity }: { readonly intensity?: number }): React.ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  useSurfaceLight(ref, { intensity })
  return <div ref={ref} data-probe="" />
}

describe("useSurfaceLight", () => {
  it("writes the light vector and intensity to the element", () => {
    const { container } = render(<Probe />)
    const el = container.querySelector("[data-probe]") as HTMLElement
    // jsdom: reduced-motion/coarse-pointer gates the sensors, so the light
    // reports the resting [0, 0] — but the custom properties must be written.
    expect(el.style.getPropertyValue("--lq-glass-light-x")).toBe("0")
    expect(el.style.getPropertyValue("--lq-glass-light-y")).toBe("0")
    expect(Number(el.style.getPropertyValue("--lq-glass-light-intensity"))).toBeGreaterThan(0)
  })

  it("honours an explicit intensity", () => {
    const { container } = render(<Probe intensity={0.8} />)
    const el = container.querySelector("[data-probe]") as HTMLElement
    expect(el.style.getPropertyValue("--lq-glass-light-intensity")).toBe("0.8")
  })

  it("cleans the properties up on unmount", () => {
    const { container, unmount } = render(<Probe />)
    const el = container.querySelector("[data-probe]") as HTMLElement
    unmount()
    expect(el.style.getPropertyValue("--lq-glass-light-x")).toBe("")
    expect(el.style.getPropertyValue("--lq-glass-light-intensity")).toBe("")
  })
})

describe("glass.css sheen (§24.10)", () => {
  const css = readFileSync(join(import.meta.dirname, "glass.css"), "utf8")

  it("positions the sheen from the light custom properties", () => {
    expect(css).toMatch(/background-image\s*:\s*radial-gradient/)
    expect(css).toContain("--lq-glass-light-x")
    expect(css).toContain("--lq-glass-light-y")
  })

  it("rests invisible — intensity defaults to 0 so baselines hold", () => {
    expect(css).toMatch(/--lq-glass-light-intensity,\s*0\)/)
  })
})
