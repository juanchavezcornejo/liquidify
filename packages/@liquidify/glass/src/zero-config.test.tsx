import { render, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GlassPrimitive } from "./GlassPrimitive"

/**
 * Zero-config contract (§24.4, D7): a bare glass surface — no provider at
 * all — renders correctly. The first surface auto-mounts the shared SVG
 * filter host; later surfaces (and a later `<Material>`) reuse it, so the
 * document never carries two filter graphs.
 */
describe("zero-config auto-mount (§24.4)", () => {
  it("a bare surface auto-mounts the shared filter host exactly once", async () => {
    render(<GlassPrimitive>bare</GlassPrimitive>)
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })

  it("many bare surfaces still produce exactly one host", async () => {
    render(
      <>
        <GlassPrimitive>a</GlassPrimitive>
        <GlassPrimitive>b</GlassPrimitive>
        <GlassPrimitive>c</GlassPrimitive>
      </>,
    )
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })

  it("surfaces across separate React trees share one host", async () => {
    render(<GlassPrimitive>tree-a</GlassPrimitive>)
    render(<GlassPrimitive>tree-b</GlassPrimitive>)
    await waitFor(() => {
      expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    })
  })
})
